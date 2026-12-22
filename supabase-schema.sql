-- SKEMA SUPABASE: Gudang Material Eksternal
-- Jalankan sekali di Supabase > SQL Editor.
-- Semua perubahan data lewat fungsi (RPC) agar stok selalu konsisten dan hak akses dicek di server.

create table profiles(
  user_id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('petugas','manager','gm')),
  nama text not null, nik text not null);

create table items(
  id bigserial primary key,
  nama text not null unique, satuan text not null default '-',
  stok_eksternal int not null default 0 check (stok_eksternal >= 0),
  stok_ta int not null default 0 check (stok_ta >= 0),
  aktif boolean not null default true);

create sequence ba_seq;
create table requests(
  id text primary key,
  dibuat timestamptz not null default now(),
  pekerjaan text not null, mitra text not null, asal text not null, alamat text not null, lokasi text not null,
  waspang_nama text not null, waspang_nik text not null, ttd_waspang text,
  pm_nama text not null, pm_nik text not null, ttd_pm text,
  mgr_at timestamptz, gm_at timestamptz, out_at timestamptz,
  ditolak_oleh text, pg_nama text, pg_nik text);

create table request_lines(
  id bigserial primary key,
  request_id text not null references requests on delete cascade,
  item_id bigint references items,            -- null = material manual (pinjam penuh dari Telkom Akses)
  nama text not null, kode text, satuan text,
  qty int not null check (qty > 0),
  dari_eksternal int not null default 0, pinjam_ta int not null default 0,
  diganti_at timestamptz);

create table stock_log(id bigserial primary key, waktu timestamptz not null default now(), oleh text, catatan text not null);

-- Peran pengguna yang sedang login (null = belum login atau tidak terdaftar)
create function peran() returns text language sql stable security definer set search_path = public
as $$ select role from profiles where user_id = auth.uid() $$;

-- AKSES BACA (tulis hanya lewat fungsi di bawah)
alter table profiles enable row level security;
alter table items enable row level security;
alter table requests enable row level security;
alter table request_lines enable row level security;
alter table stock_log enable row level security;
create policy p_profiles on profiles for select to authenticated using (user_id = auth.uid());
create policy p_items on items for select to anon, authenticated using (true);
create policy p_req on requests for select to authenticated using (peran() is not null);
create policy p_lines on request_lines for select to authenticated using (peran() is not null);
create policy p_log on stock_log for select to authenticated using (peran() = 'petugas');
-- User (anon) tidak boleh melihat stok Telkom Akses
revoke select on items from anon;
grant select (id, nama, satuan, stok_eksternal, aktif) on items to anon;

-- USER (tanpa login): ajukan permintaan. p = {pekerjaan,mitra,asal,alamat,lokasi,waspang_nama,waspang_nik,
-- ttd_waspang,pm_nama,pm_nik,ttd_pm, lines:[{item_id|null,nama,kode,satuan,qty}]}
create function ajukan_permintaan(p jsonb) returns text language plpgsql security definer set search_path = public as $$
declare l jsonb; it items; v_id text; q int; e int; k text;
begin
  foreach k in array array['pekerjaan','mitra','asal','alamat','lokasi','waspang_nama','waspang_nik','pm_nama','pm_nik'] loop
    if coalesce(trim(p->>k),'') = '' then raise exception 'Isian % wajib diisi', k; end if;
  end loop;
  if jsonb_array_length(coalesce(p->'lines','[]')) = 0 then raise exception 'Minimal satu material'; end if;
  if length(coalesce(p->>'ttd_waspang','')) > 400000 or length(coalesce(p->>'ttd_pm','')) > 400000 then raise exception 'Gambar tanda tangan terlalu besar'; end if;
  v_id := 'BA-' || extract(year from now())::int || '-' || lpad(nextval('ba_seq')::text, 4, '0');
  insert into requests(id,pekerjaan,mitra,asal,alamat,lokasi,waspang_nama,waspang_nik,ttd_waspang,pm_nama,pm_nik,ttd_pm)
  values (v_id,p->>'pekerjaan',p->>'mitra',p->>'asal',p->>'alamat',p->>'lokasi',p->>'waspang_nama',p->>'waspang_nik',p->>'ttd_waspang',p->>'pm_nama',p->>'pm_nik',p->>'ttd_pm');
  for l in select * from jsonb_array_elements(p->'lines') loop
    q := (l->>'qty')::int;
    if q is null or q <= 0 then raise exception 'Jumlah tidak valid'; end if;
    if l->>'item_id' is not null then
      select * into it from items where id = (l->>'item_id')::bigint and aktif for update;
      if not found then raise exception 'Material tidak ditemukan'; end if;
      if q > it.stok_eksternal + it.stok_ta then raise exception 'Stok % tidak cukup', it.nama; end if;
      e := least(q, it.stok_eksternal);
      update items set stok_eksternal = stok_eksternal - e, stok_ta = stok_ta - (q - e) where id = it.id;
      insert into request_lines(request_id,item_id,nama,satuan,qty,dari_eksternal,pinjam_ta) values (v_id,it.id,it.nama,it.satuan,q,e,q-e);
    else
      if coalesce(trim(l->>'nama'),'') = '' then raise exception 'Nama material manual kosong'; end if;
      insert into request_lines(request_id,nama,kode,satuan,qty,dari_eksternal,pinjam_ta) values (v_id,trim(l->>'nama'),l->>'kode',l->>'satuan',q,0,q);
    end if;
  end loop;
  return v_id;
