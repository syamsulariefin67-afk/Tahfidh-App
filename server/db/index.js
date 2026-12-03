import { DatabaseSync } from 'node:sqlite';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SESI_DEFAULT } from '../lib/sesi-default.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || join(__dirname, '..', '..', 'data', 'ketahfidhan.db');

// Pastikan folder data ada
const dataDir = dirname(DB_PATH);
if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

export function migrasi() {
  // Migrasi aditif: aman dijalankan berulang, tidak menghapus data.
  const kolom = (tabel) => db.prepare(`PRAGMA table_info(${tabel})`).all().map((c) => c.name);
  const tambahKolom = (tabel, nama, definisi) => {
    if (!kolom(tabel).includes(nama)) db.exec(`ALTER TABLE ${tabel} ADD COLUMN ${nama} ${definisi}`);
  };

  // Sesi malam pada kalender & setoran harian.
  const adaSesiMalam = kolom('kalender_efektif').includes('sesi_malam');
  tambahKolom('kalender_efektif', 'sesi_malam', "INTEGER NOT NULL DEFAULT 0");
  tambahKolom('setoran_harian', 'hadir_malam', "TEXT NOT NULL DEFAULT 'H'");
  tambahKolom('setoran_harian', 'ziyadah_malam', 'INTEGER NOT NULL DEFAULT 0');
  tambahKolom('setoran_harian', 'murajaah_malam', 'TEXT');
  tambahKolom('setoran_harian', 'absen_malam', 'INTEGER NOT NULL DEFAULT 0');

  // Tabel sesi lama membatasi shift hanya pagi/sore; bangun ulang agar malam didukung.
  const skemaSesi = get("SELECT sql FROM sqlite_master WHERE type='table' AND name='sesi'");
  if (skemaSesi?.sql && !skemaSesi.sql.includes("'malam'")) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      CREATE TABLE sesi_baru (
        id          TEXT PRIMARY KEY,
        tahun_id    TEXT REFERENCES tahun_ajaran(id),
        periode_id  TEXT REFERENCES periode(id),
        tanggal     TEXT NOT NULL,
        shift       TEXT NOT NULL CHECK (shift IN ('pagi','sore','malam')),
        kelompok_id TEXT NOT NULL REFERENCES kelompok(id),
        muhaffidh_id TEXT REFERENCES orang(id),
        status      TEXT NOT NULL DEFAULT 'Rencana' CHECK (status IN ('Rencana','Tercatat','Ditutup','Ditiadakan')),
        alasan      TEXT,
        created_at  TEXT NOT NULL,
        UNIQUE (periode_id, tanggal, kelompok_id, shift)
      );
      INSERT OR IGNORE INTO sesi_baru (id,tahun_id,periode_id,tanggal,shift,kelompok_id,muhaffidh_id,status,alasan,created_at)
        SELECT id,tahun_id,periode_id,tanggal,shift,kelompok_id,muhaffidh_id,status,alasan,created_at FROM sesi;
      DROP TABLE sesi;
      ALTER TABLE sesi_baru RENAME TO sesi;
      PRAGMA foreign_keys = ON;
    `);
  }

  // Konfigurasi sesi tasmi' bawaan (hanya bila belum pernah disimpan).
  const adaSesi = get("SELECT nilai FROM pengaturan WHERE kunci='sesi_tasmi'");
  if (!adaSesi) setPengaturan('sesi_tasmi', SESI_DEFAULT);

  // Baris kalender otomatis lama: terapkan sesi malam bawaan hari Selasa
  // hanya sekali saat kolom sesi_malam pertama kali ditambahkan.
  if (!adaSesiMalam) db.exec(`UPDATE kalender_efektif
             SET sesi_malam = 1, sesi_sore = 0, sesi = 2
           WHERE sumber = 'otomatis' AND efektif = 1
             AND CAST(strftime('%w', tanggal) AS INTEGER) = 2
             AND sesi_sore = 1`);
}

export function now() {
  return new Date().toISOString();
}

export function all(sql, params = []) {
  return db.prepare(sql).all(...params);
}

export function get(sql, params = []) {
  return db.prepare(sql).get(...params);
}

export function run(sql, params = []) {
  return db.prepare(sql).run(...params);
}

export function transaksi(fn) {
  db.exec('BEGIN');
  try {
    const hasil = fn();
    db.exec('COMMIT');
    return hasil;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export function log({ tabel, ref_id = null, aksi, detail = null, alasan = null, oleh = null }) {
  db.prepare(`INSERT INTO log_perubahan (tabel, ref_id, aksi, detail, alasan, oleh, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    tabel, ref_id, aksi || 'tindakan', detail ? JSON.stringify(detail) : null, alasan, oleh, now()
  );
}

export function getPengaturan(kunci, fallback = null) {
  const baris = db.prepare('SELECT nilai FROM pengaturan WHERE kunci = ?').get(kunci);
  return baris ? JSON.parse(baris.nilai) : fallback;
}

export function setPengaturan(kunci, nilai) {
  db.prepare(`INSERT INTO pengaturan (kunci, nilai, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(kunci) DO UPDATE SET nilai = excluded.nilai, updated_at = excluded.updated_at`).run(
    kunci, JSON.stringify(nilai), now()
  );
}

export { db };
export { DB_PATH };
export const DB_NAME = DB_PATH;