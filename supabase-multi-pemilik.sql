-- MIGRASI: stok per PEMILIK MATERIAL (entitas), mis. Moratel, TBG, Lintas Arta.
-- Jenis material yang sama bisa dimiliki beberapa entitas dengan stok terpisah.
-- Jalankan SEKALI di SQL Editor, setelah supabase-schema.sql dan supabase-telegram.sql.
-- Stok eksternal lama dipindahkan ke pemilik bawaan "Umum (belum ditentukan)".
-- Pindahkan ke pemilik yang benar lewat menu Stok (kurangi di Umum, tambah di pemilik asli).
-- Setelah menjalankan ini, segera deploy aplikasi versi baru (kolom stok lama dihapus).

create table owners(
  id bigserial primary key,
  nama text not null unique,
  aktif boolean not null default true);

create table stock(
  item_id bigint not null references items on delete cascade,
  owner_id bigint not null references owners,
  qty int not null default 0 check (qty >= 0),
  primary key (item_id, owner_id));

alter table requests add column owner_id bigint references owners;

insert into owners(nama) values ('Umum (belum ditentukan)');
insert into stock(item_id, owner_id, qty)
  select i.id, (select id from owners where nama = 'Umum (belum ditentukan)'), i.stok_eksternal from items i;
update requests set owner_id = (select id from owners where nama = 'Umum (belum ditentukan)') where owner_id is null;
alter table items drop column stok_eksternal;

-- AKSES BACA: siapa pun (termasuk Waspang tanpa login) boleh melihat daftar pemilik dan stok eksternal.
-- Stok Telkom Akses (items.stok_ta) tetap tersembunyi dari anon. Perubahan hanya lewat fungsi.
alter table owners enable row level security;
alter table stock enable row level security;
create policy p_owners on owners for select to anon, authenticated using (true);
create policy p_stock on stock for select to anon, authenticated using (true);
revoke all on owners, stock from anon, authenticated;
grant select on owners, stock to anon, authenticated;

-- USER: ajukan permintaan. Tambahan: p.owner_id (pemilik material). Stok eksternal diambil dari pemilik itu;
-- kekurangan dipinjam dari stok Telkom Akses.
create or replace function ajukan_permintaan(p jsonb) returns text language plpgsql security definer set search_path = public as $$
declare l jsonb; it items; v_id text; v_owner bigint; q int; e int; have int; k text;
begin
  foreach k in array array['pekerjaan','mitra','asal','alamat','lokasi','waspang_nama','waspang_nik','pm_nama','pm_nik'] loop
    if coalesce(trim(p->>k),'') = '' then raise exception 'Isian % wajib diisi', k; end if;
  end loop;
  select id into v_owner from owners where id = (p->>'owner_id')::bigint and aktif;
  if v_owner is null then raise exception 'Pemilik material wajib dipilih'; end if;
  if jsonb_array_length(coalesce(p->'lines','[]')) = 0 then raise exception 'Minimal satu material'; end if;
  if length(coalesce(p->>'ttd_waspang','')) > 400000 or length(coalesce(p->>'ttd_pm','')) > 400000 then raise exception 'Gambar tanda tangan terlalu besar'; end if;
  v_id := 'BA-' || extract(year from now())::int || '-' || lpad(nextval('ba_seq')::text, 4, '0');
  insert into requests(id,owner_id,pekerjaan,mitra,asal,alamat,lokasi,waspang_nama,waspang_nik,ttd_waspang,pm_nama,pm_nik,ttd_pm)
  values (v_id,v_owner,p->>'pekerjaan',p->>'mitra',p->>'asal',p->>'alamat',p->>'lokasi',p->>'waspang_nama',p->>'waspang_nik',p->>'ttd_waspang',p->>'pm_nama',p->>'pm_nik',p->>'ttd_pm');
  for l in select * from jsonb_array_elements(p->'lines') loop
    q := (l->>'qty')::int;
    if q is null or q <= 0 then raise exception 'Jumlah tidak valid'; end if;
    if l->>'item_id' is not null then
      select * into it from items where id = (l->>'item_id')::bigint and aktif for update;
      if not found then raise exception 'Material tidak ditemukan'; end if;
      select qty into have from stock where item_id = it.id and owner_id = v_owner for update;
      have := coalesce(have, 0);
      if q > have + it.stok_ta then raise exception 'Stok % tidak cukup', it.nama; end if;
      e := least(q, have);
      if e > 0 then update stock set qty = qty - e where item_id = it.id and owner_id = v_owner; end if;
      if q > e then update items set stok_ta = stok_ta - (q - e) where id = it.id; end if;
      insert into request_lines(request_id,item_id,nama,satuan,qty,dari_eksternal,pinjam_ta) values (v_id,it.id,it.nama,it.satuan,q,e,q-e);
    else
      if coalesce(trim(l->>'nama'),'') = '' then raise exception 'Nama material manual kosong'; end if;
      insert into request_lines(request_id,nama,kode,satuan,qty,dari_eksternal,pinjam_ta) values (v_id,trim(l->>'nama'),l->>'kode',l->>'satuan',q,0,q);
    end if;
  end loop;
  return v_id;
