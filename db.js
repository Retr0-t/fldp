// DATABASE: satu-satunya file yang menyentuh penyimpanan data.
// Sekarang memakai localStorage (data hanya ada di browser ini).
// Saat pindah ke Supabase, ganti isi file ini saja (awal, load, save).
const KEY='gudang-ext-v1';
const awal=()=>({seq:0,items:[{n:'Kabel Drop Core (m)',e:500,t:2000},{n:'ONT (unit)',e:5,t:40},{n:'Tiang 7 m (batang)',e:0,t:25}],req:[],pg:{nama:'',nik:''},log:[]});
const load=()=>{try{return Object.assign(awal(),JSON.parse(localStorage.getItem(KEY)))}catch(x){return awal()}};
let db=load();
const sync=()=>{db=load()};   // panggil sebelum mengubah data, supaya tidak menimpa perubahan tab lain
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(x){}};
