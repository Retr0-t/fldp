// KONFIGURASI SUPABASE. Isi sekali, lalu deploy ke Vercel.
const SUPABASE_URL='https://fralhxqjajmxkufzhjxw.supabase.co';
// Tempel PUBLISHABLE key (awalan sb_publishable_) dari Supabase > Project Settings > API Keys.
// JANGAN pernah mengisi secret key / service_role di sini.
const SUPABASE_KEY='sb_publishable_jeHNwMFUtX5Ndlprx94Zqw_8w8oaTQj';

// AKUN PER PERAN. PIN ditulis di sini (siapa pun yang membuka alamat web ini bisa membacanya).
// Aturan: email dan PIN di sini harus SAMA dengan akun di Supabase > Authentication > Users
// (email akun = email di sini, kata sandi akun = PIN di sini). PIN minimal 6 karakter.
// Mengganti PIN berarti mengganti di dua tempat: file ini dan kata sandi akun di Supabase.
const AKUN={
  petugas:{email:'hrandika17@gmail.com',pin:'1111'},
  manager:{email:'agungsetyo@gmail.com',pin:'2222'},
  gm:{email:'gmta@gmail.com',pin:'3333'}
};
