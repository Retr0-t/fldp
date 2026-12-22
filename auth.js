// AKSES: login lewat Supabase Auth. Peran (petugas / manager / gm) dibaca dari tabel profiles di server.
const HALAMAN={petugas:'gudang.html',manager:'approval.html',gm:'approval.html'};
async function profil(){const{data:{session}}=await sb.auth.getSession();if(!session)return null;
const{data}=await sb.from('profiles').select('role,nama,nik').eq('user_id',session.user.id).single();return data||null}
async function jaga(...boleh){const p=await profil();if(!p||!boleh.includes(p.role)){location.replace('index.html');return null}return p}
document.addEventListener('click',async ev=>{if(ev.target.closest('[data-a=keluar]')){await sb.auth.signOut();location.href='index.html'}});
