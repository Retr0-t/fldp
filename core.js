// BERSAMA: fungsi umum, tampilan BA, dan PDF. Dipakai semua halaman.
const MGR=["Agung Setyo Laksono","916132"],GM=["Annisa Ayu Moninggar","896125"];
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const now=()=>new Date().toLocaleString('id-ID');
const say=(t,c='bad')=>{$('msg').innerHTML=`<p class="${c}">${esc(t)}</p>`};
const status=r=>r.x?'Ditolak '+r.x:r.out?'Sudah dikeluarkan':r.gm?'Siap dikeluarkan':r.mgr?'Menunggu GM':'Menunggu Manager';
const nm=c=>c.m||db.items[c.i].n;
const split=(i,q)=>{const e=Math.min(q,db.items[i].e);return{i,q,e,p:q-e}};
const restoreStock=r=>r.lines.filter(c=>!c.m).forEach(c=>{db.items[c.i].e+=c.e;db.items[c.i].t+=c.p});
function shrink(file,ok){const img=new Image(),f=new FileReader();
img.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,400/img.width,200/img.height);c.width=img.width*k;c.height=img.height*k;
const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',0.85))};
img.onerror=()=>say('File itu tidak bisa dibaca sebagai gambar. Coba JPG atau PNG.');
f.onload=()=>img.src=f.result;f.readAsDataURL(file)}
const T=n=>{const s=['','Satu','Dua','Tiga','Empat','Lima','Enam','Tujuh','Delapan','Sembilan','Sepuluh','Sebelas'];return (n<12?s[n]:n<20?T(n-10)+' Belas':n<100?T(n/10|0)+' Puluh '+T(n%10):n<200?'Seratus '+T(n-100):n<1000?T(n/100|0)+' Ratus '+T(n%100):n<2000?'Seribu '+T(n-1000):T(n/1000|0)+' Ribu '+T(n%1000)).trim()};
function info(c){if(c.m)return[c.kode||c.m,c.m,c.sat||'-'];const n=db.items[c.i].n,m=n.match(/^(.*) \((.*)\)$/);return m?[m[1],m[1],m[2]]:[n,n,'-']}
function doc(r){const d=new Date(r.ts||Date.now()),f=o=>d.toLocaleDateString('id-ID',o),g=r.asal||'Bandung';
return{meta:[['Pekerjaan',r.pekerjaan],['Asal Gudang',g],['Alamat Gudang',r.alamat],['Mitra',r.unit],['Lokasi Project',r.perlu]],
text:`Pada hari ini ${f({weekday:'long'})} tanggal ${T(d.getDate())} bulan ${f({month:'long'})} tahun ${T(d.getFullYear())} telah dilakukan pengeluaran manual di Gudang ${g}. Pengeluaran material dilakukan secara manual karena Material Tidak ada di Sistem yang pekerjaannya harus segera dilaksanakan. Adapun material yang dikeluarkan sebagai berikut :`,
rows:[['No','ID Barang','Nama Barang','Satuan','Keterangan'],...r.lines.map((c,i)=>[i+1,...info(c),c.q].map(String))],
note:r.lines.filter(c=>c.p).map(c=>info(c)[1]+' '+c.p+' '+info(c)[2]).join(', '),
end:'Demikian Berita Acara ini dibuat dengan keadaan sebenarnya untuk dipergunakan sebagai mestinya',
date:'Tanggal '+f({day:'numeric',month:'long',year:'numeric'}),
sign:[['Petugas Gudang',r.pgNama,r.pgNik,'',r.out],['Waspang',r.nama,r.nikUser,r.ttd],['Mgr Shared Service Regional Jawa Barat',...MGR,'',r.mgr],['PM Deployment Area Bandung',r.pmNama,r.pmNik,r.pmTtd],['GM Regional Jawa Barat',...GM,'',r.gm]]}}
const noteText=n=>'Catatan: '+n+' dipinjam dari stok Telkom Akses dan wajib diganti secara fisik oleh External Business.';
function baHtml(r){const o=doc(r);
const sg=([j,n,k,img,at],i)=>`<div style="text-align:center;${i==4?'grid-column:1/-1':''}">${j}<div style="min-height:70px">${img?`<img src="${img}" alt="Tanda tangan" style="max-height:60px;max-width:100%">`:''}${at?`<br><small>Disetujui di sistem ${at}</small>`:''}</div>${esc(n||'')}<br>NIK. ${esc(k||'')}</div>`;
return `<div style="background:#fff;color:#000;padding:16px">
<h2 style="text-align:center">Berita Acara Pengeluaran Manual</h2>${o.meta.map(([a,b])=>`<div style="display:flex"><span style="width:130px">${a}</span><span>: ${esc(b||'')}</span></div>`).join('')}
<p>${esc(o.text)}</p><div class="scroll"><table>${o.rows.map(x=>`<tr>${x.map(c=>`<td style="border-color:#000">${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>
${o.note?`<p>${esc(noteText(o.note))}</p>`:''}<p>${o.end}</p><p style="text-align:right">${o.date}</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">${o.sign.slice(0,2).map(sg).join('')}<div style="grid-column:1/-1;text-align:center">Mengetahui/Menyetujui</div>${o.sign.slice(2).map((x,i)=>sg(x,i+2)).join('')}</div></div>`}
function buildPdf(r){
if(!window.jspdf){say('Pustaka PDF belum termuat. Periksa koneksi internet.');return null}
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
d.text('Mengetahui/Menyetujui',105,y+40,mid);return d}
function pdfPreview(r){const d=buildPdf(r);if(d)$('pv').innerHTML=`<iframe title="Preview PDF" src="${d.output('bloburl')}"></iframe>`}
function pdfSave(r){const d=buildPdf(r);if(d)d.save(r.id+'.pdf')}
