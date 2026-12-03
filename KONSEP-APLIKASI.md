# Konsep Aplikasi Ketahfidhan

**Dokumen konsep — disusun dari prototype yang berjalan**
Versi 1.0 · 1 Desember 2026

Dokumen ini adalah **bahan konsep untuk aplikasi yang akan dibangun**, bukan sekadar dokumentasi teknis. Semua bagian diambil dari perilaku nyata prototype di folder ini: menu yang ada, tombol yang bekerja, aturan yang diberlakukan server, dan tampilan yang sudah disetujui. Dengan demikian, keputusan desain tidak lagi berupa dugaan — ia sudah diuji lewat prototype.

---

## 1. Tujuan dan prinsip

**Tujuan utama:** setiap angka di Raport Ketahfidhan dapat ditelusuri kembali ke catatan harian, roling, rubrik, dan UHQ yang tercatat di aplikasi.

Prinsip yang dipakai:

1. **Satu sumber data.** NIS santri dan ID orang menjadi kunci di seluruh modul. Tidak ada salin data antar sheet/periode.
2. **Input langsung oleh pelaku.** Muhaffidh mengisi setoran, mursyid mengisi roling, sekretaris mengelola UHQ dan narasi. Operator tetap bisa mengisi atas nama.
3. **Aturan dapat diaudit.** Setiap perubahan penting tercatat di `log_perubahan`; kunci/buka kunci dan koreksi nilai wajib beralasan.
4. **Aturan dibekukan per periode.** Nilai dihitung dengan aturan yang berlaku saat Hitung, bukan aturan yang berubah kemudian.
5. **Data harus awet.** Pembaruan kode tidak boleh menghapus data pengguna. Migrasi bersifat aditif.

---

## 2. Masalah yang diatasi

Pendekatan lama (Google Apps Script + Google Sheets) menimbulkan:

| Masalah | Dampak | Solusi prototype |
| --- | --- | --- |
| ±174 ribu baris setoran per tahun | Proses lambat | SQLite + indeks + transaksi |
| `LockService` dan tulis Sheets | Race condition | `BEGIN`/`COMMIT`/`ROLLBACK` |
| `google.script.run` | Date jadi `null`, respons lambat | REST API JSON, tanggal teks ISO |
| 10 juta sel Spreadsheet | Batas scale | Tidak ada batas sel |
| Logika dan UI campur | Sulit diuji | Server per domain + React SPA |

Keputusan desain: **prototype bukan Apps Script**. Ia adalah aplikasi tiga lapis yang bisa dijalankan lokal dan siap dipindah ke server sungguhan.

---

## 3. Pengguna dan peran

| Peran | Cakupan | Hak utama |
| --- | --- | --- |
| Super Admin | Seluruh sistem | Tahun ajaran, kosongkan data, akun |
| Admin | Seluruh ma'had | Data induk, periode, terbit raport |
| Sekretaris | Seluruh ma'had | Hitung hasil, narasi, UHQ, cetak |
| Operator | Seluruh ma'had | Input setoran/roling atas nama |
| Muhaffidh | Kelompok binaan | Setoran harian, rubrik Mid |
| Mursyid | Santri binaan | Roling dan penilaian |
| Mudir Aam / Mudir Ketahfidhan | Baca + pengesahan | Sahkan raport |

Aturan eksklusivitas: satu orang satu akun; Muhaffidh tidak rangkap Mursyid/Mudir; Super Admin tidak digabung; Admin dan tiap Mudir hanya satu orang; Mudir Aam dan Mudir Ketahfidhan berbeda orang.

---

## 4. Peta menu (information architecture)

