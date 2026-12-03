const B = 'http://localhost:3001/api';
let c = '';
async function r(p, m = 'GET', b) {
  const x = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json', ...(c ? { Cookie: c } : {}) }, body: b ? JSON.stringify(b) : undefined });
  const sc = x.headers.get('set-cookie'); if (sc) c = sc.split(';')[0];
  const j = await x.json();
  if (!x.ok || j.ok === false) throw new Error(`${m} ${p}: ${j.pesan}`);
  return j.data;
}
function ok(s, d) { console.log('✓', s, d === undefined ? '' : JSON.stringify(d).slice(0, 150)); }
(async () => {
  await r('/auth/login', 'POST', { username: 'admin', password: 'password123' });
  await r('/auth/ganti-sandi', 'POST', { sandi_lama: 'password123', sandi_baru: 'admin2026uji' });
  const muh = await r('/orang', 'POST', { nama: 'Ust. Fulan bin fulan', peran: ['muhaffidh'] });
  const mur = await r('/orang', 'POST', { nama: 'Ust. Fulan bin fulan', peran: ['mursyid'] });
  const ta = await r('/master/tahun', 'POST', { nama: '2026/2027', mulai: '2026-10-01' });
  await r(`/master/tahun/${ta.id}/aktifkan`, 'POST', {});
  const kel = await r('/master/kelompok', 'POST', { kode: 'K1', nama: 'Kelompok 1', jenis: "Tasmi'", tingkat: '3', program: 'Biasa', wilayah: 'Majlis', muhaffidh_id: muh.kredensial.id, mursyid_id: mur.kredensial.id });
  await r('/santri', 'POST', { nis: '32024005481', nama: 'Fulan bin fulan', kelas: '3A', program: 'Biasa', kategori: 'Reguler', status: 'Aktif', kelompok_id: kel.id, tahun_id: ta.id });

  await r('/periode', 'POST', { id: 'MID-1', jenis: 'mid', nama: 'Mid 1', tahun_ajaran: ta.nama, tahun_id: ta.id, urutan: 1, tanggal_mulai: '', tanggal_selesai: '' });
  await r('/periode/MID-1', 'PUT', { nama: 'Mid 1', tanggal_mulai: '2026-10-01', tanggal_selesai: '2026-10-10' });
  const buka = await r('/periode/MID-1/buka', 'POST', {});
  ok('buka mid', buka);
  const kal = await r('/periode/kalender/list?dari=2026-10-01&sampai=2026-10-10');
  const ringkas = kal.map((k) => `${k.tanggal}:${k.efektif ? k.sesi + 's' : 'off'}(${new Date(k.tanggal + 'T00:00:00Z').getUTCDay()})`).join(' ');
  ok('kalender', ringkas);

  await r('/operasional/setoran/satu', 'POST', { tanggal: '2026-10-03', nis: '32024005481', kelompok_id: kel.id, sesi: 'pagi', hadir: 'H', ziyadah: 5, murajaah: '1.01 - 1.05' });
  const baris = await r('/operasional/setoran?tanggal=2026-10-03&kelompok=' + kel.id);
  ok('setoran pagi', { hadir_pagi: baris.santri[0].hadir_pagi, hadir_sore: baris.santri[0].hadir_sore, ziyadah: baris.santri[0].ziyadah, murajaah: baris.santri[0].murajaah });
  try { await r('/operasional/setoran/satu', 'POST', { tanggal: '2026-10-05', nis: '32024005481', kelompok_id: kel.id, sesi: 'sore', hadir: 'H', ziyadah: 0, murajaah: 'bebas' }); }
  catch (e) { ok('validasi murajaah', e.message); }

  await r('/operasional/roling', 'POST', { nis: '32024005481', tanggal: '2026-10-03', posisi_dari: 1, posisi_sampai: 6, bentuk: 'Maju', hasil: 'Lancar', kelancaran: 'A', fashohah: 'B', tajwid: 'A' });
  ok('roling', (await r('/operasional/roling?dari=2026-10-03&sampai=2026-10-03')).length);

  await r('/operasional/penilaian', 'PUT', { nis: '32024005481', periode_id: 'MID-1', responsivitas: { Sikap: true }, afektif: { Adab: true } });
  ok('rubrik', (await r('/operasional/penilaian?periode_id=MID-1'))[0]?.lengkap);
})().catch(e => { console.error('GAGAL:', e.message); process.exit(1); });
