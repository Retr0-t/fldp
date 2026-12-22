// HALAMAN PETUGAS GUDANG: atur stok, lihat BA, keluarkan barang setelah disetujui.
jaga('Petugas Gudang');
let tab='Daftar BA',open=null;
function render(){
$('nav').hidden=!!open;
$('nav').innerHTML=['Daftar BA','Stok','Pinjaman'].map(t=>`<button aria-pressed="${t==tab}" data-a="tab" data-v="${t}">${t}</button>`).join('');
let h='';
if(open){const r=db.req.find(x=>x.id==open);
h=`<section><div class="row np"><button data-a="close">Kembali</button><button data-a="pdfview">Preview PDF</button><button data-a="pdfsave">Unduh PDF</button>${r.gm&&!r.out&&!r.x?'<button class="p" data-a="out">Keluarkan barang</button>':''}<b>${status(r)}</b></div>${baHtml(r)}<div id="pv"></div></section>`}
else if(tab=='Daftar BA'){h=`<section><h2>Data petugas gudang (untuk BA)</h2><div class="row"><input class="g" id="pgn" placeholder="Nama petugas gudang" value="${esc(db.pg.nama)}"><input class="g" id="pgk" placeholder="NIK petugas gudang" value="${esc(db.pg.nik)}"><button data-a="pgsave">Simpan</button></div></section>
<section><h2>Daftar BA</h2><div class="scroll"><table><tr><th>No. BA</th><th>Waspang</th><th>Status</th><th></th></tr>${db.req.map(r=>`<tr><td>${r.id}</td><td>${esc(r.nama)}, ${esc(r.unit)}</td><td>${status(r)}</td><td><button data-a="open" data-v="${r.id}">Buka</button></td></tr>`).join('')||'<tr><td colspan="4">Belum ada BA.</td></tr>'}</table></div></section>`}
else if(tab=='Stok'){
h=`<section><h2>Stok</h2><div class="scroll"><table><tr><th>Material</th><th>Eksternal</th><th>Telkom Akses</th><th>Atur stok</th></tr>${db.items.map((m,i)=>`<tr${m.off?' class="mut"':''}><td>${esc(m.n)}${m.off?' (nonaktif)':''}</td><td>${m.e}</td><td>${m.t}</td><td><div class="row"><select id="j${i}"><option value="e">Eksternal</option><option value="t">Telkom Akses</option></select><input id="q${i}" type="number" min="1" placeholder="Jml" style="width:70px"><input id="k${i}" placeholder="Alasan / keterangan" style="width:150px"><button data-a="adj" data-v="${i}" data-s="1">Tambah</button><button data-a="adj" data-v="${i}" data-s="-1">Kurangi</button><button data-a="off" data-v="${i}">${m.off?'Aktifkan':'Nonaktifkan'}</button></div></td></tr>`).join('')}</table></div>
<h2>Material baru</h2><div class="row"><input class="g" id="mn" placeholder="Nama material"><input id="ms" placeholder="Satuan"><input id="me" type="number" min="0" placeholder="Stok eksternal awal"><input id="mt" type="number" min="0" placeholder="Stok TA awal"><button data-a="newitem">Tambah material</button></div>
<h2>Riwayat perubahan stok</h2>${db.log.slice(0,30).map(x=>`<div>${esc(x.at)}: ${esc(x.t)}</div>`).join('')||'<p class="mut">Belum ada.</p>'}</section>`}
else{const l=db.req.filter(r=>r.out).flatMap(r=>r.lines.map((c,k)=>({r,c,k}))).filter(o=>o.c.p);
h=`<section><h2>Pinjaman stok Telkom Akses</h2>${l.map(({r,c,k})=>`<div class="row"><span class="g">${r.id}, ${esc(r.unit)}: ${c.p} ${esc(nm(c))}</span>${c.back?`<span class="ok">Diganti ${c.back}</span>`:`<button data-a="back" data-v="${r.id}|${k}">Tandai sudah diganti</button>`}</div>`).join('')||'<p>Belum ada pinjaman yang sudah dikeluarkan.</p>'}</section>`}
$('view').innerHTML=h}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b||b.dataset.a=='keluar')return;sync();$('msg').innerHTML='';
const a=b.dataset.a,v=b.dataset.v,r=db.req.find(x=>x.id==open);
const lg=t=>db.log.unshift({at:now(),t});
if(a=='tab'){tab=v;open=null}
if(a=='open')open=v;
if(a=='close')open=null;
if(a=='pdfview')return pdfPreview(r);
if(a=='pdfsave')return pdfSave(r);
if(a=='pgsave'){db.pg={nama:$('pgn').value.trim(),nik:$('pgk').value.trim()};say('Data petugas tersimpan.','ok')}
if(a=='out'){if(!db.pg.nama||!db.pg.nik)return say('Isi nama dan NIK petugas gudang dulu di menu Daftar BA.');
if(!r.gm||r.out||r.x)return say('BA ini belum bisa dikeluarkan.');r.pgNama=db.pg.nama;r.pgNik=db.pg.nik;r.out=now()}
if(a=='adj'){const m=db.items[v],q=Math.floor(+$('q'+v).value),k=$('k'+v).value.trim(),jn=$('j'+v).value,sg=+b.dataset.s,lbl=jn=='e'?'eksternal':'Telkom Akses';
if(!(q>0))return say('Isi jumlah lebih dari 0.');
if(!k)return say('Isi alasan / keterangan.');
if(sg<0&&m[jn]<q)return say('Stok '+lbl+' hanya '+m[jn]+'. Tidak bisa dikurangi '+q+'.');
m[jn]+=sg*q;lg(`${sg>0?'Tambah':'Kurangi'} ${q} ${m.n} (${lbl}). ${k}`)}
if(a=='off'){const m=db.items[v];m.off=!m.off;lg((m.off?'Nonaktifkan ':'Aktifkan ')+m.n)}
if(a=='newitem'){const n=$('mn').value.trim(),sat=$('ms').value.trim(),e=Math.max(0,Math.floor(+$('me').value||0)),t=Math.max(0,Math.floor(+$('mt').value||0));
if(!n||!sat)return say('Isi nama material dan satuan.');
const nn=`${n} (${sat})`;if(db.items.some(x=>x.n.toLowerCase()==nn.toLowerCase()))return say('Material ini sudah ada.');
db.items.push({n:nn,e,t});lg(`Material baru ${nn}, eksternal ${e}, Telkom Akses ${t}`)}
if(a=='back'){const[id,k]=v.split('|'),c=db.req.find(x=>x.id==id).lines[k];c.back=now();if(!c.m)db.items[c.i].t+=c.p}
save();render()});
render();