```
Beranda                     Ringkasan, statistik, akses cepat
Data Induk
  ├─ Asatidz & Staf         Dua tab, satu daftar orang
  ├─ Santri                 NIS permanen, kelas, program, mursyid timpaan
  ├─ Kelompok Tasmi'        3 tampilan + wilayah + import + alihan
  ├─ Pengaturan             Identitas, bobot, rubrik, penanda tangan
  └─ Akun Saya              Kontak & ganti sandi
Operasional
  ├─ Kalender Pendidikan    Tahun ajaran → Mid → kalender & sesi
  ├─ Setoran Harian         Tanggal + sesi + kelompok, simpan per santri
  ├─ Roling                 Kelompok → santri → input & penilaian per baris
  ├─ Target Santri          Target halaman per Mid
  ├─ Rubrik Mid             Responsivitas & Afektif per santri
  ├─ Pantau Input           Kelompok belum setoran, santri belum roling
  └─ Koreksi Posisi         Empat mata
UHQ                         Persiapan, penilaian, evaluasi, hasil, final
Hasil & Raport              Hitung, narasi, terbit, sahkan, cetak
Evaluasi                    Grafik SVG tanpa pustaka luar
```

---

## 5. Alur hulu ke hilir

1. **Tahun ajaran** dibuat (Persiapan) → diaktifkan. Hanya satu tahun Aktif.
2. **Data induk** diisi: orang → kelompok → santri → penempatan.
3. **Mid** dibuat sebagai Rencana → tanggal diatur → **Dibuka** (kalender & sesi dibangkitkan).
4. Harian: **setoran** (pagi/sore) dan **roling** berjalan bersamaan. Target dan rubrik disiapkan per Mid.
5. Mid **Dikunci** (alasan wajib) → **Disetujui** → **Hitung hasil**. Aturan nilai dibekukan saat hitung.
6. **UHQ** dipersiapkan, dinilai, dievaluasi, lalu **Final**.
7. **Narasi** disusun sistem, disunting sekretaris, disetujui admin.
8. **Raport diterbitkan** bila hasil ada + periode Disetujui + narasi Disetujui + UHQ Final. Nomor dokumen diberikan urut.
9. Mudir **mengesahkan** sekali per Mid/Semester → raport **dicetak**.

---

## 6. Konsep Data Induk (kunci desain)

Ini bagian yang paling matang di prototype dan menjadi rujukan:

- **Satu daftar orang.** ID `PGBD-0001` permanen, dibuat sistem, tidak dipakai ulang. Nama boleh kembar yang dibedakan ID dan peran.
- **Satu akun otomatis** per orang. Username dari kata pertama nama setelah gelar dibuang (`Ust. Fulan bin fulan` → `fulan`), angka bila bentrok. Sandi awal `password123`, wajib diganti.
- **Dua menu, satu data.** Asatidz dan Staf BMTK menampilkan orang yang sama lewat tab. Tidak ada duplikasi akun.
- **Tidak ada hapus.** Hanya Aktif/Nonaktif; riwayat tetap.
- **Impor 3 langkah:** template → pratinjau (Baru/Diperbarui/Galat) → simpan. Baris galat tidak disimpan dan bisa diunduh sebagai CSV.
- **Pencocokan nama toleran.** Gelar diabaikan; Muhaffidh/Mursyid dibedakan berdasarkan peran meski bernama sama.
- **Santri:** NIS permanen; kelas bebas (`3A`, `4 MA B`, `6 IPS C`, `Takmili A`) lalu dibaca sistem menjadi tingkat/jurusan/rombel; mursyid bisa ditimpa per santri.
- **Posisi hafalan (Hafalan akhir)** kini diinput oleh muhaffidh sebagai **data awal** per santri dalam format `JJ.HH` (juz.halaman, mis. `30.01`). Setelah ada, menjadi acuan: ziyadah N halaman menambah hafalan akhir menjadi hafalan baru. Rolling awal juga diinput muhaffidh (Juz 1–30, Halaman 5/10/15/20) sebagai acuan awal per santri. Input hanya muncul bila santri belum memiliki data tersebut.

---

## 7. Model data (entitas inti)

