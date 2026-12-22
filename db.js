// User (Waspang), tanpa login
const { data: noBA, error } = await sb.rpc('ajukan_permintaan', { p: payload });

// Manager, GM, Petugas: login email dan password
await sb.auth.signInWithPassword({ email, password });
const { data } = await sb.from('requests').select('*, request_lines(*)').order('dibuat', { ascending: false });
await sb.rpc('setujui', { p_id: 'BA-2026-0001' });
