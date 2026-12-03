# Aplikasi Ketahfidhan — versi aplikasi nyata

Pengganti **Google Apps Script + Google Sheets** dengan **server dan basis data sungguhan**.

> **Dokumen konsep untuk aplikasi final:** [`KONSEP-APLIKASI.md`](KONSEP-APLIKASI.md) — disusun dari perilaku prototype ini (menu, alur, aturan, dan tampilan yang sudah diuji).

Dokumen ini merangkum dua masukan:

| Sumber | Dipakai untuk |
| --- | --- |
| `PRD Aplikasi Ketahfidhan.md` | Alur hulu-ke-hilir, peran, aturan penilaian, UHQ, raport, dan seluruh modul operasional. |
| `Konsep-Terkunci-Data-Induk.md` | **Menu Data Induk** (Asatidz, Staf BMTK, Akun Saya, Santri) — mengikuti keputusan yang sudah dikunci, bukan konsep lama di PRD pertama. |
| `asatidz-input.html` | **Konsep Data Induk / Data Master yang dipakai sekarang**: statistik, tab, filter, modal kredensial, ekspor dengan pratinjau, impor 3 langkah, wilayah, penempatan, tiga tampilan kelompok, dan Kalender Pendidikan. |

Alasan perpindahan: pada Apps Script, ±174 ribu baris `setoran_harian` dan jutaan sel Sheet membuat proses lambat. Di sini semua data ada di **SQLite**, diakses lewat REST API, dengan transaksi dan indeks. Tidak ada `google.script.run`, tidak ada `LockService`, tidak ada batas 10 juta sel.

---

## 0. Perbaikan tombol & konsep Data Induk terbaru

Tombol yang sebelumnya "tidak berfungsi" ternyata bermuara pada satu cacat komponen: `Modal` hanya merender prop `anak`, sedangkan JSX mengirim isi sebagai `children`. Akibatnya semua dialog (Tambah/Ubah/Impor/Ekspor/Kredensial) terbuka **kosong**. Sekarang `Modal` merender `children ?? anak`, sehingga semua tombol berfungsi.

Menu Data Induk/Data Master sekarang mengikuti `asatidz-input.html`:

| Menu | Yang tersedia |
| --- | --- |
| Asatidz / Staf BMTK | Statistik, tab per peran, pencarian, filter status & status sandi, Tambah/Ubah, Nonaktifkan/Aktifkan, **Reset sandi** dengan kartu kredensial, **Ekspor akun** dengan pratinjau + salin/unduh, **Impor 3 langkah** (template → pratinjau baris baru/diperbarui/galat → simpan), tanda tangan untuk mudir, dan tombol **Kosongkan** |
| Santri | Statistik, tab Aktif/Arsip, filter program, formulir dengan pembacaan kelas langsung, **mursyid timpaan**, dua jalur impor (**Santri Baru** vs **Impor Kenaikan**) dengan laporan galat CSV, riwayat penempatan & roling, ekspor |
| Kelompok | Tiga tampilan (Kelompok / Santri / Mursyid), wilayah yang bisa ditambah/dihapus, pindah santri, alihkan & akhiri alihan, bubarkan dengan pindah anggota, hapus semua per tahun, impor kelompok & impor penempatan |
| Kalender Pendidikan | Kartu tahun ajaran (Persiapan → Aktif → Ditutup; buka kembali beralasan), empat Mid dengan alur **Rencana → Terbuka → Terkunci → Disetujui**, pembangkitan kalender & sesi, grid kalender bulanan yang bisa diklik dengan alasan wajib |

Pembaca CSV sekarang toleran terhadap pemisah `;`, `,`, dan tab, serta judul kolom berbeda-beda. Nama peran boleh ditulis lengkap (`Mudir Ketahfidhan`) dipisah koma. Muhaffidh/Mursyid pada impor kelompok dan penempatan dicocokkan berdasarkan nama (gelar diabaikan).

### Penyempurnaan berikutnya