| Entitas | Kunci | Catatan |
| --- | --- | --- |
| `orang`, `orang_peran`, `akun` | `id`, `username` | Satu orang = satu akun |
| `santri` | `nis` | `tahun_id`, `kelompok_id`, `mursyid_id` |
| `kelompok`, `wilayah`, `alihan_kelompok` | `id`, `nomor` | Jenis Tasmi'/Khotimin |
| `tahun_ajaran`, `periode`, `kalender_efektif`, `sesi` | `id`, `tanggal` | Sesi dihasilkan otomatis |
| `setoran_harian`, `roling` | `tanggal+nis`, `id` | Jejak operasional harian |
| `target_santri`, `penilaian_mid` | `nis+periode` | Rubrik tersimpan sebagai JSON butir |
| `penempatan`, `koreksi_posisi` | `id` | Riwayat & audit |
| `uhq_*`, `hasil_periode`, `raport_terbit` | `id` | Hulu sampai cetak |
| `log_perubahan` | `id` | Semua aksi penting |

Semua tabel audit: `created_at`/`updated_at`.

---

## 8. Aturan bisnis yang sudah diuji prototype

### Kalender
Sabtu–Rabu **dua sesi**; Kamis **satu sesi**; Jumat tidak efektif; Ahad efektif. Hari UHQ bisa ditandai manual dengan alasan.

