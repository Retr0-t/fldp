
// AUTENTIKASI DAN PEMBACAAN PROFIL

const HALAMAN = {
  petugas: 'gudang.html',
  manager: 'approval.html',
  gm: 'approval.html'
};

async function profil() {
  const { data: { session }, error: sessionError } =
    await sb.auth.getSession();

  if (sessionError) throw sessionError;
  if (!session) return null;

  const { data, error } = await sb
    .from('profiles')
    .select('user_id, role, nama, nik')
    .eq('user_id', session.user.id)
    .maybeSingle();

  if (error) {
    throw new Error('Gagal membaca profiles: ' + error.message);
  }

  return data;
}

async function jaga(...boleh) {
  const p = await profil();

  if (!p || !boleh.includes(p.role)) {
    location.replace('index.html');
    return null;
  }

  return p;
}

document.addEventListener('click', async ev => {
  if (ev.target.closest('[data-a=keluar]')) {
    await sb.auth.signOut();
    location.href = 'index.html';
  }
});