- **Semua tabel** memakai komponen `Tabel` yang memiliki kolom pencarian dan pengurutan klik pada judul kolom (▲/▼/↕).
- **Kalender efektif** mengikuti aturan pondok: Sabtu–Rabu dua sesi, Kamis satu sesi, Jumat tidak efektif (Ahad kembali efektif).
- **Setoran Harian** diformat dua sesi: pilih Tanggal, Sesi (Pagi/Sore), dan Kelompok; setiap baris santri memiliki tombol **Simpan** sendiri. Ziyadah hanya diisi pada sesi pagi dengan kehadiran H. Muraja'ah menggunakan format `JJ.HH - JJ.HH` (mis. `1.01 - 1.05`) dan divalidasi.
- **Roling** menampilkan daftar kelompok tasmi', santri per kelompok, dan input per baris: posisi dari/sampai, bentuk, hasil, Kelancaran/Fashohah/Tajwid A/B/C, kualitas dihitung otomatis, lalu Simpan per santri.
- **Rubrik Mid** menjadi menu tersendiri (terpisah dari Target): Responsivitas dan Afektif dicentang per santri per Mid, status Lengkap bila semua butir terisi. Menu Target kini hanya mengelola target halaman.

---

## 1. Tumpukan teknologi

| Lapisan | Teknologi | Catatan |
| --- | --- | --- |
| Server | Node.js 22+ / Express 4 | Satu pintu REST `/api`, cookie sesi httpOnly |
| Database | MySQL/MariaDB (XAMPP) via `mysql2` | Foreign key, transaksi, indeks. Salin data SQLite lama dengan `node server/scripts/migrasi-sqlite-ke-mysql.js` |
| Frontend | React 19 + Vite 6 | SPA mobile-first, tema terang/gelap hijau-tua/krim/limau mengikuti halaman login, grafik SVG tanpa pustaka luar |

**Identitas visual:** logo `client/public/logo-kufi.png` (dari `LOGO ARAB KUFIE.png`) dipakai di halaman login dan sidebar. Halaman login memakai layout dua panel: panel kiri hijau tua berisi tagline dan kartu progres, panel kanan krim berisi formulir masuk. Tombol "Ingat saya" memperpanjang sesi dari 12 jam menjadi 30 hari.
| Sandi | `scrypt` + salt acak | Hash, bukan teks; kunci akun setelah 5 kali gagal |
| Validasi | Helper lokal | Tidak bergantung pada pustaka validasi eksternal |

---

## 2. Menjalankan

```bash
cd ketahfidhan-app
npm install
npm --prefix client install
npm run seed        # fondasi sistem + satu akun admin (data lain kosong)
npm run dev         # API :3001 + Vite :5173
```

Buka **http://localhost:5173**.

Untuk produksi (Vite menyajikan hasil build lewat Express):

```bash
npm run build
npm start           # http://localhost:3001
```

Akun awal (satu-satunya akun):

| Username | Sandi | Keterangan |
| --- | --- | --- |
| `admin` | `password123` | Super Admin + Admin, **wajib diganti** saat login pertama |

> Seluruh data contoh sudah dikosongkan. Isi Asatidz/Staf, Santri, Kelompok, dan Periode lewat menu Data Induk. Sandi orang baru selalu `password123`; username dibuat otomatis dari nama (kata pertama setelah gelar dibuang, huruf kecil, tanpa tanda baca; angka bila bentrok).

Untuk mengosongkan kembali seluruh data ke kondisi awal:

```bash
npm run kosongkan
```

Perintah ini menghapus semua data transaksi dan data induk, lalu memasang kembali 8 peran, 5 kunci pengaturan, 6 wilayah awal, dan satu akun `admin` / `password123`. Tombol **Kosongkan** di menu Asatidz melakukan hal yang sama dari dalam aplikasi.

Basis data tersimpan di `data/ketahfidhan.db`. Setelah `npm run build`, perubahan frontend perlu build ulang; perubahan server langsung berlaku dengan `npm run dev` (`node --watch`).

---

## 3. Struktur proyek

