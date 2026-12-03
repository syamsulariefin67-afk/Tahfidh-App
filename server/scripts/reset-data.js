/** Bersihkan data transaksi untuk keperluan uji; data induk tetap. */
import { db, run } from '../db/index.js';

const tabel = [
  'setoran_harian', 'roling', 'target_santri', 'penilaian_mid', 'penutupan_kelompok',
  'koreksi_posisi', 'hasil_periode', 'raport_terbit', 'uhq_hasil', 'uhq_setoran',
  'uhq_absen_sesi', 'uhq_evaluasi', 'uhq_peserta', 'uhq_kelompok', 'uhq',
  'kalender_efektif', 'log_perubahan', 'sessi', 'sesi',
];
db.exec('BEGIN');
try {
  for (const t of tabel) run(`DELETE FROM ${t}`);
  run("UPDATE periode SET status='terbuka', aturan_beku=NULL, updated_at=datetime('now')");
  db.exec('COMMIT');
  console.log('Data transaksi dibersihkan.');
} catch (e) {
  db.exec('ROLLBACK');
  throw e;
}
