import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Badge, toast } from '../components/ui.jsx';

const tautan = [
  { judul: 'Data Induk', desc: 'Asatidz, Staf, Santri, dan Kelompok', ikon: '◍', menu: 'asatidz' },
  { judul: 'Kalender Pendidikan', desc: 'Tahun ajaran, Mid, dan hari efektif', ikon: '▤', menu: 'tahun' },
  { judul: 'Setoran Harian', desc: 'Kehadiran, ziyadah, dan murajaah', ikon: '✎', menu: 'setoran' },
  { judul: 'Roling', desc: 'Posisi hafalan dan kualitas', ikon: '↗', menu: 'roling' },
  { judul: 'UHQ', desc: "Ujian Hifdz Al-Qur'an", ikon: '❖', menu: 'uhq' },
  { judul: 'Hasil & Raport', desc: 'Nilai Proses, narasi, dan cetak', ikon: '▣', menu: 'hasil' },
];

export default function Beranda({ user, buka }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    Promise.all([
      api('/master/diagnosa'), api('/master/tahun'), api('/santri'), api('/master/kelompok'),
      api('/orang'), api('/periode'), api('/uhq').catch(() => []),
    ]).then(([diag, ta, santri, kel, orang, per, uhq]) => {
      const hitung = Object.fromEntries(diag.tabel.map((t) => [t.tabel, t.jumlah]));
      setData({
        santri: santri.length,
        santriAktif: santri.filter((s) => s.status === 'Aktif').length,
        belumBerkelompok: santri.filter((s) => !s.kelompok_id).length,
        kelompok: kel.length,
        asatidz: orang.filter((o) => o.peran.some((p) => ['muhaffidh', 'mursyid', 'mudir_aam', 'mudir_ketahfidhan'].includes(p))).length,
        staf: orang.filter((o) => o.peran.some((p) => ['admin', 'sekretaris', 'operator', 'super_admin'].includes(p))).length,
        tahun: ta.find((t) => t.status === 'Aktif') || ta[0] || null,
        periode: per.length,
        uhq: uhq.length,
        setoran: hitung.setoran_harian || 0,
        roling: hitung.roling || 0,
      });
    }).catch((e) => toast(e.message, 'galat'));
  }, []);

  const cards = data ? [
    ['Santri aktif', data.santriAktif], ['Total santri', data.santri],
    ['Kelompok', data.kelompok], ['Belum berkelompok', data.belumBerkelompok],
    ['Asatidz', data.asatidz], ['Staf BMTK', data.staf],
    ['Setoran tercatat', data.setoran], ['Roling', data.roling],
    ['Mid / periode', data.periode], ['UHQ', data.uhq],
  ] : [];

  return (
    <>
      <div className="kartu beranda-sapa">
        <div>
          <p className="mutlah">Beranda · Ringkasan aplikasi</p>
          <h2 style={{ margin: '2px 0 6px' }}>Selamat datang, {user.nama}</h2>
          <p>Satu sumber data dari setoran harian, roling, UHQ, sampai Raport Ketahfidhan.</p>
          <div className="baris-aksi" style={{ marginTop: 10 }}>
            {user.peran.map((p) => <Badge key={p} teks={p.replace(/_/g, ' ')} warna="biru" />)}
          </div>
        </div>
        <div className="beranda-tahun">
          <span className="mutlah">Tahun ajaran</span>
          <strong>{data?.tahun?.nama || 'Belum ada'}</strong>
          <span className="mutlah">{data?.tahun?.status || '—'}</span>
        </div>
      </div>

      <div className="stat-grid">
        {cards.map(([label, nilai], i) => <div className="stat" key={i}><div className="label">{label}</div><div className="nilai">{nilai}</div></div>)}
      </div>

      <div className="kartu">
        <h3 style={{ marginTop: 0 }}>Akses cepat</h3>
        <div className="beranda-grid">
          {tautan.map((t) => <button className="beranda-link" key={t.menu} onClick={() => buka(t.menu)}>
            <span className="beranda-ikon">{t.ikon}</span>
            <span><strong>{t.judul}</strong><small>{t.desc}</small></span>
          </button>)}
        </div>
      </div>

      <div className="kartu">
        <h3 style={{ marginTop: 0 }}>Tentang aplikasi</h3>
        <p className="mutlah">
          Aplikasi Ketahfidhan membantu Ma'had mencatat setoran dan roling harian, menghitung Nilai Proses per Mid dan Semester,
          mengelola Ujian Hifdz Al-Qur'an, lalu menerbitkan Raport Ketahfidhan. Setiap angka dapat ditelusuri kembali ke catatan harian.
        </p>
      </div>
    </>
  );
}
