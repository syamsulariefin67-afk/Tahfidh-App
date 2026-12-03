// Uji alur hulu-ke-hilir: login → setoran → roling → target → rubrik → hitung → UHQ → raport.
const BASE = 'http://localhost:3001';
let cookie = '';

async function req(path, method = 'GET', body) {
  const r = await fetch(BASE + '/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const sc = r.headers.get('set-cookie');
  if (sc) cookie = sc.split(';')[0];
  const j = await r.json();
  if (!r.ok || j.ok === false) throw new Error(`${method} ${path}: ${j.pesan}`);
  return j.data;
}

const langkah = [];
function catat(nama, data) { langkah.push({ nama, ringkas: JSON.stringify(data)?.slice(0, 160) }); console.log('✓', nama); }

try {
  const login = await req('/auth/login', 'POST', { username: 'admin', password: 'admin123' });
  catat('login', login.user.peran);

  await req('/periode/kalender/bangkitkan', 'POST', { dari: '2026-10-01', sampai: '2026-10-31', hari_uhq: ['2026-10-20'] });
  catat('kalender', 'dibangkitkan');

  const santri = await req('/santri');
  const kelompok = await req('/master/kelompok');
  const entries = santri.map((s) => ({ nis: s.nis, hadir_pagi: 'H', hadir_sore: 'H', ziyadah: 12, murajaah: 'Al-Baqarah' }));
  await req('/operasional/setoran/simpan', 'POST', { tanggal: '2026-10-01', kelompok_id: kelompok[0].id, entries });
  catat('setoran harian', { jumlah: entries.length });

  await req('/operasional/roling', 'POST', {
    nis: santri[0].nis, tanggal: '2026-10-02', posisi_dari: 1, posisi_sampai: 13,
    bentuk: 'Maju', hasil: 'Lancar', kelancaran: 'A', fashohah: 'B', tajwid: 'A',
  });
  catat('roling', santri[0].nis);

  await req('/operasional/target/bangkitkan', 'POST', { periode_id: '2026-M2' });
  catat('target bawaan', 'dibangkitkan');

  const rubrik = await req('/master/pengaturan/rubrik');
  for (const s of santri) {
    const c = Object.fromEntries(rubrik.responsivitas.map((b) => [b, true]));
    const a = Object.fromEntries(rubrik.afektif.map((b) => [b, true]));
    await req('/operasional/penilaian', 'PUT', { nis: s.nis, periode_id: '2026-M2', responsivitas: c, afektif: a });
  }
  catat('rubrik Mid', santri.length);

  await req('/operasional/penutupan/tutup', 'POST', { kelompok_id: kelompok[0].id, periode_id: '2026-M2' });
  await req('/periode/2026-M2/kunci', 'POST', {});
  await req('/periode/2026-M2/setujui', 'POST', {});
  catat('penutupan + kunci + setujui', '2026-M2');

  const hitung = await req('/hasil/hitung', 'POST', { periode_id: '2026-M2' });
  catat('hitung hasil', hitung);
  const hasil = await req('/hasil?ref=2026-M2');
  console.log('   Nilai Proses:', hasil.map((h) => `${h.nis}=${h.nilai_proses}/${h.predikat}`).join(', '));

  await req('/uhq', 'POST', { id: 'UHQ-M2', periode_id: '2026-M2', nama: 'UHQ Mid 2', tanggal_mulai: '2026-10-20', tanggal_selesai: '2026-10-21' });
  await req('/uhq/UHQ-M2/kelompok', 'POST', { id: 'UK-1', kode: 'U1', penguji_id: 'PGBD-0006', target_awal: '30.1', target_akhir: '30.20' });
  for (const s of santri) await req('/uhq/kelompok/UK-1/peserta', 'POST', { nis: s.nis });
  for (const s of santri) {
    const peserta = (await req('/uhq/UHQ-M2')).kelompok[0].peserta.find((p) => p.nis === s.nis);
    await req(`/uhq/peserta/${peserta.id}/setoran`, 'POST', { sesi: 'P', jenis: 'Ujian', a: 'A', b: 'A', c: 'B', halaman_dari: 1, halaman_sampai: 20 });
  }
  await req('/uhq/UHQ-M2/hitung', 'POST', {});
  await req('/uhq/UHQ-M2/finalkan', 'POST', {});
  catat('UHQ hitung + final', 'UHQ-M2');

  const hasil2 = await req('/hasil/hitung', 'POST', { periode_id: '2026-M2' });
  catat('hitung ulang dengan UHQ', hasil2);
  const hasilAkhir = await req('/hasil?ref=2026-M2');
  console.log('   Gabungan:', hasilAkhir.map((h) => `${h.nis}=${h.nilai_gabungan}`).join(', '));

  for (const h of await req('/hasil?ref=2026-M2')) await req(`/hasil/${h.id}/setujui`, 'POST', {});
  catat('setujui narasi', hasilAkhir.length);

  await req('/hasil/raport/terbitkan', 'POST', { jenis: 'mid', ref: '2026-M2' });
  await req('/hasil/raport/sahkan', 'POST', { jenis: 'mid', ref: '2026-M2' });
  catat('terbit + sahkan', '2026-M2');

  console.log('\nSELESAI —', langkah.length, 'langkah berhasil.');
} catch (e) {
  console.error('\nGAGAL:', e.message);
  process.exit(1);
}
