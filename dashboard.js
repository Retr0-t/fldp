// DASHBOARD MONITORING STOK. Bisa dibuka Waspang (tanpa login), Petugas Gudang, Manager, dan GM.
// Tamu hanya melihat stok eksternal per pemilik. Yang sudah login juga melihat stok Telkom Akses,
// status BA, dan pinjaman yang belum diganti.
let P=null,items=[],owners=[],stok=[],reqs=[],fOwner='',fCari='';
const NAMA={petugas:'Petugas Gudang',manager:'Manager',gm:'GM'};
const qty=(it,ow)=>{const s=stok.find(x=>x.item_id==it&&x.owner_id==ow);return s?s.qty:0};
async function muat(){await aksi(async()=>{
try{P=await profil()}catch(e){P=null}
[items,owners,stok]=await Promise.all([daftarItem(!!P),daftarPemilik(),daftarStok()]);
reqs=P?await daftarBA():[];
$('who').textContent=P?P.nama+' ('+NAMA[P.role]+')':'Waspang / tamu';
render()})}
function render(){
const kartu=(n,l)=>`<div class="card"><b>${n}</b><span>${l}</span></div>`;
const aktif=items.filter(m=>m.aktif),own=owners.filter(o=>o.aktif);
let c=kartu(aktif.length,'Jenis material aktif')+kartu(own.length,'Pemilik material aktif');
if(P){const pin=pinjaman();
c+=kartu(reqs.filter(r=>!r.x&&!r.mgr).length,'BA menunggu Manager')+kartu(reqs.filter(r=>!r.x&&r.mgr&&!r.gm).length,'BA menunggu GM')
 +kartu(reqs.filter(r=>!r.x&&r.gm&&!r.out).length,'BA siap dikeluarkan')+kartu(pin.length,'Pinjaman Telkom Akses belum diganti')}
$('view').innerHTML=`<div class="cards">${c}</div>
<section><h2>Stok per pemilik</h2><div class="row"><label>Pemilik <select id="fo"><option value="">Semua pemilik</option>${own.map(o=>`<option value="${o.id}">${esc(o.nama)}</option>`).join('')}</select></label>
<input class="g" id="cari" placeholder="Cari material"></div><div id="tabel"></div>
<p class="mut">Angka merah = stok habis. ${P?'Kolom Telkom Akses hanya terlihat setelah login.':''}</p></section>
${P?`<section><h2>Pinjaman Telkom Akses yang belum diganti</h2>${tblPinjaman()}</section>`:''}
<div class="row np">${P?`<button data-a="home">Buka halaman ${NAMA[P.role]}</button>`:'<span class="mut">Petugas Gudang, Manager, dan GM dapat login dari halaman depan untuk melihat data lengkap.</span>'}</div>`;
$('fo').value=fOwner;$('cari').value=fCari;tabel()}
function tabel(){
const cols=owners.filter(o=>(fOwner?o.id==fOwner:(o.aktif||stok.some(s=>s.owner_id==o.id&&s.qty>0))));
const rows=items.filter(m=>(m.aktif||(P&&P.role=='petugas'))&&m.nama.toLowerCase().includes(fCari.toLowerCase()));
$('tabel').innerHTML=`<div class="scroll"><table><tr><th>Material</th>${cols.map(o=>`<th class="num">${esc(o.nama)}</th>`).join('')}<th class="num">Total eksternal</th>${P?'<th class="num">Telkom Akses</th>':''}</tr>${
rows.map(m=>{const v=cols.map(o=>qty(m.id,o.id)),t=v.reduce((a,b)=>a+b,0);
return `<tr${m.aktif?'':' class="mut"'}><td>${esc(m.nama)} (${esc(m.satuan)})${m.aktif?'':' (nonaktif)'}</td>${v.map(x=>`<td class="num${x?'':' nol'}">${x}</td>`).join('')}<td class="num${t?'':' nol'}"><b>${t}</b></td>${P?`<td class="num${m.stok_ta?'':' nol'}">${m.stok_ta}</td>`:''}</tr>`}).join('')||`<tr><td colspan="${cols.length+3}">Tidak ada material yang cocok.</td></tr>`}</table></div>`}
const pinjaman=()=>reqs.filter(r=>r.out&&!r.x).flatMap(r=>r.lines.filter(c=>c.p>0&&!c.back).map(c=>({r,c})));
function tblPinjaman(){const l=pinjaman().sort((a,b)=>a.r.pemilik.localeCompare(b.r.pemilik));
return `<div class="scroll"><table><tr><th>Pemilik</th><th>Material</th><th class="num">Jumlah</th><th>No. BA</th><th>Dikeluarkan</th></tr>${l.map(({r,c})=>`<tr><td>${esc(r.pemilik)}</td><td>${esc(c.nama)}${c.sat?' ('+esc(c.sat)+')':''}</td><td class="num">${c.p}</td><td>${r.id}</td><td>${esc(r.out)}</td></tr>`).join('')||'<tr><td colspan="5">Tidak ada pinjaman yang menunggu diganti.</td></tr>'}</table></div>`}
document.addEventListener('change',ev=>{if(ev.target.id=='fo'){fOwner=ev.target.value;tabel()}});
document.addEventListener('input',ev=>{if(ev.target.id=='cari'){fCari=ev.target.value;tabel()}});
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
if(a=='refresh')muat();
if(a=='home'&&P)location.href=HALAMAN[P.role];
if(a=='back')P?location.href=HALAMAN[P.role]:(history.length>1?history.back():location.href='index.html')});
muat();
