// HALAMAN PETUGAS GUDANG: atur stok, lihat BA, keluarkan barang setelah disetujui.
let P,tab='Daftar BA',open=null;
async function render(){await aksi(async()=>{
$('nav').hidden=!!open;
$('nav').innerHTML=['Daftar BA','Stok','Pinjaman'].map(t=>`<button aria-pressed="${t==tab}" data-a="tab" data-v="${t}">${t}</button>`).join('');
let h='';
if(open){const r=await ambilBA(open);
h=`<section><div class="row np"><button data-a="close">Kembali</button><button data-a="pdfview">Preview PDF</button><button data-a="pdfsave">Unduh PDF</button>${r.gm&&!r.out&&!r.x?'<button class="p" data-a="out">Keluarkan barang</button>':''}<b>${status(r)}</b></div>${baHtml(r)}<div id="pv"></div></section>`}
else if(tab=='Daftar BA'){const l=await daftarBA();
h=`<section><h2>Daftar BA</h2><div class="scroll"><table><tr><th>No. BA</th><th>Waspang</th><th>Status</th><th></th></tr>${l.map(r=>`<tr><td>${r.id}</td><td>${esc(r.nama)}, ${esc(r.unit)}</td><td>${status(r)}</td><td><button data-a="open" data-v="${r.id}">Buka</button></td></tr>`).join('')||'<tr><td colspan="4">Belum ada BA.</td></tr>'}</table></div></section>`}
else if(tab=='Stok'){const it=await daftarItem(true),lg=await riwayatStok();
h=`<section><h2>Stok</h2><div class="scroll"><table><tr><th>Material</th><th>Eksternal</th><th>Telkom Akses</th><th>Atur stok</th></tr>${it.map(m=>`<tr${m.aktif?'':' class="mut"'}><td>${esc(m.nama)} (${esc(m.satuan)})${m.aktif?'':' (nonaktif)'}</td><td>${m.stok_eksternal}</td><td>${m.stok_ta}</td><td><div class="row"><select id="j${m.id}"><option value="e">Eksternal</option><option value="t">Telkom Akses</option></select><input id="q${m.id}" type="number" min="1" placeholder="Jml" style="width:70px"><input id="k${m.id}" placeholder="Alasan / keterangan" style="width:150px"><button data-a="adj" data-v="${m.id}" data-s="1">Tambah</button><button data-a="adj" data-v="${m.id}" data-s="-1">Kurangi</button><button data-a="off" data-v="${m.id}" data-on="${m.aktif?1:0}">${m.aktif?'Nonaktifkan':'Aktifkan'}</button></div></td></tr>`).join('')}</table></div>
<h2>Material baru</h2><div class="row"><input class="g" id="mn" placeholder="Nama material"><input id="ms" placeholder="Satuan"><input id="me" type="number" min="0" placeholder="Stok eksternal awal"><input id="mt" type="number" min="0" placeholder="Stok TA awal"><button data-a="newitem">Tambah material</button></div>
<h2>Riwayat perubahan stok</h2>${lg.map(x=>`<div>${esc(fmt(x.waktu))}: ${esc(x.catatan)} (${esc(x.oleh||'')})</div>`).join('')||'<p class="mut">Belum ada.</p>'}</section>`}
else{const l=(await daftarBA()).filter(r=>r.out).flatMap(r=>r.lines.filter(c=>c.p>0).map(c=>({r,c})));
h=`<section><h2>Pinjaman stok Telkom Akses</h2>${l.map(({r,c})=>`<div class="row"><span class="g">${r.id}, ${esc(r.unit)}: ${c.p} ${esc(c.nama)}</span>${c.back?`<span class="ok">Diganti ${c.back}</span>`:`<button data-a="back" data-v="${c.id}">Tandai sudah diganti</button>`}</div>`).join('')||'<p>Belum ada pinjaman yang sudah dikeluarkan.</p>'}</section>`}
$('view').innerHTML=h})}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b||b.dataset.a=='keluar')return;
const a=b.dataset.a,v=b.dataset.v;$('msg').innerHTML='';
if(a=='tab'){tab=v;open=null;return render()}
if(a=='open'){open=v;return render()}
if(a=='close'){open=null;return render()}
aksi(async()=>{
if(a=='pdfview')return pdfPreview(await ambilBA(open));
if(a=='pdfsave')return pdfSave(await ambilBA(open));
if(a=='out')await rpc('keluarkan',{p_id:open});
if(a=='adj'){const q=Math.floor(+$('q'+v).value),k=$('k'+v).value.trim(),sg=+b.dataset.s;
if(!(q>0))throw new Error('Isi jumlah lebih dari 0.');if(!k)throw new Error('Isi alasan / keterangan.');
await rpc('atur_stok',{p_item:+v,p_jenis:$('j'+v).value=='e'?'eksternal':'ta',p_delta:sg*q,p_alasan:k})}
if(a=='off')await rpc('aktifkan_material',{p_item:+v,p_aktif:b.dataset.on!='1'});
if(a=='newitem'){const n=$('mn').value.trim(),sat=$('ms').value.trim();
if(!n||!sat)throw new Error('Isi nama material dan satuan.');
await rpc('tambah_material',{p_nama:n,p_satuan:sat,p_eks:Math.max(0,Math.floor(+$('me').value||0)),p_ta:Math.max(0,Math.floor(+$('mt').value||0))})}
if(a=='back')await rpc('ganti_pinjaman',{p_line:+v});
await render();say('Berhasil.','ok')})});
(async()=>{P=await jaga('petugas');if(!P)return;$('who').textContent=P.nama+' (Petugas Gudang)';render()})();
