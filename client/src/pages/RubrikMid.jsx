import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Tabel, Badge, toast } from '../components/ui.jsx';

export default function RubrikMidPage({ user }) {
  const [periode, setPeriode] = useState([]);
  const [ref, setRef] = useState('');
  const [kelompok, setKelompok] = useState([]);
  const [kelompokId, setKelompokId] = useState('');
  const [rubrik, setRubrik] = useState({ responsivitas: [], afektif: [] });
  const [santri, setSantri] = useState([]);
  const [penilaian, setPenilaian] = useState([]);
  const [menyimpan, setMenyimpan] = useState(null);
  const bisa = user.peran.some((p) => ['muhaffidh', 'admin', 'sekretaris', 'super_admin'].includes(p));

  useEffect(() => {
    Promise.all([api('/periode'), api('/master/kelompok'), api('/master/pengaturan/rubrik')])
      .then(([p, k, r]) => {
        const mid = p.filter((x) => x.jenis === 'mid');
        setPeriode(mid); setRef((s) => s || mid[0]?.id || '');
        setKelompok(k); setKelompokId((s) => s || k[0]?.id || '');
        setRubrik(r);
      }).catch((e) => toast(e.message, 'galat'));
  }, []);

  const muat = () => Promise.all([
    api(`/santri?kelompok=${kelompokId}`),
    api(`/operasional/penilaian?periode_id=${ref}`),
  ]).then(([s, p]) => { setSantri(s.filter((x) => x.status === 'Aktif')); setPenilaian(p); })
    .catch((e) => toast(e.message, 'galat'));
  useEffect(() => { if (ref && kelompokId) muat(); }, [ref, kelompokId]);

  const nilai = (nis) => penilaian.find((p) => p.nis === nis) || {};
  const centang = (nis, jenis, butir) => {
    const p = nilai(nis);
    const obj = JSON.parse((jenis === 'responsivitas' ? p.responsivitas : p.afektif) || '{}');
    return !!obj[butir];
  };

  async function simpanBaris(s) {
    const p = nilai(s.nis);
    setMenyimpan(s.nis);
    try {
      await api('/operasional/penilaian', {
        method: 'PUT',
        body: {
          nis: s.nis, periode_id: ref,
          responsivitas: Object.fromEntries(rubrik.responsivitas.map((b) => [b, centang(s.nis, 'responsivitas', b)])),
          afektif: Object.fromEntries(rubrik.afektif.map((b) => [b, centang(s.nis, 'afektif', b)])),
        },
      });
      await muat(); toast(`Rubrik ${s.nama} disimpan.`);
    } catch (e) { toast(e.message, 'galat'); }
    finally { setMenyimpan(null); }
  }

  function toggle(nis, jenis, butir) {
    const p = nilai(nis);
    const responsivitas = JSON.parse(p.responsivitas || '{}');
    const afektif = JSON.parse(p.afektif || '{}');
    const target = jenis === 'responsivitas' ? responsivitas : afektif;
    target[butir] = !target[butir];
    setPenilaian((daftar) => {
      const ada = daftar.find((x) => x.nis === nis);
      const baru = { nis, periode_id: ref, responsivitas: JSON.stringify(responsivitas), afektif: JSON.stringify(afektif), lengkap: 0 };
      return ada ? daftar.map((x) => x.nis === nis ? baru : x) : [...daftar, baru];
    });
  }

  const kolom = [
    { judul: 'NIS', data: 'nis' },
    { judul: 'Nama', data: 'nama' },
    ...rubrik.responsivitas.map((b, i) => ({
      judul: `R${i + 1}. ${b}`,
      render: (s) => <input type="checkbox" disabled={!bisa} checked={centang(s.nis, 'responsivitas', b)} onChange={() => toggle(s.nis, 'responsivitas', b)} aria-label={`${b} ${s.nama}`} />,
    })),
    ...rubrik.afektif.map((b, i) => ({
      judul: `A${i + 1}. ${b}`,
      render: (s) => <input type="checkbox" disabled={!bisa} checked={centang(s.nis, 'afektif', b)} onChange={() => toggle(s.nis, 'afektif', b)} aria-label={`${b} ${s.nama}`} />,
    })),
    { judul: 'Status', render: (s) => <Badge teks={nilai(s.nis).lengkap ? 'Lengkap' : 'Belum'} warna={nilai(s.nis).lengkap ? 'hijau' : 'kuning'} /> },
    { judul: 'Aksi', render: (s) => bisa ? <button className="btn kecil" disabled={menyimpan === s.nis} onClick={() => simpanBaris(s)}>{menyimpan === s.nis ? 'Menyimpan…' : 'Simpan'}</button> : '—' },
  ];

  return (
    <>
      <div className="kepala-halaman">
        <div><h2>Rubrik Mid</h2><p>Responsivitas dan Afektif diisi muhaffidh sekali per santri per Mid. Status Lengkap bila semua butir tercentang.</p></div>
      </div>
      <div className="kartu"><div className="form-grid">
        <div><label className="label">Mid</label><select className="field" value={ref} onChange={(e) => setRef(e.target.value)}>{periode.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}</select></div>
        <div><label className="label">Kelompok</label><select className="field" value={kelompokId} onChange={(e) => setKelompokId(e.target.value)}>{kelompok.map((k) => <option key={k.id} value={k.id}>{k.nomor} · {k.jenis}</option>)}</select></div>
      </div></div>
      <div className="kartu tanpa-padding">
        <Tabel labelCari="Cari NIS atau nama" kolom={kolom} baris={santri} kosong="Belum ada santri di kelompok ini." />
      </div>
    </>
  );
}