```
ketahfidhan-app/
├── package.json                 # skrip dev/build/start/seed
├── data/                        # SQLite (jangan di-commit)
├── server/
│   ├── index.js                 # entry Express, mount router, error handler
│   ├── db/
│   │   ├── schema.sql           # seluruh tabel + indeks + jejak audit
│   │   ├── index.js             # koneksi, migrasi ringan, transaksi, log
│   │   └── seed.js              # data awal
│   ├── lib/
│   │   ├── auth.js              # hash scrypt, sesi, peran
│   │   ├── grading.js           # rumus penilaian (murni, mudah diuji)
│   │   ├── data-induk.js        # parsing kelas, username, CSV, aturan peran
│   │   ├── http.js              # helper respons
│   │   └── konstanta.js
│   ├── middleware/auth.js       # wajib login + pembatasan peran
│   ├── routes/
│   │   ├── auth.js              # login, logout, ganti/reset sandi, kunci akun
│   │   ├── orang.js             # Asatidz & Staf BMTK, Akun Saya, penanda tangan
│   │   ├── santri.js            # Santri + impor CSV
│   │   ├── master.js            # Kelompok, Pengaturan, Diagnosa
│   │   ├── periode.js           # Periode, kalender efektif, kunci/setuju
│   │   ├── operasional.js       # Setoran, roling, target, rubrik, tutup, koreksi, pantau
│   │   ├── hasil.js             # Hitung hasil, narasi, terbit, sahkan, cetak, evaluasi
│   │   └── uhq.js               # Persiapan, penilaian, evaluasi, hasil, final
│   └── scripts/
│       ├── uji-integrasi.js     # uji alur lengkap hulu → hilir
│       └── reset-data.js        # bersihkan data transaksi untuk uji
└── client/src/
    ├── api.js                   # klien REST + unduh CSV
    ├── App.jsx                  # shell, menu sesuai peran, tema
    ├── pages/
    │   ├── Login.jsx            # login + ganti sandi wajib
    │   ├── DataInduk.jsx        # Asatidz/Staf, Santri, Kelompok, Pengaturan, Akun Saya
    │   ├── Operasional.jsx      # Periode, Setoran, Roling, Target/Rubrik, Pantau, Koreksi
    │   ├── Hasil.jsx            # Hasil, Raport, Evaluasi SVG
    │   └── Uhq.jsx              # UHQ
    └── components/ui.jsx        # Modal, Tabel, Field, Badge, Stat, dll.
```

---

## 4. Data Induk — sesuai dokumen terkunci

Ini bagian yang **sengaja berbeda** dari konsep lama di PRD pertama.

### 4.1 Asatidz & Staf BMTK

- **Satu daftar orang.** Tidak ada dua akun untuk satu orang. ID `PGBD-0001` dibuat sistem, permanen, tidak dipakai ulang. Nama boleh kembar.
- **Satu akun otomatis** per orang. Username = kata pertama nama setelah gelar dibuang (`KH.`, `Ustadz`, `Ustadzah`, `H.`, dll.), huruf kecil, tanpa tanda baca; angka bila bentrok.
- **Peran:** Asatidz = Muhaffidh · Mursyid · Mudir Aam · Mudir Ketahfidhan; Staf = Admin · Sekretaris · Operator; Sistem = Super Admin.
- **Batasan yang ditegakkan server** (`validasiPeran`, `butuhSatu`):
  - Muhaffidh tidak boleh merangkap Mursyid atau Mudir.
  - Super Admin eksklusif, tidak digabung peran lain.
  - Admin hanya satu; Mudir Aam dan Mudir Ketahfidhan orang berbeda, masing-masing satu; Super Admin satu.
  - Mencabut peran Muhaffidh yang masih mengasuh kelompok aktif **ditolak**.
- **Dua menu, satu data:** `Asatidz` menampilkan orang dengan minimal satu peran asatidz; `Staf BMTK` menampilkan orang dengan minimal satu peran staf/Super Admin. Yang rangkap muncul di keduanya dengan ID dan akun sama serta penanda "juga di …".
- **Tidak ada hapus.** Hanya Aktif/Nonaktif. Nonaktif mematikan akun, data dan riwayat tetap. Mencabut peran tidak mematikan akun.
- **Tanda tangan** hanya untuk pemegang peran mudir; halaman `Pengaturan › Penanda Tangan` hanya menampilkan pemegang peran, nama tidak disunting di sana.
- **Impor CSV** `ID;Nama;Peran;Status;Email;Telepon`: ID kosong = orang baru; ID terisi = perbarui. Pratinjau per baris; baris bergalat tidak disimpan. Ekspor akun: ID, username, sandi, nama, peran, status, email, telepon.

