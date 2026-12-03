const B = 'http://localhost:3001/api';
let c = '';
async function r(p, m = 'GET', b) {
  const x = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json', ...(c ? { Cookie: c } : {}) }, body: b ? JSON.stringify(b) : undefined });
  const sc = x.headers.get('set-cookie'); if (sc) c = sc.split(';')[0];
  const j = await x.json();
  if (!x.ok || j.ok === false) throw new Error(`${m} ${p}: ${j.pesan}`);
  return j.data;
}
(async () => {
  await r('/auth/login', 'POST', { username: 'admin', password: 'password123' });
  await r('/auth/ganti-sandi', 'POST', { sandi_lama: 'password123', sandi_baru: 'admin2026uji' });
  const muh = await r('/orang', 'POST', { nama: 'Ust. Fulan bin fulan', peran: ['muhaffidh'] });
  const mur = await r('/orang', 'POST', { nama: 'Ust. Fulan bin fulan', peran: ['mursyid'] });
  const ta = await r('/master/tahun', 'POST', { nama: '2026/2027', mulai: '2026-07-01' });
  await r(`/master/tahun/${ta.id}/aktifkan`, 'POST', {});
  const kel = await r('/master/kelompok', 'POST', { kode: 'K1', nama: 'Kelompok 1', jenis: "Tasmi'", tingkat: '3', program: 'Biasa', wilayah: 'Majlis', muhaffidh_id: muh.kredensial.id, mursyid_id: mur.kredensial.id });
  await r('/santri', 'POST', { nis: '32024005481', nama: 'Fulan bin fulan', kelas: '3A', program: 'Biasa', kategori: 'Reguler', status: 'Aktif' });
  const hasil = await r('/master/penempatan/import', 'POST', { csv: 'NIS;Muhaffidh;Mursyid\n32024005481;Ust. Fulan bin fulan;Ust. Fulan bin fulan', simpan: true });
  console.log('impor penempatan:', { valid: hasil.valid, galat: hasil.galat, disimpan: hasil.disimpan });
  console.log('santri:', await r('/santri?nis=32024005481').then(s => s[0]?.kelompok_id));
})().catch(e => { console.error('GAGAL:', e.message); process.exit(1); });