### Setoran harian
Satu baris per `tanggal + nis`. Dua sesi (pagi/sore) disimpan terpisah pada kolom `hadir_pagi`/`hadir_sore`. Ziyadah hanya pada sesi pagi dan hanya bila hadir `H`. Muraja'ah berformat `JJ.HH - JJ.HH` (misal `1.01 - 1.05`), divalidasi server.
Tabel Setoran Harian: No., NIS, Nama, Kelas, Hafalan akhir, Hafalan baru, Rolling, Status, Aksi (Input). Kolom input (kehadiran H/A/I/S, Ziyadah, Muraja'ah) hanya muncul di modal ketika tombol **Input** diklik. Tidak ada pencarian di tabel ini.
**Data awal (Hafalan akhir & Rolling)** diinput muhaffidh sekali per santri dalam format `JJ.HH` (mis. `30.01`); setelah ada, menjadi acuan dan input disembunyikan. Hafalan baru = hafalan akhir + ziyadah (halaman). Rolling awal: Juz 1–30, Halaman 5/10/15/20.
Filter kelompok berupa combobox (bisa dicari nama ustadz/muhaffidh). State halaman (tanggal, sesi, kelompok, baris) persisten saat pindah menu.

### Roling
Satu kejadian per baris: posisi dari–sampai, bentuk Maju/Duduk, hasil, serta tiga nilai A/B/C (Kelancaran/Fashohah/Tajwid). Kualitas = rata-rata bobot A=9,9 / B=7 / C=4, dihitung dan disimpan.

### Penilaian
Lima dimensi: Kuantitas 25%, Kualitas 30%, Konsistensi 20%, Responsivitas 15%, Afektif 10%. Dimensi tanpa data → bobot dibagi ke dimensi lain dan ditandai "tanpa". Pita Kuantitas, tangga predikat A–E, dan status capai mengikuti PRD. Pembulatan sekali ke 1 desimal.

### UHQ & raport
Rt = (A+B+C)/3; nilai akhir gabungan 60% UHQ + 40% Nilai Proses. Finalkan mengubah yang belum target menjadi Tidak Lulus dengan nilai tetap; udzur menjadi Ditunda. Raport hanya terbit bila seluruh prasyarat terpenuhi.

---

## 9. Prinsip tampilan (UI/UX)

- **Kanvas krim, kartu putih, aksen hijau tua** — mengikuti referensi visual yang disetujui.
- **Sidebar ikon** sempit dengan tooltip; label disembunyikan di desktop agar fokus ke konten.
- **Header sapaan** + tombol tema (gelap/terang) dan Keluar di topbar.
- **Sidebar accordion**: satu grup terbuka, grup lain otomatis tertutup.
- **Filter tabel** berupa kartu: label di atas kolom input, placeholder `cari...`, dan dropdown opsional. Digunakan konsisten di semua tabel.
- **Paginasi** di setiap tabel: 10 baris per halaman, tombol Sebelumnya/Berikutnya + nomor halaman.
- **Urutkan** dengan klik judul kolom (`↕` → `▲` → `▼`).
- **Simpan per baris** pada setoran, roling, dan rubrik — memberi umpan balik langsung.
- **Combobox** untuk pilihan kelompok (cari nama/ustadz).
- **Loading state** pada semua tombol simpan impor (`Menyimpan…`).
- **Responsif** dengan breakpoint 1200px dan 600px; mobile memakai sidebar drawer.

---

## 10. Arsitektur teknis

| Lapisan | Pilihan prototype | Alasan |
| --- | --- | --- |
| Server | Node.js + Express | REST API sederhana, mudah diuji |
| Database | SQLite (`node:sqlite`, built-in Node) | Tanpa dependency native, transaksi, indeks; file `data/ketahfidhan.db` |
| Validasi | Helper lokal + CSV toleran | Tidak bergantung pustaka luar |
| Frontend | React + Vite | SPA, komponen reusable |
| Sandi | scrypt + salt | Hash, bukan teks |
| Sesi | Cookie httpOnly | "Ingat saya" memperpanjang 12 jam → 30 hari |

Satu pintu API `/api`, middleware `wajibLogin` + pembatasan peran, respons selalu `{ok, data, pesan}`.

---

## 11. Non-fungsional

- **Keawetan data:** update kode tidak menghapus data. `migrasi()` aditif (`CREATE TABLE IF NOT EXISTS` + `ALTER` bila kolom belum ada). Tombol Kosongkan hanya atas perintah eksplisit Super Admin.
- **Audit:** kunci/buka kunci, koreksi nilai, reset sandi, terbit/cetak tercatat beserta alasan.
- **Kinerja:** indeks pada `(tanggal, nis)` dan `(nis, tanggal)`; query memakai rentang tanggal.
- **Backup:** salin file DB saat server berhenti, atau `VACUUM INTO`.
- **Multi-pondok:** jalankan proses terpisah dengan `DB_PATH` berbeda.

---

## 12. Tahapan membangun aplikasi final

| Tahap | Isi | Status di prototype |
| --- | --- | --- |
| 1 | Fondasi: login, peran, data induk | ✅ |
| 2 | Kalender, setoran, roling, pantau | ✅ |
| 3 | Target, rubrik, kunci periode, koreksi | ✅ |
| 4 | Hitung hasil, evaluasi | ✅ |
| 5 | UHQ | ✅ |
| 6 | Narasi, terbit, pengesahan, cetak | ✅ |
| 7 | Akses wali santri (API SisMTA) | ☐ belum |
| 8 | Arsip otomatis & penyimpanan luring | ☐ belum |
| 9 | Layar Ma'had (sebaran kualitas dll.) | ☐ belum |

---

## 13. Keputusan yang masih terbuka

- Bobot nilai akhir 60/40 atau 65/35 (prototype memakai 60/40, bisa diubah di Pengaturan).
- UHQ Semester: UHQ Mid terakhir atau rata-rata dua Mid.
- Format nomor dokumen `{urut}/RKT/{kode}/{tahun}` perlu disahkan lembaga.
- Batas atas pita Kuantitas 150% dan target Skor Berjalan.
- Apakah butir rubrik sudah identik dengan rubrik resmi.
- Posisi hafalan (Hafalan akhir) kini diimplementasikan sebagai data awal input muhaffidh (format `JJ.HH`). Khatam dan riwayat kenaikan kelas masih ditunda.

---

## 14. Cara memakai prototype sebagai bahan konsep

1. Jalankan `npm run dev` (atau `npm run build && npm start`).
2. Buka setiap menu dan coba alur di bagian 5 — prototype sengaja dibuat interaktif, bukan mockup statis.
3. Amati **tombol aksi**, **validasi**, dan **pesan galat**: itulah kebutuhan fungsional yang sudah diterjemahkan ke aturan.
4. Gunakan `server/scripts/uji-*.js` sebagai contoh skenario penerimaan.
5. Jika ada keputusan baru, ubah prototype dulu; setelah dirasakan benar, pindahkan ke aplikasi final.

> **Data Anda tidak boleh hilang.** Prototype sekarang mempertahankan database apa pun yang sudah Anda unggah. Jangan menjalankan perintah `kosongkan` kecuali Anda benar-benar ingin mengulang dari nol.