### 4.2 Akun Saya

ID/Nama/Peran/Status terbaca saja; Email dan No. HP dapat diisi sendiri (opsional); ganti sandi wajib saat pertama masuk.

### 4.3 Santri

- NIS kunci, permanen, unik, tidak dipakai ulang.
- Program `Biasa · Takhassus · MAK`; Kategori `Reguler · Akselerasi · Intensif`; Status `Aktif · Nonaktif · Lulus · Keluar`.
- **Kelas dibaca sistem** (`parseKelas`): `3A` → tingkat 3/rombel A; `4 MA B` → 4/MA/B; `6 IPS C` → 6/IPS/C; `Takmili`, `Takmili A`. Tingkat dikenali: angka 1–6 atau `Takmili`; format lain ditolak dengan pesan yang menyebut nilai bermasalah dan contoh benar.
- Impor CSV utama `NIS;Nama;Kelas;Program;Kategori;Asal;Status`. **Impor ulang NIS yang sudah ada diperbarui**, bukan digandakan. Setiap baris galat menyebut nilai bermasalah, pilihan benar, dan nomor baris; ringkasan galat dapat diunduh sebagai CSV.
- **Ditunda sesuai dokumen:** posisi hafalan, khatam, kelompok, riwayat kenaikan kelas. Tidak dibuat di versi ini.

> Catatan: PRD pertama menyebut program `Biasa` dan `30 Juz`. Menu Data Induk memakai `Biasa · Takhassus · MAK` sesuai dokumen terkunci. Kode penilaian UHQ memetakan `Takhassus`/`MAK` ke perlakuan "30 Juz".

---

## 5. Modul dari PRD pertama (selain Data Induk)

| Tahap | Modul | Implementasi |
| --- | --- | --- |
| 1 | Login & sesi | Cookie httpOnly, scrypt+salt, sandi awal wajib diganti, kunci setelah 5 gagal, reset oleh admin, buka kunci |
| 1 | Pengguna | Terintegrasi ke Data Induk (satu orang = satu akun) |
| 1 | Kelompok tasmi' | `master/kelompok`, muhaffidh & mursyid divalidasi terhadap peran |
| 1 | Pengaturan & diagnosa | `master/pengaturan` (JSON per kunci), `master/diagnosa` menghitung jumlah baris per tabel |
| 2 | Periode & kalender | Empat Mid per tahun; kalender dibangkitkan Sabtu–Kamis, Kamis 1 sesi, Jumat/Ahad/hari UHQ tidak efektif; tanggal tidak efektif dapat ditimpa |
| 2 | Setoran harian | Satu layar per kelompok per tanggal; H/A/I/S; ziyadah hanya bila hadir pagi H; murajaah tanpa skor; satu tombol Simpan; jendela mundur 7 hari (admin/operator bebas) |
| 2 | Roling | Posisi dari–sampai, bentuk Maju/Duduk, K/F/T A/B/C → kualitas dihitung dan disimpan |
| 2 | Pantau Input | Kelompok belum setoran pada tanggal; santri belum roling bulan ini |
| 3A | Target & rubrik | Target bawaan 10/20 halaman, dapat ditimpa; butir Responsivitas & Afektif sekali per santri per Mid; status Lengkap |
| 3A | Tutup Mid & kunci | Tutup kelompok mengunci setoran/rubrik; kunci Mid Terbuka→Terkunci; buka wajib alasan |
| 3A | Koreksi posisi | Pengajuan → persetujuan orang lain; hanya posisi, bukan Kuantitas |
| 3B | Hitung hasil | Lima dimensi, bobot, pita, predikat, status capai; aturan **dibekukan** ke periode saat Hitung; setujui/batal beralasan |
| 3B | Evaluasi | Grafik SVG: tren ziyadah, lima dimensi, strip kehadiran, distribusi predikat, perlu perhatian |
| 4 | UHQ | Kelompok uji & penguji, target `JJ.HH`, Pra-UHQ otomatis/bisa ditimpa, udzur, impor CSV, setoran P/S/M A/B/C → Rt, evaluasi harian, hitung, Final, Buka Final, koreksi nilai beralasan, CSV |
| 5A | Narasi | Dihasilkan sistem bergaya "Ananda", tanpa nama & keterangan kesehatan; sunting batas 1.400/900 karakter; penolakan kata kesehatan; Draft→Disunting→Disetujui→Dicetak |
| 5B | Semester & terbit | Mid dikecualikan via `mids`, label cakupan; syarat terbit: hasil ada, periode Disetujui, semua narasi Disetujui, UHQ Final; nomor dokumen urut per kelompok; pengesahan sekali; tandai cetak maks 60; revisi menaikkan nomor revisi |

