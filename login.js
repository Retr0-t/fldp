document.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b)return;
if(b.dataset.a=='user')location.href='user.html';
if(b.dataset.a=='login')aksi(async()=>{
const{error}=await sb.auth.signInWithPassword({email:$('email').value.trim(),password:$('pass').value});
if(error)throw new Error('Email atau kata sandi salah.');
const p=await profil();
if(!p){await sb.auth.signOut();throw new Error('Akun ini belum terdaftar sebagai petugas, manager, atau GM.')}
location.href=HALAMAN[p.role]})});
