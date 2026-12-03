const B = 'http://localhost:3001/api';
let c = '';
async function r(p, m = 'GET', b) {
  const x = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json', ...(c ? { Cookie: c } : {}) }, body: b ? JSON.stringify(b) : undefined });
  const sc = x.headers.get('set-cookie'); if (sc) c = sc.split(';')[0];
  const j = await x.json();
  if (!x.ok || j.ok === false) throw new Error(`${m} ${p}: ${j.pesan}`);
  return j.data;
}
function ok(s, d) { console.log('✓', s, d === undefined ? '' : JSON.stringify(d).slice(0, 160)); }
(async () => {
  await r('/auth/login', 'POST', { username: 'admin', password: 'password123' });
  await r('/auth/ganti-sandi', 'POST', { sandi_lama: 'password123', sandi_baru: 'admin2026uji' });
  ok('login + ganti sandi');

  // Data induk
  const muh = await r('/orang', 'POST', { nama: 'Ust. Fulan bin fulan', peran: ['muhaffidh'] });
  const mur = await r('/orang', 'POST', { nama: 'Ust. Fulan bin fulan', peran: ['mursyid'] });
  const ta = await r('/master/tahun', 'POST', { nama: '2026/2027', mulai: '2026-07-01' });
  await r(`/master/tahun/${ta.id}/aktifkan`, 'POST', {});
  const kel = await r('/master/kelompok', 'POST', { kode: 'K1', nama: "Tasmi' 1", jenis: "Tasmi'", tingkat: '3', program: 'Biasa', wilayah: 'Majlis', muhaffidh_id: muh.kredensial.id, mursyid_id: mur.kredensial.id });
  await r('/santri', 'POST', { nis: '32024005481', nama: 'Fulan bin fulan', kelas: '3A', program: 'Biasa', kategori: 'Reguler', status: 'Aktif', kelompok_id: kel.id, tahun_id: ta.id });
  ok('data induk', { kelompok: kel.nomor });

  // Kalender: Sabtu-Rabu 2 sesi, Kamis 1 sesi, Jumat tidak efektif
  await r('/periode/kalender/bangkitkan', 'POST', { dari: '2026-10-03', sampai: '2026-10-09' });
  const kal = await r('/periode/kalender/list?dari=2026-10-03&sampai=2026-10-09');
  const ringkas = kal.map((h) => `${h.tanggal}:${h.efektif ? h.sesi + 's' : 'off'}`).join(' ');
  ok('kalender', ringkas);
  const sabtu = kal.find((h) => h.tanggal === '2026-10-03');
  const ahad = kal.find((h) => h.tanggal === '2026-10-04');
  const kamis = kal.find((h) => h.tanggal === '2026-10-08');
  const jumat = kal.find((h) => h.tanggal === '2026-10-09');
  if (sabtu.sesi !== 2 || ahad.sesi !== 2 || kamis.sesi !== 1 || jumat.efektif !== 0) throw new Error('Kalender tidak sesuai aturan');

  // Mid
  const mid = 'MID-2026-2027-1';
  await r('/periode', 'POST', { id: mid, jenis: 'mid', nama: 'Mid 1', tahun_ajaran: ta.nama, tahun_id: ta.id, urutan: 1, tanggal_mulai: '2026-10-03', tanggal_selesai: '2026-10-09' });
  ok('Mid dibuat');

  // Target + Rubrik Mid
  await r('/operasional/target/bangkitkan', 'POST', { periode_id: mid });
  const rub = await r('/master/pengaturan/rubrik');
  await r('/operasional/penilaian', 'PUT', { nis: '32024005481', periode_id: mid,
    responsivitas: Object.fromEntries(rub.responsivitas.map((b) => [b, true])),
    afektif: Object.fromEntries(rub.afektif.map((b) => [b, true])) });
  const pen = await r(`/operasional/penilaian?periode_id=${mid}`);
  ok('rubrik Mid', { lengkap: pen[0]?.lengkap });

  // Setoran per sesi + format murajaah
  try {
    await r('/operasional/setoran/satu', 'POST', { tanggal: '2026-10-03', kelompok_id: kel.id, nis: '32024005481', sesi: 'pagi', hadir: 'H', ziyadah: 5, murajaah: 'salah' });
    throw new Error('Format murajaah salah seharusnya ditolak');
  } catch (e) { if (!e.message.includes('Format murajaah')) throw e; ok('murajaah invalid ditolak'); }
  await r('/operasional/setoran/satu', 'POST', { tanggal: '2026-10-03', kelompok_id: kel.id, nis: '32024005481', sesi: 'pagi', hadir: 'H', ziyadah: 5, murajaah: '1.01 - 1.05' });
  await r('/operasional/setoran/satu', 'POST', { tanggal: '2026-10-03', kelompok_id: kel.id, nis: '32024005481', sesi: 'sore', hadir: 'H', ziyadah: 9, murajaah: '' });
  const set = await r('/operasional/setoran/riwayat?nis=32024005481');
  ok('setoran 2 sesi', { pagi: set[0]?.hadir_pagi, sore: set[0]?.hadir_sore, ziyadah: set[0]?.ziyadah, murajaah: set[0]?.murajaah });

  // Roling per santri
  await r('/operasional/roling', 'POST', { nis: '32024005481', tanggal: '2026-10-03', posisi_dari: 1, posisi_sampai: 6, bentuk: 'Maju', hasil: 'Lancar', kelancaran: 'A', fashohah: 'B', tajwid: 'A' });
  const rol = await r('/operasional/roling?nis=32024005481');
  ok('roling', { kualitas: rol[0]?.kualitas, kelancaran: rol[0]?.kelancaran });

  console.log('\nSELESAI — semua fitur baru berfungsi.');
})().catch((e) => { console.error('\nGAGAL:', e.message); process.exit(1); });