end $$;

-- TOLAK (Manager/GM dari web): stok dikembalikan ke pemilik asal dan ke stok Telkom Akses
create or replace function tolak(p_id text) returns void language plpgsql security definer set search_path = public as $$
declare r text := peran(); n int;
begin
  if r not in ('manager','gm') then raise exception 'Tidak berwenang'; end if;
  update requests set ditolak_oleh = r where id = p_id and ditolak_oleh is null and out_at is null
    and ((r = 'manager' and mgr_at is null) or (r = 'gm' and mgr_at is not null and gm_at is null));
  get diagnostics n = row_count;
  if n = 0 then raise exception 'BA tidak menunggu persetujuan Anda'; end if;
  perform kembalikan_stok(p_id);
end $$;

create function kembalikan_stok(p_id text) returns void language plpgsql security definer set search_path = public as $$
begin
  insert into stock(item_id, owner_id, qty)
    select l.item_id, r.owner_id, l.dari_eksternal from request_lines l join requests r on r.id = l.request_id
    where l.request_id = p_id and l.item_id is not null and l.dari_eksternal > 0
  on conflict (item_id, owner_id) do update set qty = stock.qty + excluded.qty;
  update items i set stok_ta = i.stok_ta + l.pinjam_ta
    from request_lines l where l.request_id = p_id and l.item_id = i.id and l.pinjam_ta > 0;
end $$;

-- TOLAK dari bot Telegram
create or replace function bot_tolak(p_id text, p_role text) returns void language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_role not in ('manager','gm') then raise exception 'Peran tidak dikenal'; end if;
  update requests set ditolak_oleh = p_role where id = p_id and ditolak_oleh is null and out_at is null
    and ((p_role = 'manager' and mgr_at is null) or (p_role = 'gm' and mgr_at is not null and gm_at is null));
  get diagnostics n = row_count;
  if n = 0 then raise exception 'BA tidak menunggu persetujuan Anda'; end if;
  perform kembalikan_stok(p_id);
end $$;

