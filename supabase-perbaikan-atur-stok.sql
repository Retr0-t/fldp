-- Jalankan HANYA jika supabase-schema.sql sudah pernah dijalankan sebelum perbaikan ini.
-- Memperbaiki pesan error saat mengurangi stok melebihi jumlah yang ada.
create or replace function atur_stok(p_item bigint, p_jenis text, p_delta int, p_alasan text) returns void
language plpgsql security definer set search_path = public as $$
declare nm text; cur int;
begin
  if peran() <> 'petugas' then raise exception 'Tidak berwenang'; end if;
  if coalesce(trim(p_alasan),'') = '' then raise exception 'Alasan wajib diisi'; end if;
  select nama, case p_jenis when 'eksternal' then stok_eksternal when 'ta' then stok_ta end into nm, cur from items where id = p_item for update;
  if nm is null then raise exception 'Material tidak ditemukan'; end if;
  if cur is null then raise exception 'Jenis stok tidak dikenal'; end if;
  if cur + p_delta < 0 then raise exception 'Stok % hanya %. Tidak bisa dikurangi %', p_jenis, cur, abs(p_delta); end if;
  if p_jenis = 'eksternal' then update items set stok_eksternal = stok_eksternal + p_delta where id = p_item returning nama into nm;
  elsif p_jenis = 'ta' then update items set stok_ta = stok_ta + p_delta where id = p_item returning nama into nm;
  else raise exception 'Jenis stok tidak dikenal'; end if;
  if nm is null then raise exception 'Material tidak ditemukan'; end if;
  insert into stock_log(oleh,catatan) select nama, format('%s %s %s (%s). %s', case when p_delta>0 then 'Tambah' else 'Kurangi' end, abs(p_delta), nm, p_jenis, p_alasan) from profiles where user_id = auth.uid();
end $$;