### Aturan penilaian yang diterapkan

- Posisi hafalan: Juz 30 (hlm 1–20), lalu Juz 1–29; 1 juz = 20 halaman; maksimal 600.
- Kuantitas 25%, Kualitas 30%, Konsistensi 20%, Responsivitas 15%, Afektif 10%. Dimensi tanpa data → bobot dibagi ke dimensi lain dan ditandai "tanpa".
- Pita Kuantitas 0–19% = 1,0–2,9; …; 100–120% = 8,0–8,9; di atas 120% naik sampai 9,9 pada 150% (interpolasi linear di dalam pita).
- Kualitas roling = rata-rata A=9,9 / B=7,0 / C=4,0 dari K/F/T.
- Konsistensi = (1 − alpha ÷ sesi tercatat) × 9,9; izin & sakit dihitung hadir.
- Pembulatan **sekali** ke 1 desimal (maks 9,9), lalu predikat diambil dari angka sudah dibulatkan.
- UHQ: Rt = (A+B+C)/3; rentang Biasa 6–7 (6–8 bila lampau ≥20 halaman), Takhassus/MAK 6–9. Final: belum target → 5/4/3 (Biasa) atau 5,5/5/4,5 (30 Juz) menurut Pra-UHQ; udzur → Ditunda.
- Gabungan = 60% UHQ + 40% Proses (dapat diubah di `Pengaturan › bobot_akhir`).

---

## 6. API (ringkas)

Semua kecuali `/api/auth/login` dan `/api/kesehatan` memerlukan cookie sesi. Respons selalu `{ ok, data, pesan }`.

| Prefix | Contoh endpoint |
| --- | --- |
| `/api/auth` | `POST /login`, `POST /logout`, `GET /me`, `POST /ganti-sandi`, `POST /reset-sandi/:orangId`, `POST /buka-kunci/:orangId` |
| `/api/orang` | `GET /?grup=asatidz`, `POST /`, `PUT /:id`, `POST /import`, `GET /ekspor/akun`, `GET /akun-saya/profil`, `PUT /akun-saya/profil`, `GET /penanda-tangan` |
| `/api/santri` | `GET /`, `POST /`, `PUT /:nis`, `POST /import`, `GET /contoh/csv` |
| `/api/master` | `GET/PUT /pengaturan...`, `GET/POST/PUT /kelompok...`, `GET /diagnosa` |
| `/api/periode` | `GET/POST/PUT /`, `POST /:id/{kunci,buka,setujui,batal-setuju}`, `GET /kalender/list`, `POST /kalender/bangkitkan` |
| `/api/operasional` | `GET /setoran`, `POST /setoran/simpan`, `GET /roling`, `POST /roling`, `GET/PUT /target...`, `PUT /penilaian`, `POST /penutupan/...`, `POST /koreksi...`, `GET /pantau/...` |
| `/api/hasil` | `POST /hitung`, `GET /`, `PUT /:id/narasi`, `POST /:id/{setujui,batalkan}`, `POST /raport/{terbitkan,sahkan,cetak}`, `GET /evaluasi` |
| `/api/uhq` | `GET/POST /`, `POST /:id/kelompok`, `POST /kelompok/:id/peserta[/import]`, `POST /peserta/:id/setoran`, `POST /:id/{hitung,finalkan,buka-final}`, `GET /:id/hasil[/csv]` |

