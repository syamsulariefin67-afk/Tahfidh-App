const BASE = 'http://localhost:3001/api';
let cookie = '';
async function r(p, m = 'GET', b) {
  const x = await fetch(BASE + p, {
    method: m, headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: b ? JSON.stringify(b) : undefined,
  });
  const sc = x.headers.get('set-cookie');
  if (sc) cookie = sc.split(';')[0];
  const j = await x.json();
  if (!x.ok || j.ok === false) throw new Error(`${m} ${p}: ${j.pesan}`);
  return j.data;
}
function ok(s, d) { console.log('✓', s, d === undefined ? '' : JSON.stringify(d).slice(0, 140)); }

(async () => {
  try {
    const login = await r('/auth/login', 'POST', { username: 'admin', password: 'password123' });
    ok('login', login.user.peran);
    await r('/auth/ganti-sandi', 'POST', { sandi_lama: 'password123', sandi_baru: 'admin2026uji' });
    ok('ganti sandi admin', 'berhasil');

    const a = await r('/orang', 'POST', { nama: 'Ust. Ahmad Fauzan, S.Pd.I', peran: ['muhaffidh'], email: 'ahmad@contoh.com', telepon: '081234567890', status: 'Aktif' });
    ok('tambah muhaffidh', a.kredensial);
    const m = await r('/orang', 'POST', { nama: 'Ust. Nailurrahman', peran: ['mursyid'] });
    ok('tambah mursyid', m.kredensial);

    const csv = 'ID;Nama;Peran;Status;Email;Telepon\n;Ust. Mahfudz;Muhaffidh;Aktif;;\n;Ust. Zainal Abidin;Mursyid;Aktif;;\n;Ust. Saifuddin;Mudir Ketahfidhan;Aktif;;';
    const imp = await r('/orang/import', 'POST', { csv, simpan: true });
    ok('impor peran nama + koma', { valid: imp.valid, galat: imp.galat, baru: imp.baru });
    if (imp.galat) console.log(imp.baris.filter((b) => b.errors.length));

    const ekspor = await r('/orang/ekspor/akun');
    ok('ekspor akun', { jumlah: ekspor.jumlah, awal: ekspor.csv.slice(0, 60) });

    const reset = await r(`/auth/reset-sandi/${a.kredensial.id}`, 'POST', { alasan: 'uji' });
    ok('reset sandi', reset.username);

    const ta = await r('/master/tahun', 'POST', { nama: '2026/2027', mulai: '2026-07-01' });
    await r(`/master/tahun/${ta.id}/aktifkan`, 'POST', {});
    ok('tahun aktif', ta.nama);

    const kel = await r('/master/kelompok', 'POST', { kode: 'K1', nama: 'Kelompok 1', jenis: "Tasmi'", tingkat: '3', program: 'Biasa', wilayah: 'Majlis', muhaffidh_id: a.kredensial.id, mursyid_id: m.kredensial.id });
    ok('tambah kelompok', { nomor: kel.nomor, jenis: kel.jenis });

    const sImp = await r('/santri/import', 'POST', { csv: 'NIS;Nama;Kelas;Program;Kategori;Asal\n32024005481;A. Fulan;3A;Biasa;Reguler;Sumenep\n32024005482;A. Fulanah;4 MA B;Takhassus;;', simpan: true, mode: 'baru', tahun_id: ta.id });
    ok('impor santri baru', { valid: sImp.valid, galat: sImp.galat });
    if (sImp.galat) console.log(sImp.baris.filter((b) => b.errors.length));

    const naik = await r('/santri/import', 'POST', { csv: 'NIS;Kelas;Status\n32024005481;4A;Aktif\n999;DUMMY;Aktif', simpan: true, mode: 'naik', tahun_id: ta.id });
    ok('impor kenaikan', { valid: naik.valid, galat: naik.galat });

    const pindah = await r('/santri/pindah', 'POST', { nis: '32024005481', kelompok_id: kel.id });
    ok('pindah santri', pindah);

    const kelImp = await r('/master/kelompok/import', 'POST', { csv: 'Jenis;Kelas;Program;Muhaffidh;Mursyid;Wilayah\nTasmi\';4;Biasa;Ust. Mahfudz;Ust. Zainal Abidin;Koridor', simpan: true });
    ok('impor kelompok', { valid: kelImp.valid, galat: kelImp.galat });
    if (kelImp.galat) console.log(kelImp.baris.filter((b) => b.errors.length));

    for (let i = 1; i <= 4; i++) await r('/periode', 'POST', { id: `MID-${ta.id}-${i}`, jenis: 'mid', nama: `Mid ${i}`, tahun_ajaran: ta.nama, tahun_id: ta.id, urutan: i, tanggal_mulai: '', tanggal_selesai: '' });
    await r('/periode/MID-' + ta.id + '-1', 'PUT', { nama: 'Mid 1', tanggal_mulai: '2026-10-01', tanggal_selesai: '2026-10-31' });
    const buka = await r(`/periode/MID-${ta.id}-1/buka`, 'POST', {});
    ok('buka Mid + sesi', buka);
    const kal = await r('/periode/kalender/list?dari=2026-10-01&sampai=2026-10-07');
    ok('kalender', kal.length);

    await r('/master/kosongkan', 'POST', {});
    ok('kosongkan dari aplikasi', 'berhasil');
  } catch (e) {
    console.error('\nGAGAL:', e.message);
    process.exit(1);
  }
})();
