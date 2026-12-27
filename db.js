// DATABASE: satu-satunya file yang bicara dengan Supabase. Semua perubahan data lewat fungsi (RPC) di server.
const sb=SUPABASE_KEY?supabase.createClient(SUPABASE_URL,SUPABASE_KEY):null;
if(!sb)document.addEventListener('DOMContentLoaded',()=>document.body.insertAdjacentHTML('afterbegin','<p style="color:#a52a2a;padding:12px">config.js belum diisi: tempel Publishable key Supabase di SUPABASE_KEY.</p>'));
const ok=res=>{if(res.error)throw new Error(res.error.message);return res.data};
const fmt=t=>t?new Date(t).toLocaleString('id-ID'):'';
const LIST='id,dibuat,owner_id,pekerjaan,mitra,asal,alamat,lokasi,waspang_nama,waspang_nik,pm_nama,pm_nik,mgr_at,gm_at,out_at,ditolak_oleh,pg_nama,pg_nik,request_lines(*)';
// Ubah baris database menjadi bentuk yang dipakai tampilan BA
function toReq(x,own={}){return{id:x.id,pemilik:own[x.owner_id]||'',at:fmt(x.dibuat),ts:new Date(x.dibuat).getTime(),pekerjaan:x.pekerjaan,unit:x.mitra,asal:x.asal,alamat:x.alamat,perlu:x.lokasi,
nama:x.waspang_nama,nikUser:x.waspang_nik,ttd:x.ttd_waspang,pmNama:x.pm_nama,pmNik:x.pm_nik,pmTtd:x.ttd_pm,
mgr:fmt(x.mgr_at),gm:fmt(x.gm_at),out:fmt(x.out_at),x:x.ditolak_oleh,pgNama:x.pg_nama,pgNik:x.pg_nik,
lines:(x.request_lines||[]).sort((a,b)=>a.id-b.id).map(l=>({id:l.id,i:l.item_id,nama:l.nama,kode:l.kode,sat:l.satuan,q:l.qty,e:l.dari_eksternal,p:l.pinjam_ta,back:fmt(l.diganti_at)}))}}
const daftarItem=async lengkap=>ok(await sb.from('items').select(lengkap?'*':'id,nama,satuan,aktif').order('id'));
const daftarPemilik=async()=>ok(await sb.from('owners').select('id,nama,aktif').order('nama'));
const daftarStok=async()=>ok(await sb.from('stock').select('item_id,owner_id,qty'));
const petaPemilik=async()=>Object.fromEntries((await daftarPemilik()).map(o=>[o.id,o.nama]));
const daftarBA=async()=>{const[own,rows]=await Promise.all([petaPemilik(),sb.from('requests').select(LIST).order('dibuat',{ascending:false})]);return ok(rows).map(x=>toReq(x,own))};
const ambilBA=async id=>{const own=await petaPemilik();return toReq(ok(await sb.from('requests').select('*, request_lines(*)').eq('id',id).single()),own)};
const riwayatStok=async()=>ok(await sb.from('stock_log').select('waktu,oleh,catatan').order('waktu',{ascending:false}).limit(30));
const rpc=async(fn,args)=>ok(await sb.rpc(fn,args));