-- PETUGAS GUDANG: atur stok. p_jenis = 'eksternal' (wajib p_owner) atau 'ta' (stok Telkom Akses)
drop function if exists atur_stok(bigint, text, int, text);
create function atur_stok(p_item bigint, p_jenis text, p_delta int, p_alasan text, p_owner bigint default null) returns void
language plpgsql security definer set search_path = public as $$
declare nm text; own text; cur int;
begin
  if peran() <> 'petugas' then raise exception 'Tidak berwenang'; end if;
  if coalesce(trim(p_alasan),'') = '' then raise exception 'Alasan wajib diisi'; end if;
  select nama into nm from items where id = p_item for update;
  if nm is null then raise exception 'Material tidak ditemukan'; end if;
  if p_jenis = 'eksternal' then
    select nama into own from owners where id = p_owner;
    if own is null then raise exception 'Pilih pemilik material'; end if;
    insert into stock(item_id, owner_id, qty) values (p_item, p_owner, 0) on conflict do nothing;
    select qty into cur from stock where item_id = p_item and owner_id = p_owner for update;
    if cur + p_delta < 0 then raise exception 'Stok % milik % hanya %. Tidak bisa dikurangi %', nm, own, cur, abs(p_delta); end if;
    update stock set qty = qty + p_delta where item_id = p_item and owner_id = p_owner;
  elsif p_jenis = 'ta' then
    select stok_ta into cur from items where id = p_item;
    if cur + p_delta < 0 then raise exception 'Stok Telkom Akses hanya %. Tidak bisa dikurangi %', cur, abs(p_delta); end if;
    update items set stok_ta = stok_ta + p_delta where id = p_item;
    own := 'Telkom Akses';
  else raise exception 'Jenis stok tidak dikenal'; end if;
  insert into stock_log(oleh,catatan) select nama, format('%s %s %s (%s). %s', case when p_delta > 0 then 'Tambah' else 'Kurangi' end, abs(p_delta), nm, own, p_alasan) from profiles where user_id = auth.uid();
end $$;

drop function if exists tambah_material(text, text, int, int);
create function tambah_material(p_nama text, p_satuan text, p_owner bigint, p_eks int, p_ta int) returns void
language plpgsql security definer set search_path = public as $$
declare v_item bigint;
begin
  if peran() <> 'petugas' then raise exception 'Tidak berwenang'; end if;
  if exists (select 1 from items where lower(nama) = lower(trim(p_nama))) then raise exception 'Material % sudah ada', trim(p_nama); end if;
  insert into items(nama, satuan, stok_ta) values (trim(p_nama), trim(p_satuan), greatest(p_ta, 0)) returning id into v_item;
  if p_owner is not null and greatest(p_eks, 0) > 0 then
    insert into stock(item_id, owner_id, qty) values (v_item, p_owner, p_eks);
  end if;
  insert into stock_log(oleh,catatan) select nama, 'Material baru ' || trim(p_nama) from profiles where user_id = auth.uid();
end $$;

create function tambah_pemilik(p_nama text) returns void language plpgsql security definer set search_path = public as $$
begin
  if peran() <> 'petugas' then raise exception 'Tidak berwenang'; end if;
  if coalesce(trim(p_nama),'') = '' then raise exception 'Nama pemilik wajib diisi'; end if;
  if exists (select 1 from owners where lower(nama) = lower(trim(p_nama))) then raise exception 'Pemilik % sudah ada', trim(p_nama); end if;
  insert into owners(nama) values (trim(p_nama));
  insert into stock_log(oleh,catatan) select nama, 'Pemilik baru ' || trim(p_nama) from profiles where user_id = auth.uid();
end $$;

create function aktifkan_pemilik(p_owner bigint, p_aktif boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if peran() <> 'petugas' then raise exception 'Tidak berwenang'; end if;
  update owners set aktif = p_aktif where id = p_owner;
end $$;

revoke execute on function kembalikan_stok(text), atur_stok(bigint,text,int,text,bigint), tambah_material(text,text,bigint,int,int),
  tambah_pemilik(text), aktifkan_pemilik(bigint,boolean) from public, anon, authenticated;
grant execute on function atur_stok(bigint,text,int,text,bigint), tambah_material(text,text,bigint,int,int),
  tambah_pemilik(text), aktifkan_pemilik(bigint,boolean) to authenticated;
-- kembalikan_stok hanya dipanggil dari dalam fungsi lain (tidak perlu hak eksekusi untuk pengguna)
