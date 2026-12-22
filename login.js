document.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b)return;
if(b.dataset.a=='user')location.href='user.html';
if(b.dataset.a=='login')aksi(async()=>{
const role=$('role').value,email=AKUN_EMAIL[role];
if(!email||email.startsWith('ISI-'))throw new Error('Email akun belum diisi di config.js.');
const{error}=await sb.auth.signInWithPassword({email,password:$('pin').value});
if(error)throw new Error('PIN salah.');
const p=await profil();
if(!p||p.role!=role){await sb.auth.signOut();throw new Error(p?'PIN salah.':'Akun ini belum terdaftar di tabel profiles.')}
location.href=HALAMAN[p.role]})});
