document.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b)return;
if(b.dataset.a=='user')location.href='user.html';
if(b.dataset.a=='login')aksi(async()=>{
const role=$('role').value,a=AKUN[role],pin=$('pin').value;
if(!a||a.email.startsWith('ISI-')||a.pin.startsWith('ISI-'))throw new Error('Email dan PIN belum diisi di config.js.');
if(pin!==a.pin)throw new Error('PIN salah.');
const{error}=await sb.auth.signInWithPassword({email:a.email,password:pin});
if(error)throw new Error('Login gagal: '+error.message+'. Pastikan akun di Supabase memakai email dan kata sandi (PIN) yang sama dengan config.js.');
const p=await profil();
if(!p||p.role!=role){await sb.auth.signOut();throw new Error(p?'PIN salah.':'Akun ini belum terdaftar di tabel profiles.')}
location.href=HALAMAN[p.role]})});
