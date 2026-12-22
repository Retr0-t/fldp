// LOGIKA & TAMPILAN: permintaan, stok, approval, BA, PDF.
// Butuh db.js (db, save) dan jsPDF dimuat lebih dulu.
const MGR=["Agung Setyo Laksono","916132"],GM=["Annisa Ayu Moninggar","896125"];
let tab='Permintaan',open=null,cart=[];
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const now=()=>new Date().toLocaleString('id-ID');
const say=(t,c='bad')=>$('msg').innerHTML=`<p class="${c}">${esc(t)}</p>`;
const status=r=>r.x?'Ditolak '+r.x:r.out?'Sudah dikeluarkan':r.gm?'Siap dikeluarkan':r.mgr?'Menunggu GM':'Menunggu Manager';
const nm=c=>c.m||db.items[c.i].n;
const split=(i,q)=>{const e=Math.min(q,db.items[i].e);return{i,q,e,p:q-e}};
function render(){
$('nav').innerHTML=['Permintaan','Daftar BA','Stok','Pinjaman'].map(t=>`<button aria-pressed="${t==tab}" data-a="tab" data-v="${t}">${t}</button>`).join('');
let h='';
if(open){h=ba(db.req.find(r=>r.id==open))}
else if(tab=='Permintaan'){h=`<section><h2>Permintaan material</h2>
<div class="row"><input class="g" id="pekerjaan" placeholder="Pekerjaan" value=""><input class="g" id="unit" placeholder="Mitra" value=""></div>
<div class="row"><input class="g" id="asal" placeholder="Asal gudang" value="Bandung"><input class="g" id="alamat" placeholder="Alamat gudang" value="Jl. Radio"></div>
<div class="row"><input class="g" id="perlu" placeholder="Lokasi project" value=""></div>
<div class="row"><input class="g" id="nama" placeholder="Nama Waspang (user)" value=""><input class="g" id="nikUser" placeholder="NIK Waspang" value=""><label class="g">TTD Waspang <input id="ttd" type="file" accept="image/*"></label></div>
<div class="row"><input class="g" id="pgNama" placeholder="Nama petugas gudang" value=""><input class="g" id="pgNik" placeholder="NIK petugas gudang" value=""></div>
<div class="row"><select class="g" id="item">${db.items.map((m,i)=>m.off?'':`<option value="${i}">${esc(m.n)} (eksternal ${m.e}, TA ${m.t})</option>`).join('')}</select><input id="qty" type="number" min="1" placeholder="Jumlah"><button data-a="add">Tambah</button></div>
<p class="mut">Material tidak ada di daftar? Ketik di sini. Otomatis dicatat sebagai pinjaman Telkom Akses.</p>
<div class="row"><input id="manKode" placeholder="ID barang (opsional)"><input id="manSat" placeholder="Satuan"><input class="g" id="manNama" placeholder="Nama barang"><input id="manQty" type="number" min="1" placeholder="Jumlah"><button data-a="manual">Tambah manual</button></div>
${cart.map(c=>`<div>${esc(nm(c))}: <b>${c.q}</b> <button data-a="del" data-v="${c.i}">Hapus</button>${c.p?`<div class="note">${c.m?'Tidak ada di stok eksternal.':'Stok eksternal kurang.'} ${c.p} dipinjam dari Telkom Akses dan wajib diganti fisik.</div>`:''}</div>`).join('')}
<div class="row"><button class="p" data-a="send">Ajukan dan buat BA</button></div></section>`}
else if(tab=='Daftar BA'){h=`<section><h2>Daftar BA</h2><div class="scroll"><table><tr><th>No. BA</th><th>User</th><th>Status</th><th></th></tr>${db.req.map(r=>`<tr><td>${r.id}</td><td>${esc(r.nama)}, ${esc(r.unit)}</td><td>${status(r)}</td><td><button data-a="open" data-v="${r.id}">Buka</button></td></tr>`).join('')||'<tr><td colspan="4">Belum ada BA. Buat dari menu Permintaan.</td></tr>'}</table></div></section>`}
else if(tab=='Stok'){const pg=$('role').value=='Petugas Gudang';
h=`<section><h2>Stok</h2><div class="scroll"><table><tr><th>Material</th><th>Eksternal</th><th>Telkom Akses</th>${pg?'<th>Atur stok</th>':''}</tr>${db.items.map((m,i)=>`<tr${m.off?' class="mut"':''}><td>${esc(m.n)}${m.off?' (nonaktif)':''}</td><td>${m.e}</td><td>${m.t}</td>${pg?`<td><div class="row"><select id="j${i}"><option value="e">Eksternal</option><option value="t">Telkom Akses</option></select><input id="q${i}" type="number" min="1" placeholder="Jml" style="width:70px"><input id="k${i}" placeholder="Alasan / keterangan" style="width:150px"><button data-a="adj" data-v="${i}" data-s="1">Tambah</button><button data-a="adj" data-v="${i}" data-s="-1">Kurangi</button><button data-a="off" data-v="${i}">${m.off?'Aktifkan':'Nonaktifkan'}</button></div></td>`:''}</tr>`).join('')}</table></div>
${pg?`<h2>Material baru</h2><div class="row"><input class="g" id="mn" placeholder="Nama material"><input id="ms" placeholder="Satuan"><input id="me" type="number" min="0" placeholder="Stok eksternal awal"><input id="mt" type="number" min="0" placeholder="Stok TA awal"><button data-a="newitem">Tambah material</button></div>`:'<p class="mut">Hanya Petugas Gudang yang dapat mengatur stok. Pilih peran Petugas Gudang di atas.</p>'}
<h2>Riwayat perubahan stok</h2>${(db.log||[]).slice(0,30).map(x=>`<div>${esc(x.at)}: ${esc(x.t)}</div>`).join('')||'<p class="mut">Belum ada.</p>'}</section>`}
else{const l=db.req.filter(r=>r.out).flatMap(r=>r.lines.map((c,k)=>({r,c,k}))).filter(o=>o.c.p);h=`<section><h2>Pinjaman stok Telkom Akses</h2>${l.map(({r,c,k})=>`<div class="row"><span class="g">${r.id}, ${esc(r.unit)}: ${c.p} ${esc(nm(c))}</span>${c.back?`<span class="ok">Diganti ${c.back}</span>`:`<button data-a="back" data-v="${r.id}|${k}">Tandai sudah diganti</button>`}</div>`).join('')||'<p>Belum ada pinjaman yang sudah dikeluarkan.</p>'}</section>`}
$('view').innerHTML=h}
const PM=["Arfan Riyadhi Amarullah","955071"];
const T=n=>{const s=['','Satu','Dua','Tiga','Empat','Lima','Enam','Tujuh','Delapan','Sembilan','Sepuluh','Sebelas'];return (n<12?s[n]:n<20?T(n-10)+' Belas':n<100?T(n/10|0)+' Puluh '+T(n%10):n<200?'Seratus '+T(n-100):n<1000?T(n/100|0)+' Ratus '+T(n%100):n<2000?'Seribu '+T(n-1000):T(n/1000|0)+' Ribu '+T(n%1000)).trim()};
function info(c){if(c.m)return[c.kode||c.m,c.m,c.sat||'-'];const n=db.items[c.i].n,m=n.match(/^(.*) \((.*)\)$/);return m?[m[1],m[1],m[2]]:[n,n,'-']}
function doc(r){const d=new Date(r.ts||Date.now()),f=o=>d.toLocaleDateString('id-ID',o),g=r.asal||'Bandung';
return{meta:[['Pekerjaan',r.pekerjaan],['Asal Gudang',g],['Alamat Gudang',r.alamat],['Mitra',r.unit],['Lokasi Project',r.perlu]],
text:`Pada hari ini ${f({weekday:'long'})} tanggal ${T(d.getDate())} bulan ${f({month:'long'})} tahun ${T(d.getFullYear())} telah dilakukan pengeluaran manual di Gudang ${g}. Pengeluaran material dilakukan secara manual karena Material Tidak ada di Sistem yang pekerjaannya harus segera dilaksanakan. Adapun material yang dikeluarkan sebagai berikut :`,
rows:[['No','ID Barang','Nama Barang','Satuan','Keterangan'],...r.lines.map((c,i)=>[i+1,...info(c),c.q].map(String))],
note:r.lines.filter(c=>c.p).map(c=>info(c)[1]+' '+c.p+' '+info(c)[2]).join(', '),
end:'Demikian Berita Acara ini dibuat dengan keadaan sebenarnya untuk dipergunakan sebagai mestinya',
date:'Tanggal '+f({day:'numeric',month:'long',year:'numeric'}),
sign:[['Petugas Gudang',r.pgNama,r.pgNik,'',r.out],['Waspang',r.nama,r.nikUser,r.ttd],['Mgr Shared Service Regional Jawa Barat',...MGR,'',r.mgr],['PM Deployment Area Bandung',...PM],['GM Regional Jawa Barat',...GM,'',r.gm]]}}
const noteText=n=>'Catatan: '+n+' dipinjam dari stok Telkom Akses dan wajib diganti secara fisik oleh External Business.';
function ba(r){const role=$('role').value,o=doc(r);
const can=!r.x&&((role=='Manager'&&!r.mgr)||(role=='GM'&&r.mgr&&!r.gm));
const sg=([j,n,k,img,at],i)=>`<div style="text-align:center;${i==4?'grid-column:1/-1':''}">${j}<div style="min-height:70px">${img?`<img src="${img}" alt="Tanda tangan" style="max-height:60px;max-width:100%">`:''}${at?`<br><small>Disetujui di sistem ${at}</small>`:''}</div>${esc(n||'')}<br>NIK. ${esc(k||'')}</div>`;
return `<section><div class="row np"><button data-a="close">Kembali</button><button data-a="pdf">Unduh PDF</button>${can?'<button class="p" data-a="ok">Setujui</button><button data-a="no">Tolak</button>':''}${role=='Petugas Gudang'&&r.gm&&!r.out&&!r.x?'<button class="p" data-a="out">Keluarkan barang</button>':''}<b>${status(r)}</b></div>
<div style="background:#fff;color:#000;padding:16px">
<h2 style="text-align:center">Berita Acara Pengeluaran Manual</h2>${o.meta.map(([a,b])=>`<div style="display:flex"><span style="width:130px">${a}</span><span>: ${esc(b||'')}</span></div>`).join('')}
<p>${esc(o.text)}</p><div class="scroll"><table style="--line:#000">${o.rows.map(x=>`<tr>${x.map(c=>`<td style="border-color:#000">${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>
${o.note?`<p>${esc(noteText(o.note))}</p>`:''}<p>${o.end}</p><p style="text-align:right">${o.date}</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">${o.sign.slice(0,2).map(sg).join('')}<div style="grid-column:1/-1;text-align:center">Mengetahui/Menyetujui</div>${o.sign.slice(2).map((x,i)=>sg(x,i+2)).join('')}</div></div></section>`}
async function pdf(r){
const dl=window.claude?await window.claude.use('downloads'):null;
if(!window.jspdf)return say('Unduh PDF tidak tersedia di tampilan ini.');
const d=new jspdf.jsPDF(),o=doc(r),mid={align:'center'};let y=45;
const pic=(u,x,t,w,h)=>{const p=d.getImageProperties(u),k=Math.min(w/p.width,h/p.height);d.addImage(u,'JPEG',x-p.width*k/2,t,p.width*k,p.height*k)};
const need=h=>{if(y+h>287){d.addPage();y=20}};
const para=t=>{const a=d.splitTextToSize(t,180);need(a.length*5);d.text(a,15,y);y+=a.length*5+3};

d.setFontSize(13).setFont('helvetica','bold').text('Berita Acara Pengeluaran Manual',105,35,mid);d.setFontSize(10).setFont('helvetica','normal');
o.meta.forEach(([a,b])=>{const t=d.splitTextToSize(': '+(b||''),140);d.text(a,15,y);d.text(t,55,y);y+=t.length*5});y+=2;para(o.text);
const w=[10,50,60,22,38];o.rows.forEach(x=>{const c=x.map((t,i)=>d.splitTextToSize(t,w[i]-3)),h=Math.max(...c.map(a=>a.length))*5+2;need(h);let X=15;c.forEach((a,i)=>{d.rect(X,y,w[i],h);d.text(a,X+1.5,y+4.5);X+=w[i]});y+=h});y+=7;
if(o.note)para(noteText(o.note));para(o.end);need(125);d.text(o.date,190,y,{align:'right'});y+=9;
const at=[[50,0],[160,0],[50,46],[160,46],[105,84]];
o.sign.forEach(([j,n,k,img,ok],i)=>{const[x,dy]=at[i],t=y+dy;d.text(j,x,t,mid);if(img)pic(img,x,t+2,55,17);if(ok)d.setFontSize(8).text('Disetujui di sistem '+ok,x,t+21,mid).setFontSize(10);d.text(String(n||''),x,t+27,mid);d.text('NIK. '+(k||''),x,t+32,mid)});
d.text('Mengetahui/Menyetujui',105,y+40,mid);
try{if(dl)await dl.save({filename:r.id+'.pdf',data:d.output('blob')});else d.save(r.id+'.pdf')}catch(x){say('PDF tidak jadi diunduh. Coba tekan lagi.')}}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b)return;
const a=b.dataset.a,v=b.dataset.v,role=$('role').value,r=db.req.find(x=>x.id==open);
$('msg').innerHTML='';
if(a=='pdf')return pdf(r);
const keep={};['pekerjaan','unit','asal','alamat','perlu','nama','nikUser','pgNama','pgNik'].forEach(i=>{if($(i))keep[i]=$(i).value});
if(a=='tab'){tab=v;open=null}
if(a=='open')open=v;
if(a=='close')open=null;
if(a=='add'){const i=+$('item').value,q=Math.floor(+$('qty').value),m=db.items[i];
if(!(q>0))return say('Isi jumlah lebih dari 0.');
if(q>m.e+m.t)return say('Stok eksternal dan Telkom Akses tidak cukup. Maksimal '+(m.e+m.t)+'.');
cart=cart.filter(c=>c.i!=i).concat(split(i,q))}
if(a=='manual'){const m=$('manNama').value.trim(),q=Math.floor(+$('manQty').value);
if(!m||!(q>0))return say('Isi nama material dan jumlah lebih dari 0.');
if(db.items.some(x=>x.n.toLowerCase()==m.toLowerCase()))return say('Material ini ada di daftar. Pilih dari daftar.');
cart=cart.concat({i:'m'+Date.now(),m,kode:$('manKode').value.trim(),sat:$('manSat').value.trim(),q,e:0,p:q});a='add'}
if(a=='del')cart=cart.filter(c=>c.i!=v);
if(a=='send'){if(!cart.length||Object.values(keep).some(s=>!s.trim()))return say('Lengkapi nama, unit, keperluan, dan minimal satu material.');
const lines=cart.map(c=>c.m?c:split(c.i,c.q));
if(lines.some(c=>!c.m&&c.p>db.items[c.i].t))return say('Stok berubah. Hapus lalu tambahkan ulang material.');
lines.filter(c=>!c.m).forEach(c=>{db.items[c.i].e-=c.e;db.items[c.i].t-=c.p});
open='BA-'+new Date().getFullYear()+'-'+String(++db.seq).padStart(4,'0');
db.req.unshift({id:open,at:now(),...keep,lines,ttd:ttdImg,ts:Date.now()});cart=[];ttdImg='';tab='Daftar BA'}
if(a=='ok')r[role=='GM'?'gm':'mgr']=now();
if(a=='no'){r.x=role;r.lines.filter(c=>!c.m).forEach(c=>{db.items[c.i].e+=c.e;db.items[c.i].t+=c.p})}
if(a=='out')r.out=now();
if(['adj','off','newitem'].includes(a)&&role!='Petugas Gudang')return say('Hanya Petugas Gudang yang dapat mengatur stok.');
const lg=t=>{(db.log=db.log||[]).unshift({at:now(),t})};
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
if(a=='back'){if(role!='Petugas Gudang')return say('Hanya Petugas Gudang yang dapat mencatat penggantian.');
const[id,k]=v.split('|'),c=db.req.find(x=>x.id==id).lines[k];c.back=now();if(!c.m)db.items[c.i].t+=c.p}
save();render();
if(a=='add'||a=='del')for(const i in keep)$(i).value=keep[i]});
let ttdImg='';
document.addEventListener('change',ev=>{const id=ev.target.id,file=ev.target.files&&ev.target.files[0];if(id!='ttd'||!file)return;
const img=new Image(),f=new FileReader();
img.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,400/img.width,200/img.height);c.width=img.width*k;c.height=img.height*k;
const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);const u=c.toDataURL('image/jpeg',0.85);
ttdImg=u;say('Gambar sudah terpasang.','ok')};
img.onerror=()=>say('File itu tidak bisa dibaca sebagai gambar. Coba JPG atau PNG.');
f.onload=()=>img.src=f.result;f.readAsDataURL(file)});
$('role').onchange=render;render();
