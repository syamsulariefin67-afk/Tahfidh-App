const B = 'http://localhost:3001/api';
let c = '';
async function r(p, m = 'GET', b) {
  const x = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json', ...(c ? { Cookie: c } : {}) }, body: b ? JSON.stringify(b) : undefined });
  const sc = x.headers.get('set-cookie'); if (sc) c = sc.split(';')[0];
  const j = await x.json();
  return { status: x.status, ...j };
}
(async () => {
  console.log('login', (await r('/auth/login', 'POST', { username: 'admin', password: 'password123' })).status);
  await r('/auth/ganti-sandi', 'POST', { sandi_lama: 'password123', sandi_baru: 'admin2026uji' });

  console.log('POST santri tanpa tahun', await r('/santri', 'POST', { nis: '32024005500', nama: 'Fulan bin fulan', kelas: '3A', program: 'Biasa', kategori: 'Reguler', status: 'Aktif', kelompok_id: '', mursyid_id: '' }));

  console.log('POST santri kelompok invalid', await r('/santri', 'POST', { nis: '32024005501', nama: 'Fulan bin fulan', kelas: '3A', program: 'Biasa', kategori: 'Reguler', status: 'Aktif', kelompok_id: 'KLP-TIDAK-ADA', mursyid_id: '' }));

  console.log('impor tanpa tahun', await r('/santri/import', 'POST', { csv: 'NIS;Nama;Kelas\n32024005502;Fulan bin fulan;4A', simpan: true, mode: 'baru', tahun_id: '' }));

  console.log('contoh santri', (await r('/santri/contoh/csv?mode=baru')).csv.split('\r\n')[1]);
  console.log('contoh kelompok', (await r('/master/kelompok/contoh/csv')).csv.split('\r\n')[1]);
})();
