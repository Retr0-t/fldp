// DATABASE: satu-satunya file yang menyentuh penyimpanan data.
// Sekarang memakai localStorage (data hanya ada di browser ini).
// Saat pindah ke Supabase, ganti isi file ini saja (db, load, save).
const KEY='gudang-ext-v1';
let db={seq:0,items:[{n:'Kabel Drop Core (m)',e:500,t:2000},{n:'ONT (unit)',e:5,t:40},{n:'Tiang 7 m (batang)',e:0,t:25}],req:[]};
try{db=JSON.parse(localStorage.getItem(KEY))||db}catch(x){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(x){}};
