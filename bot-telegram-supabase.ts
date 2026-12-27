/* BOT TELEGRAM (Supabase Edge Function, nama: ba-bot)
   - BA baru            -> Manager dapat pesan + tombol Approve / Tolak / Buka aplikasi
   - Manager setuju     -> GM dapat pesan yang sama (baik setuju lewat bot maupun lewat web)
   - GM setuju          -> Petugas Gudang diberi tahu barang siap dikeluarkan
   - Pengingat berkala  -> Manager / GM yang belum approve diingatkan tiap 3 jam (jam kerja)
   Langkah pasang ada di jawaban chat. Secrets: BOT_TOKEN HOOK_SECRET MGR_ID GM_ID PG_ID APP_URL */
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) ?? "";
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
const JEDA_PENGINGAT_JAM = 3;

const esc = (s: unknown) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!));
const tg = (method: string, body: unknown) =>
  fetch(`https://api.telegram.org/bot${env("BOT_TOKEN")}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });

async function ambil(id: string) {
  const { data } = await db.from("requests").select("*, request_lines(*)").eq("id", id).single();
  if (data?.owner_id) {
    const { data: o } = await db.from("owners").select("nama").eq("id", data.owner_id).maybeSingle();
    data.owner_nama = o?.nama ?? "";
  }
  return data;
}

function isi(r: any, judul: string) {
  const baris = (r.request_lines ?? []).map((l: any) =>
    `• ${esc(l.nama)} ${l.qty} ${esc(l.satuan ?? "")}` +
    (l.pinjam_ta > 0 ? ` (pinjam Telkom Akses ${l.pinjam_ta}, wajib diganti)` : "")).join("\n");
  return `<b>${judul}</b>\nNo. BA: <b>${esc(r.id)}</b>\nWaspang: ${esc(r.waspang_nama)} (${esc(r.mitra)})\n` +
    `Pemilik material: ${esc(r.owner_nama ?? "-")}\n` +
    `Pekerjaan: ${esc(r.pekerjaan)}\nLokasi: ${esc(r.lokasi)}\n\nMaterial:\n${baris}`;
}

async function kirim(chat: string, r: any, judul: string, tombol: boolean) {
  if (!chat) return;
  const app = env("APP_URL");
  const keyboard = tombol
    ? [[{ text: "✅ Approve", callback_data: `ok|${r.id}` }, { text: "❌ Tolak", callback_data: `no|${r.id}` }],
       ...(app ? [[{ text: "Buka aplikasi", url: app }]] : [])]
    : app ? [[{ text: "Buka aplikasi", url: app }]] : [];
  await tg("sendMessage", {
    chat_id: chat, text: isi(r, judul), parse_mode: "HTML",
    ...(keyboard.length ? { reply_markup: { inline_keyboard: keyboard } } : {}),
  });
}

Deno.serve(async (req) => {
  const secret = req.headers.get("x-hook-secret") ?? req.headers.get("x-telegram-bot-api-secret-token");
  if (!env("HOOK_SECRET") || secret !== env("HOOK_SECRET")) return new Response("no", { status: 401 });
  const u = await req.json();

  // 1) Webhook database: tabel requests
  if (u.type === "INSERT" && u.table === "requests") {
    const r = await ambil(u.record.id);
    if (r) await kirim(env("MGR_ID"), r, "Permintaan material eksternal baru, mohon approve", true);
  }
  if (u.type === "UPDATE" && u.table === "requests") {
    const baru = u.record, lama = u.old_record;
    if (!lama.mgr_at && baru.mgr_at && !baru.ditolak_oleh) {
      const r = await ambil(baru.id);
      if (r) await kirim(env("GM_ID"), r, "Sudah disetujui Manager, menunggu approval GM", true);
    }
    if (!lama.gm_at && baru.gm_at && !baru.ditolak_oleh) {
      const r = await ambil(baru.id);
      if (r) await kirim(env("PG_ID"), r, "BA disetujui Manager dan GM, siap dikeluarkan", false);
    }
  }

  // 2) Pengingat berkala (dipanggil pg_cron)
  if (u.type === "REMIND") {
    const batas = new Date(Date.now() - JEDA_PENGINGAT_JAM * 3600_000).toISOString();
    const tahap = [
      { chat: env("MGR_ID"), q: db.from("requests").select("id").is("mgr_at", null), judul: "PENGINGAT: menunggu approval Manager" },
      { chat: env("GM_ID"), q: db.from("requests").select("id").not("mgr_at", "is", null).is("gm_at", null), judul: "PENGINGAT: menunggu approval GM" },
    ];
    for (const t of tahap) {
      const { data } = await t.q.is("ditolak_oleh", null).lt("last_remind", batas);
      for (const x of data ?? []) {
        const r = await ambil(x.id);
        if (r) await kirim(t.chat, r, t.judul, true);
        await db.from("requests").update({ last_remind: new Date().toISOString() }).eq("id", x.id);
      }
    }
  }

  // 3) Pesan dari Telegram
  if (u.message?.text === "/start") {
    await tg("sendMessage", { chat_id: u.message.chat.id, text: `ID Telegram Anda: ${u.message.from.id}` });
  }
  const q = u.callback_query;
  if (q) {
    const [act, id] = String(q.data).split("|");
    const dari = String(q.from.id);
    const role = dari === env("MGR_ID") ? "manager" : dari === env("GM_ID") ? "gm" : null;
    let note = "Anda tidak berwenang";
    if (role) {
      const { error } = await db.rpc(act === "ok" ? "bot_setujui" : "bot_tolak", { p_id: id, p_role: role });
      note = error ? error.message : act === "ok" ? "Disetujui" : "Ditolak";
      if (!error || error.message.includes("tidak menunggu")) {
        await tg("editMessageReplyMarkup", { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [] } });
      }
    }
    await tg("answerCallbackQuery", { callback_query_id: q.id, text: note, show_alert: true });
  }
  return new Response("ok");
});
