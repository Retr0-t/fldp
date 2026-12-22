// HALAMAN USER (Waspang): hanya membuat permintaan material.
jaga('User');
let cart=[],ttd='',ttdPm='';
const FIELDS=['pekerjaan','unit','asal','alamat','perlu','nama','nikUser','pmNama','pmNik'];
function isi(){$('item').innerHTML=db.items.map((m,i)=>m.off?'':`<option value="${i}">${esc(m.n)} (stok eksternal ${m.e})</option>`).join('');
$('cart').innerHTML=cart.map(c=>`<div>${esc(nm(c))}: <b>${c.q}</b> <button data-a="del" data-v="${c.i}">Hapus</button>${c.p?`<div class="note">${c.m?'Tidak ada di stok eksternal.':'Stok eksternal kurang.'} ${c.p} dipinjam dari Telkom Akses dan wajib diganti fisik.</div>`:''}</div>`).join('')}
document.addEventListener('change',ev=>{const f=ev.target.files&&ev.target.files[0];const id=ev.target.id;if(!['ttd','ttdPm'].includes(id)||!f)return;
shrink(f,u=>{const pv=$(id=='ttd'?'prev':'prevPm');if(id=='ttd')ttd=u;else ttdPm=u;pv.src=u;pv.hidden=false})});
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b)return;sync();$('msg').innerHTML='';const a=b.dataset.a;
if(a=='add'){const i=+$('item').value,q=Math.floor(+$('qty').value),m=db.items[i];
if(!m||!(q>0))return say('Pilih material dan isi jumlah lebih dari 0.');
if(q>m.e+m.t)return say('Stok tidak cukup. Maksimal '+(m.e+m.t)+'.');
cart=cart.filter(c=>c.i!=i).concat(split(i,q));$('qty').value=''}
if(a=='manual'){const m=$('manNama').value.trim(),q=Math.floor(+$('manQty').value);
if(!m||!(q>0))return say('Isi nama material dan jumlah lebih dari 0.');
if(db.items.some(x=>x.n.toLowerCase()==m.toLowerCase()))return say('Material ini ada di daftar. Pilih dari daftar.');
cart=cart.concat({i:'m'+Date.now(),m,kode:$('manKode').value.trim(),sat:$('manSat').value.trim(),q,e:0,p:q});['manNama','manQty','manKode','manSat'].forEach(i=>$(i).value='')}
if(a=='del')cart=cart.filter(c=>c.i!=b.dataset.v);
if(a=='send'){if(!cart.length||FIELDS.some(i=>!$(i).value.trim()))return say('Lengkapi semua isian dan minimal satu material.');
const lines=cart.map(c=>c.m?c:split(c.i,c.q));
if(lines.some(c=>!c.m&&c.p>db.items[c.i].t))return say('Stok berubah. Hapus lalu tambahkan ulang material.');
lines.filter(c=>!c.m).forEach(c=>{db.items[c.i].e-=c.e;db.items[c.i].t-=c.p});
const id='BA-'+new Date().getFullYear()+'-'+String(++db.seq).padStart(4,'0'),v={};FIELDS.forEach(i=>v[i]=$(i).value.trim());
db.req.unshift({id,at:now(),ts:Date.now(),...v,lines,ttd,pmTtd:ttdPm});save();
cart=[];ttd=ttdPm='';['pekerjaan','unit','perlu','nama','nikUser','pmNama','pmNik'].forEach(i=>$(i).value='');$('prev').hidden=true;$('prevPm').hidden=true;$('ttd').value='';$('ttdPm').value='';
isi();return say(`Permintaan terkirim. No. BA ${id}. Menunggu persetujuan Manager dan GM.`,'ok')}
isi()});
isi();
