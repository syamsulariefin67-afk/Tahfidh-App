/**
 * Salin seluruh data dari database SQLite lama (data/ketahfidhan.db)
 * ke database MySQL/MariaDB (XAMPP) tanpa menghapus struktur.
 *
 * Jalankan: node server/scripts/migrasi-sqlite-ke-mysql.js
 * Aman diulang: baris yang sudah ada akan dilewati (INSERT IGNORE).
 */
import { DatabaseSync } from 'node:sqlite';
import { createPool } from 'mysql2/promise';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sqlitePath = process.env.SQLITE_PATH || join(__dirname, '..', '..', 'data', 'ketahfidhan.db');

if (!existsSync(sqlitePath)) {
  console.error('Database SQLite tidak ditemukan:', sqlitePath);
  process.exit(1);
}

const sqlite = new DatabaseSync(sqlitePath);
const pool = createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'app_ketahfidhan',
  charset: 'utf8mb4',
  multipleStatements: true,
});

const urutan = [
  'peran', 'orang', 'orang_peran', 'akun', 'sessi',
  'tahun_ajaran', 'wilayah', 'kelompok', 'santri', 'penempatan',
  'alihan_kelompok', 'pengaturan', 'periode', 'kalender_efektif', 'sesi',
  'setoran_harian', 'roling', 'target_santri', 'penilaian_mid',
  'penutupan_kelompok', 'koreksi_posisi', 'hasil_periode', 'raport_terbit',
  'uhq', 'uhq_kelompok', 'uhq_peserta', 'uhq_setoran', 'uhq_absen_sesi',
  'uhq_evaluasi', 'uhq_hasil', 'log_perubahan',
];

function bersihkan(v) {
  if (v === undefined) return null;
  if (typeof v === 'bigint') return Number(v);
  return v;
}

const conn = await pool.getConnection();
try {
  await conn.query('SET FOREIGN_KEY_CHECKS=0');
  const [mysqlTables] = await conn.query('SHOW TABLES');
  const adaDiMysql = new Set(mysqlTables.map((r) => Object.values(r)[0]));
  const [sqliteTables] = [sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()];
  const adaDiSqlite = new Set(sqliteTables.map((t) => t.name));

  for (const tabel of urutan) {
    if (!adaDiMysql.has(tabel)) { console.log(`- ${tabel}: tabel MySQL tidak ada, dilewati`); continue; }
    if (!adaDiSqlite.has(tabel)) { console.log(`- ${tabel}: tidak ada di SQLite, dilewati`); continue; }

    const [kolomMysql] = await conn.query(`SHOW COLUMNS FROM \`${tabel}\``);
    const namaKolomMysql = new Set(kolomMysql.map((k) => k.Field));
    const infoSqlite = sqlite.prepare(`PRAGMA table_info("${tabel}")`).all();
    const kolom = infoSqlite.map((k) => k.name).filter((k) => namaKolomMysql.has(k));
    if (!kolom.length) { console.log(`- ${tabel}: tidak ada kolom yang cocok, dilewati`); continue; }

    const baris = sqlite.prepare(`SELECT * FROM "${tabel}"`).all();
    if (!baris.length) { console.log(`- ${tabel}: 0 baris`); continue; }

    const sql = `INSERT IGNORE INTO \`${tabel}\` (${kolom.map((k) => `\`${k}\``).join(',')}) VALUES (${kolom.map(() => '?').join(',')})`;
    let masuk = 0;
    for (const r of baris) {
      const nilai = kolom.map((k) => bersihkan(r[k]));
      const [res] = await conn.query(sql, nilai);
      masuk += res.affectedRows;
    }
    console.log(`- ${tabel}: ${masuk}/${baris.length} baris disalin`);
  }
  await conn.query('SET FOREIGN_KEY_CHECKS=1');
  console.log('\nSelesai. Data SQLite sudah disalin ke MySQL.');
} finally {
  conn.release();
  await pool.end();
}
