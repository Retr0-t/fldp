// HALAMAN USER (Waspang): hanya membuat permintaan. Tanpa login.
let items=[],cart=[],ttd='',ttdPm='';
const FIELDS=['pekerjaan','unit','asal','alamat','perlu','nama','nikUser','pmNama','pmNik'];
function isi(){
$('item').innerHTML=items.filter(m=>m.aktif).map(m=>`<option value="${m.id}">${esc(m.nama)} (${esc(m.satuan)}), stok eksternal ${m.stok_eksternal}</option>`).join('');
$('cart').innerHTML=cart.map((c,k)=>`<div>${esc(c.nama)}${c.satuan?' ('+esc(c.satuan)+')':''}: <b>${c.q}</b> <button data-a="del" data-v="${k}">Hapus</button>${c.p?`<div class="note">${c.m?'Tidak ada di stok eksternal.':'Stok eksternal kurang.'} ${c.p} dipinjam dari Telkom Akses dan wajib diganti fisik.</div>`:''}</div>`).join('')}
const muat=async()=>{await aksi(async()=>{items=await daftarItem(false)});isi()};
document.addEventListener('change',ev=>{const f=ev.target.files&&ev.target.files[0],id=ev.target.id;if(!['ttd','ttdPm'].includes(id)||!f)return;
shrink(f,u=>{const pv=$(id=='ttd'?'prev':'prevPm');if(id=='ttd')ttd=u;else ttdPm=u;pv.src=u;pv.hidden=false})});
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b)return;$('msg').innerHTML='';const a=b.dataset.a;
if(a=='home')location.href='index.html';
if(a=='add'){const m=items.find(x=>x.id==$('item').value),q=Math.floor(+$('qty').value);
if(!m||!(q>0))return say('Pilih material dan isi jumlah lebih dari 0.');
const e=Math.min(q,m.stok_eksternal);cart=cart.filter(c=>c.item_id!=m.id).concat({item_id:m.id,nama:m.nama,satuan:m.satuan,q,p:q-e});$('qty').value=''}
if(a=='manual'){const n=$('manNama').value.trim(),q=Math.floor(+$('manQty').value);
if(!n||!(q>0))return say('Isi nama material dan jumlah lebih dari 0.');
if(items.some(x=>x.nama.toLowerCase()==n.toLowerCase()))return say('Material ini ada di daftar. Pilih dari daftar.');
cart=cart.concat({m:true,nama:n,kode:$('manKode').value.trim(),satuan:$('manSat').value.trim(),q,p:q});['manNama','manQty','manKode','manSat'].forEach(i=>$(i).value='')}
if(a=='del')cart.splice(+b.dataset.v,1);
if(a=='send')return kirim(b);
isi()});
function kirim(btn){const v=i=>$(i).value.trim();
if(!cart.length||FIELDS.some(i=>!v(i)))return say('Lengkapi semua isian dan minimal satu material.');
const p={pekerjaan:v('pekerjaan'),mitra:v('unit'),asal:v('asal'),alamat:v('alamat'),lokasi:v('perlu'),waspang_nama:v('nama'),waspang_nik:v('nikUser'),ttd_waspang:ttd||null,
pm_nama:v('pmNama'),pm_nik:v('pmNik'),ttd_pm:ttdPm||null,lines:cart.map(c=>({item_id:c.m?null:c.item_id,nama:c.nama,kode:c.kode||null,satuan:c.satuan||null,qty:c.q}))};
btn.disabled=true;
aksi(async()=>{try{const id=await rpc('ajukan_permintaan',{p});
cart=[];ttd=ttdPm='';['pekerjaan','unit','perlu','nama','nikUser','pmNama','pmNik','ttd','ttdPm'].forEach(i=>$(i).value='');$('prev').hidden=true;$('prevPm').hidden=true;
await muat();say(`Permintaan terkirim. No. BA ${id}. Menunggu persetujuan Manager dan GM.`,'ok')}finally{btn.disabled=false}})}
muat();
