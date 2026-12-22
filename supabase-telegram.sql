-- TAMBAHAN UNTUK BOT TELEGRAM. Jalankan setelah supabase-schema.sql.
-- Fungsi bot_* hanya bisa dipanggil oleh Edge Function (service_role), bukan dari browser.

alter table requests add column if not exists last_remind timestamptz not null default now();

create function bot_setujui(p_id text, p_role text) returns void language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_role = 'manager' then
    update requests set mgr_at = now(), last_remind = now() where id = p_id and mgr_at is null and ditolak_oleh is null;
  elsif p_role = 'gm' then
    update requests set gm_at = now(), last_remind = now() where id = p_id and mgr_at is not null and gm_at is null and ditolak_oleh is null;
  else raise exception 'Peran tidak dikenal'; end if;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'BA tidak menunggu persetujuan Anda'; end if;
end $$;

create function bot_tolak(p_id text, p_role text) returns void language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_role not in ('manager','gm') then raise exception 'Peran tidak dikenal'; end if;
  update requests set ditolak_oleh = p_role where id = p_id and ditolak_oleh is null and out_at is null
    and ((p_role = 'manager' and mgr_at is null) or (p_role = 'gm' and mgr_at is not null and gm_at is null));
  get diagnostics n = row_count;
  if n = 0 then raise exception 'BA tidak menunggu persetujuan Anda'; end if;
  update items i set stok_eksternal = i.stok_eksternal + l.dari_eksternal, stok_ta = i.stok_ta + l.pinjam_ta
    from request_lines l where l.request_id = p_id and l.item_id = i.id;
end $$;

revoke execute on function bot_setujui(text,text), bot_tolak(text,text) from public, anon, authenticated;
grant execute on function bot_setujui(text,text), bot_tolak(text,text) to service_role;

-- PENGINGAT OTOMATIS: aktifkan dulu extension pg_cron dan pg_net (Database > Extensions),
-- lalu ganti <PROJECT_REF> dan <HOOK_SECRET>. Jam di pg_cron memakai UTC: 01-09 UTC = 08-16 WIB, Senin-Jumat.
-- select cron.schedule('ba-pengingat', '0 1-9 * * 1-5', $$
--   select net.http_post(
--     url := 'https://<PROJECT_REF>.supabase.co/functions/v1/ba-bot',
--     headers := '{"Content-Type":"application/json","x-hook-secret":"<HOOK_SECRET>"}'::jsonb,
--     body := '{"type":"REMIND"}'::jsonb) $$);
-- Untuk menghentikan: select cron.unschedule('ba-pengingat');
