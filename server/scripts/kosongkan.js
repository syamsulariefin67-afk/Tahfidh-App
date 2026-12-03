/**
 * Kosongkan seluruh data aplikasi.
 * Yang dipertahankan hanya fondasi sistem: `peran`, `pengaturan` awal, dan satu akun admin.
 */
import { db, run } from '../db/index.js';
import { pasangPeran, pasangPengaturanAwal, pasangAdminAwal, pasangWilayahAwal } from '../db/fondasi.js';

const URUTAN_HAPUS = [
  'sessi', 'sesi', 'log_perubahan',
  'uhq_hasil', 'uhq_setoran', 'uhq_absen_sesi', 'uhq_evaluasi', 'uhq_peserta', 'uhq_kelompok', 'uhq',
  'hasil_periode', 'raport_terbit',
  'koreksi_posisi', 'penutupan_kelompok', 'penilaian_mid', 'target_santri', 'roling', 'setoran_harian',
  'kalender_efektif', 'periode', 'santri', 'kelompok',
  'akun', 'orang_peran', 'orang', 'pengaturan',
  'alihan_kelompok', 'penempatan', 'tahun_ajaran', 'wilayah',
];

db.exec('BEGIN');
try {
  for (const tabel of URUTAN_HAPUS) run(`DELETE FROM ${tabel}`);
  pasangPeran();
  pasangPengaturanAwal();
  pasangWilayahAwal();
  pasangAdminAwal();
  db.exec('COMMIT');
  console.log('Semua data dikosongkan.');
  console.log('Fondasi tersisa: 8 peran, 5 kunci pengaturan, 1 akun admin (username: admin, sandi awal: password123).');
} catch (e) {
  db.exec('ROLLBACK');
  throw e;
}