---

## 7. Uji alur lengkap

```bash
# dengan server berjalan
node server/scripts/uji-integrasi.js
```

> Skrip ini mengasumsikan sudah ada data induk (Asatidz, Santri, Kelompok, Periode). Karena data sekarang kosong, isi dulu lewat menu Data Induk sebelum menjalankan uji ini.

Skrip ini menjalankan 12 langkah: login → bangkitkan kalender → setoran → roling → target → rubrik → tutup+kunci+setujui → hitung → UHQ+hitung+final → hitung ulang → setujui narasi → terbit+sahkan. Jika semua berhasil, dicetak `SELESAI — 12 langkah berhasil.`

---

## 8. Perbedaan dengan Apps Script

| Apps Script (lama) | Aplikasi ini |
| --- | --- |
| Google Sheets sebagai database | SQLite relasional dengan foreign key, indeks, WAL |
| `LockService` untuk tulis serentak | Transaksi SQLite (`BEGIN`/`COMMIT`/`ROLLBACK`) |
| `google.script.run`, `panggil(token, aksi, payload)` | REST API JSON + cookie sesi httpOnly |
| Objek Date menjadi `null` saat dikirim | Semua tanggal disimpan sebagai teks `ISO` |
| Batas 10 juta sel, ±2,4 juta sel/tahun | Tidak ada batas sel; query memakai indeks |
| Satu proyek per pondok | Satu file DB per deployment (`DB_PATH`) |
| Sandi SHA-256 berulang | `scrypt` + salt acak per akun |
| Setup idempoten lewat Apps Script | `migrasi()` idempoten (`CREATE TABLE IF NOT EXISTS` + ALTER ringan) |

---

## 9. Yang belum dibangun (sesuai PRD "di luar lingkup")

- Akses wali santri / API SisMTA.
- Impor ringkasan Excel BMTK bulanan (menunggu header resmi).
- Catatan evaluasi bulanan muhaffidh.
- Layar Ma'had (sebaran Kualitas per mursyid vs UHQ, tebar nilai, kepatuhan input).
- Alur persetujuan mursyid atas target 30 Juz.
- Sanksi UHQ, format cetak UHQ khusus, lembar tanggapan orang tua.
- Skor murajaah (hanya dicatat singkat).
- Penyimpanan luring dan arsip otomatis per tahun ajaran.
- Posisi hafalan, khatam, kelompok, riwayat kenaikan kelas (**ditunda** menurut dokumen terkunci).

Keputusan terbuka dari PRD (bobot akhir 60/40 vs 65/35, aturan lulus meski Pra-UHQ belum selesai, definisi peran `mudir`, UHQ Semester, format nomor dokumen, Bagian B, tema, batas pita 150%, butir rubrik) sengaja **tidak diputuskan di sini**: nilai yang terpasang mengikuti PRD, dan semuanya bisa diubah lewat `Pengaturan` atau kode tanpa mengubah struktur database.

---

## 10. Catatan operasional

- **Backup:** salin `data/ketahfidhan.db` (plus `-wal` dan `-shm` bila server sedang jalan). Untuk backup konsisten, hentikan server atau gunakan `VACUUM INTO`.
- **Multi-pondok:** jalankan proses terpisah dengan `DB_PATH` berbeda, mis. `DB_PATH=./data/putri.db npm start`.
- **Reverse proxy:** HTTPS diakhiri di nginx/Caddy; `secure: true` pada cookie otomatis aktif bila `NODE_ENV=production`.
- **Skala:** 778 santri × 1 tahun ajaran ≈ ratusan ribu baris `setoran_harian` — masih sangat ringan untuk SQLite. Indeks sudah disiapkan pada `(tanggal, nis)` dan `(nis, tanggal)`.