end $$;

-- MANAGER dan GM
create function setujui(p_id text) returns void language plpgsql security definer set search_path = public as $$
declare r text := peran(); n int;
begin
  if r = 'manager' then update requests set mgr_at = now() where id = p_id and mgr_at is null and ditolak_oleh is null;
  elsif r = 'gm' then update requests set gm_at = now() where id = p_id and mgr_at is not null and gm_at is null and ditolak_oleh is null;
  else raise exception 'Tidak berwenang'; end if;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'BA tidak menunggu persetujuan Anda'; end if;
end $$;

create function tolak(p_id text) returns void language plpgsql security definer set search_path = public as $$
declare r text := peran(); n int;
begin
  if r not in ('manager','gm') then raise exception 'Tidak berwenang'; end if;
  update requests set ditolak_oleh = r where id = p_id and ditolak_oleh is null and out_at is null
    and ((r = 'manager' and mgr_at is null) or (r = 'gm' and mgr_at is not null and gm_at is null));
  get diagnostics n = row_count;
  if n = 0 then raise exception 'BA tidak menunggu persetujuan Anda'; end if;
  update items i set stok_eksternal = i.stok_eksternal + l.dari_eksternal, stok_ta = i.stok_ta + l.pinjam_ta
    from request_lines l where l.request_id = p_id and l.item_id = i.id;
end $$;

-- PETUGAS GUDANG
create function keluarkan(p_id text) returns void language plpgsql security definer set search_path = public as $$
declare pr profiles; n int;
begin
  select * into pr from profiles where user_id = auth.uid() and role = 'petugas';
  if not found then raise exception 'Tidak berwenang'; end if;
  update requests set out_at = now(), pg_nama = pr.nama, pg_nik = pr.nik
    where id = p_id and gm_at is not null and out_at is null and ditolak_oleh is null;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'BA belum bisa dikeluarkan'; end if;
end $$;

create function atur_stok(p_item bigint, p_jenis text, p_delta int, p_alasan text) returns void
language plpgsql security definer set search_path = public as $$
declare nm text;
begin
  if peran() <> 'petugas' then raise exception 'Tidak berwenang'; end if;
  if coalesce(trim(p_alasan),'') = '' then raise exception 'Alasan wajib diisi'; end if;
  if p_jenis = 'eksternal' then update items set stok_eksternal = stok_eksternal + p_delta where id = p_item returning nama into nm;
  elsif p_jenis = 'ta' then update items set stok_ta = stok_ta + p_delta where id = p_item returning nama into nm;
  else raise exception 'Jenis stok tidak dikenal'; end if;
  if nm is null then raise exception 'Material tidak ditemukan'; end if;
  insert into stock_log(oleh,catatan) select nama, format('%s %s %s (%s). %s', case when p_delta>0 then 'Tambah' else 'Kurangi' end, abs(p_delta), nm, p_jenis, p_alasan) from profiles where user_id = auth.uid();
end $$;

create function tambah_material(p_nama text, p_satuan text, p_eks int, p_ta int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if peran() <> 'petugas' then raise exception 'Tidak berwenang'; end if;
  insert into items(nama,satuan,stok_eksternal,stok_ta) values (trim(p_nama), trim(p_satuan), greatest(p_eks,0), greatest(p_ta,0));
  insert into stock_log(oleh,catatan) select nama, 'Material baru ' || trim(p_nama) from profiles where user_id = auth.uid();
end $$;

create function aktifkan_material(p_item bigint, p_aktif boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if peran() <> 'petugas' then raise exception 'Tidak berwenang'; end if;
  update items set aktif = p_aktif where id = p_item;
end $$;

create function ganti_pinjaman(p_line bigint) returns void language plpgsql security definer set search_path = public as $$
declare l request_lines; n int;
begin
  if peran() <> 'petugas' then raise exception 'Tidak berwenang'; end if;
  update request_lines set diganti_at = now()
    where id = p_line and diganti_at is null and pinjam_ta > 0
      and exists (select 1 from requests r where r.id = request_id and r.out_at is not null)
    returning * into l;
  if not found then raise exception 'Pinjaman tidak ditemukan atau sudah diganti'; end if;
  if l.item_id is not null then update items set stok_ta = stok_ta + l.pinjam_ta where id = l.item_id; end if;
end $$;

-- HAK EKSEKUSI: hanya user (anon) yang boleh mengajukan tanpa login
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function peran() to anon, authenticated;
grant execute on function ajukan_permintaan(jsonb) to anon, authenticated;
grant execute on function setujui(text), tolak(text), keluarkan(text), atur_stok(bigint,text,int,text),
  tambah_material(text,text,int,int), aktifkan_material(bigint,boolean), ganti_pinjaman(bigint) to authenticated;

-- DATA AWAL
insert into items(nama,satuan,stok_eksternal,stok_ta) values
  ('Kabel Drop Core','m',500,2000),('ONT','unit',5,40),('Tiang 7 m','batang',0,25);
