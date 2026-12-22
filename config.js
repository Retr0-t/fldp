// KONFIGURASI SUPABASE. Isi sekali, lalu deploy ke Vercel.
const SUPABASE_URL='https://fralhxqjajmxkufzhjxw.supabase.co';
// Tempel PUBLISHABLE key (awalan sb_publishable_) dari Supabase > Project Settings > API Keys.
// JANGAN pernah mengisi secret key / service_role di sini.
const SUPABASE_KEY='sb_publishable_jeHNwMFUtX5Ndlprx94Zqw_8w8oaTQj';

// Email akun tiap peran (akun dibuat di Supabase > Authentication > Users).
// Kata sandi akun = PIN yang diketik saat masuk (minimal 6 karakter). Pakai email kerja masing-masing.
const AKUN_EMAIL={petugas:'hrandika17@gmail.com',manager:'agungsetyo@gmail.com',gm:'gmta@gmail.com'};
