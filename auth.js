// AKSES: login per peran. PENGAMAN RINGAN SAJA: PIN ada di file ini dan bisa dibaca siapa pun
// yang membuka file. Untuk akses sungguhan, pakai login server (mis. Supabase Auth).
const AKUN={'Petugas Gudang':{pin:'1111'},Manager:{pin:'2222'},GM:{pin:'3333'}}; // GANTI PIN INI
const HALAMAN={User:'user.html','Petugas Gudang':'gudang.html',Manager:'approval.html',GM:'approval.html'};
const sesi=()=>sessionStorage.getItem('gudang-sesi');
function masuk(role,pin){if(!HALAMAN[role]||(AKUN[role]&&AKUN[role].pin!==pin))return false;sessionStorage.setItem('gudang-sesi',role);return true}
function jaga(...boleh){if(!boleh.includes(sesi()))location.replace('index.html')}
document.addEventListener('click',ev=>{if(ev.target.closest('[data-a=keluar]')){sessionStorage.removeItem('gudang-sesi');location.href='index.html'}});
