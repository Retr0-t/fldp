// AKSES: login lewat Supabase Auth. Peran (petugas / manager / gm) dibaca dari tabel profiles di server.
const HALAMAN={petugas:'gudang.html',manager:'approval.html',gm:'approval.html'};
async function profil(){const{data:{session}}=await sb.auth.getSession();if(!session)return null;
const{data,error}=await sb.from('profiles').select('role,nama,nik').eq('user_id',session.user.id).maybeSingle();
if(error)throw new Error('Gagal membaca profiles: '+error.message);return data||null}
async function jaga(...boleh){let p=null;try{p=await profil()}catch(e){}if(!p||!boleh.includes(p.role)){location.replace('index.html');return null}return p}
document.addEventListener('click',async ev=>{
if(ev.target.closest('[data-a=keluar]')){await sb.auth.signOut();location.href='index.html'}
if(ev.target.closest('[data-a=dash]'))location.href='dashboard.html'});
