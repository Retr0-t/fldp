// HALAMAN MANAGER & GM: hanya persetujuan dan preview PDF.
let P,role,open=null;
const pending=r=>!r.x&&(role=='gm'?r.mgr&&!r.gm:!r.mgr);
const tbl=l=>`<div class="scroll"><table><tr><th>No. BA</th><th>Waspang / Mitra</th><th>Pemilik</th><th>Material</th><th>Status</th><th></th></tr>${l.map(r=>`<tr><td>${r.id}</td><td>${esc(r.nama)}, ${esc(r.unit)}</td><td>${esc(r.pemilik)}</td><td>${r.lines.map(c=>esc(c.nama)+' '+c.q).join(', ')}</td><td>${status(r)}</td><td><button data-a="open" data-v="${r.id}">Buka</button></td></tr>`).join('')||'<tr><td colspan="6">Tidak ada.</td></tr>'}</table></div>`;
async function render(){await aksi(async()=>{let h;
if(open){const r=await ambilBA(open);
h=`<section><div class="row np"><button data-a="close">Kembali</button><button data-a="pdfview">Preview PDF</button><button data-a="pdfsave">Unduh PDF</button>${pending(r)?'<button class="p" data-a="ok">Setujui</button><button data-a="no">Tolak</button>':''}<b>${status(r)}</b></div>${baHtml(r)}<div id="pv"></div></section>`}
else{const all=await daftarBA(),m=all.filter(pending);
h=`<section><h2>Menunggu persetujuan ${role=='gm'?'GM':'Manager'} (${m.length})</h2>${tbl(m)}</section><section><h2>Riwayat</h2>${tbl(all.filter(r=>!pending(r)))}</section><div class="row np"><button data-a="refresh">Segarkan</button></div>`}
$('view').innerHTML=h})}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b||['keluar','dash'].includes(b.dataset.a))return;$('msg').innerHTML='';
const a=b.dataset.a;
if(a=='open'){open=b.dataset.v;return render()}
if(a=='close'){open=null;return render()}
if(a=='refresh')return render();
aksi(async()=>{
if(a=='pdfview')return pdfPreview(await ambilBA(open));
if(a=='pdfsave')return pdfSave(await ambilBA(open));
if(a=='ok'||a=='no'){await rpc(a=='ok'?'setujui':'tolak',{p_id:open});await render();say(a=='ok'?'BA disetujui.':'BA ditolak, stok dikembalikan.','ok')}})});
(async()=>{P=await jaga('manager','gm');if(!P)return;role=P.role;$('who').textContent=P.nama+' ('+(role=='gm'?'GM':'Manager')+')';render()})();
