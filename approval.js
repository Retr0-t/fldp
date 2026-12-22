// HALAMAN MANAGER & GM: hanya persetujuan dan preview PDF.
jaga('Manager','GM');
const role=sesi();
const pending=r=>!r.x&&(role=='GM'?r.mgr&&!r.gm:!r.mgr);
let open=null;
$('who').textContent=(role=='GM'?GM:MGR)[0]+' ('+role+')';
const tbl=l=>`<div class="scroll"><table><tr><th>No. BA</th><th>Waspang / Mitra</th><th>Material</th><th>Status</th><th></th></tr>${l.map(r=>`<tr><td>${r.id}</td><td>${esc(r.nama)}, ${esc(r.unit)}</td><td>${r.lines.map(c=>esc(nm(c))+' '+c.q).join(', ')}</td><td>${status(r)}</td><td><button data-a="open" data-v="${r.id}">Buka</button></td></tr>`).join('')||'<tr><td colspan="5">Tidak ada.</td></tr>'}</table></div>`;
function render(){let h;
if(open){const r=db.req.find(x=>x.id==open);
h=`<section><div class="row np"><button data-a="close">Kembali</button><button data-a="pdfview">Preview PDF</button><button data-a="pdfsave">Unduh PDF</button>${pending(r)?'<button class="p" data-a="ok">Setujui</button><button data-a="no">Tolak</button>':''}<b>${status(r)}</b></div>${baHtml(r)}<div id="pv"></div></section>`}
else{const m=db.req.filter(pending);h=`<section><h2>Menunggu persetujuan ${role} (${m.length})</h2>${tbl(m)}</section><section><h2>Riwayat</h2>${tbl(db.req.filter(r=>!pending(r)))}</section>`}
$('view').innerHTML=h}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b||b.dataset.a=='keluar')return;sync();$('msg').innerHTML='';
const a=b.dataset.a,r=db.req.find(x=>x.id==open);
if(a=='open')open=b.dataset.v;
if(a=='close')open=null;
if(a=='pdfview')return pdfPreview(r);
if(a=='pdfsave')return pdfSave(r);
if(a=='ok'||a=='no'){if(!pending(r))return say('BA ini sudah tidak menunggu persetujuan Anda.');
if(a=='ok')r[role=='GM'?'gm':'mgr']=now();else{r.x=role;restoreStock(r)}}
save();render()});
render();
