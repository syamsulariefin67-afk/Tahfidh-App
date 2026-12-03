import React, { useEffect, useState } from 'react';
import { api, unduhCsv } from '../api.js';
import { Modal, Field, Tabel, Badge, Pesan, Stat } from '../components/ui.jsx';

export default function UhqPage({ user }) {
  const [daftar, setDaftar] = useState([]);
  const [periode, setPeriode] = useState([]);
  const [id, setId] = useState('');
  const [detail, setDetail] = useState(null);
  const [hasil, setHasil] = useState([]);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');
  const [pesan, setPesan] = useState('');
  const admin = user.peran.includes('admin') || user.peran.includes('super_admin');
  const sekretaris = user.peran.includes('sekretaris') || admin;
  const muatDaftar = () => api('/uhq').then(setDaftar).catch((e) => setErr(e.message));
  useEffect(() => { Promise.all([muatDaftar(), api('/periode')]).then(([, p]) => setPeriode(p)); }, []);
  const muat = () => Promise.all([api(`/uhq/${id}`), api(`/uhq/${id}/hasil`)]).then(([d, h]) => { setDetail(d); setHasil(h); }).catch((e) => setErr(e.message));
  useEffect(() => { if (id) muat(); }, [id]);

  async function aksi(fn) { try { await fn(); muat(); muatDaftar(); } catch (e) { setErr(e.message); } }
  async function simpan() {
    try {
      if (form._jenis === 'uhq') await api('/uhq', { method: 'POST', body: form });
      if (form._jenis === 'kelompok') await api(`/uhq/${id}/kelompok`, { method: 'POST', body: form });
      if (form._jenis === 'peserta') await api(`/uhq/kelompok/${form.kelompok_id}/peserta`, { method: 'POST', body: form });
      if (form._jenis === 'setoran') await api(`/uhq/peserta/${form.peserta_id}/setoran`, { method: 'POST', body: form });
      setForm(null); muat();
    } catch (e) { setErr(e.message); }
  }

  return (
    <>
      <div className="kepala-halaman">
        <div><h2>Ujian Hifdh Al-Qur'an (UHQ)</h2><p>Persiapan, penilaian, evaluasi, hasil, dan Final.</p></div>
        <div className="baris-aksi">
          <select className="field" style={{ width: 240 }} value={id} onChange={(e) => setId(e.target.value)}><option value="">— pilih UHQ —</option>{daftar.map((u) => <option key={u.id} value={u.id}>{u.nama} ({u.status})</option>)}</select>
          {sekretaris && <button className="btn" onClick={() => setForm({ _jenis: 'uhq', id: '', periode_id: periode.find((p) => p.jenis === 'mid')?.id || '', nama: '', tanggal_mulai: '', tanggal_selesai: '' })}>+ UHQ</button>}
        </div>
      </div>
      <Pesan teks={err} /><Pesan teks={pesan} jenis="info" />

      {!detail ? <div className="kartu kosong">Pilih atau buat UHQ untuk mulai.</div> : <>
        <div className="stat-grid">
          <Stat label="Status" nilai={<Badge teks={detail.status} warna={detail.status === 'final' ? 'hijau' : 'kuning'} />} />
          <Stat label="Kelompok uji" nilai={detail.kelompok.length} />
          <Stat label="Peserta" nilai={detail.kelompok.reduce((s, k) => s + k.peserta.length, 0)} />
          <Stat label="Hasil" nilai={hasil.length} />
        </div>
        <div className="baris-aksi" style={{ marginBottom: 14 }}>
          {sekretaris && <>
            <button className="btn" onClick={() => aksi(() => api(`/uhq/${id}/hitung`, { method: 'POST', body: {} }))}>Hitung hasil</button>
            <button className="btn aksen" disabled={detail.status === 'final'} onClick={() => aksi(() => api(`/uhq/${id}/finalkan`, { method: 'POST', body: {} }))}>Finalkan</button>
            {detail.status === 'final' && admin && <button className="btn bahaya" onClick={() => { const alasan = window.prompt('Alasan buka final:'); if (alasan) aksi(() => api(`/uhq/${id}/buka-final`, { method: 'POST', body: { alasan } })); }}>Buka final</button>}
          </>}
          <button className="btn sekunder" onClick={() => api(`/uhq/${id}/hasil/csv`).then((r) => unduhCsv('hasil-uhq.csv', typeof r === 'string' ? r : ''))}>Unduh CSV hasil</button>
        </div>

        {detail.kelompok.map((k) => (
          <div className="kartu tanpa-padding" key={k.id} style={{ marginBottom: 16 }}>
            <div style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--garis)' }}>
              <div><strong>Kelompok {k.kode}</strong> <span className="mutlah">· Penguji: {k.nama_penguji || '—'} · Target {k.target_awal || '—'} → {k.target_akhir || '—'}</span></div>
              {sekretaris && <button className="btn sekunder kecil" onClick={() => setForm({ _jenis: 'peserta', kelompok_id: k.id, nis: '', target_awal: k.target_awal || '', target_akhir: k.target_akhir || '', pra_uhq: '', udzur: false })}>+ Peserta</button>}
            </div>
            <Tabel kolom={[
              { judul: 'NIS', data: 'nis' }, { judul: 'Nama', data: 'nama' }, { judul: 'Program', data: 'program' },
              { judul: 'Target', render: (p) => `${p.target_awal || '—'} → ${p.target_akhir || '—'}` },
              { judul: 'Pra UHQ', data: 'pra_uhq' }, { judul: 'Udzur', render: (p) => p.udzur ? <Badge teks="Ya" warna="kuning" /> : '—' },
              { judul: 'Nilai UHQ', data: 'nilai_uhq' }, { judul: 'Status', render: (p) => <Badge teks={p.status || '—'} warna={p.status === 'Lulus' ? 'hijau' : p.status === 'Ditunda' ? 'kuning' : 'merah'} /> },
              { judul: 'Aksi', render: (p) => <div className="baris-aksi">
                {(user.peran.includes('operator') || sekretaris) && <button className="btn kecil" onClick={() => setForm({ _jenis: 'setoran', peserta_id: p.id, nis: p.nis, sesi: 'P', jenis: 'Ujian', a: 'A', b: 'A', c: 'A', halaman_dari: '', halaman_sampai: '' })}>+ Setoran</button>}
                {admin && hasil.find((h) => h.nis === p.nis) && <button className="btn sekunder kecil" onClick={() => {
                  const h = hasil.find((x) => x.nis === p.nis);
                  const nilai = window.prompt('Nilai UHQ baru:', String(h.nilai_uhq ?? ''));
                  if (nilai !== null) { const alasan = window.prompt('Alasan koreksi:'); if (alasan) aksi(() => api(`/uhq/hasil/${h.id}`, { method: 'PUT', body: { nilai_uhq: Number(nilai), alasan } })); }
                }}>Koreksi</button>}
              </div> },
            ]} baris={k.peserta} />
          </div>
        ))}

        <div className="grid-dua">
          <div className="kartu">
            <h3 style={{ marginTop: 0 }}>Tambah kelompok uji</h3>
            {sekretaris && <button className="btn" onClick={() => setForm({ _jenis: 'kelompok', id: `UK-${Date.now()}`, kode: '', penguji_id: '', target_awal: '30.1', target_akhir: '30.20' })}>+ Kelompok</button>}
          </div>
          <div className="kartu">
            <h3 style={{ marginTop: 0 }}>Evaluasi harian (3 kali)</h3>
            <form onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.target); await aksi(() => api(`/uhq/${id}/evaluasi`, { method: 'POST', body: { hari: Number(f.get('hari')), catatan: f.get('catatan') } })); e.target.reset(); }}>
              <div className="form-grid">
                <Field label="Hari ke"><input className="field" name="hari" type="number" min="1" required /></Field>
                <Field label="Catatan"><input className="field" name="catatan" required /></Field>
              </div>
              <div style={{ marginTop: 10 }}><button className="btn">Simpan evaluasi</button></div>
            </form>
            <div style={{ marginTop: 12 }}>
              {(detail.evaluasi || []).map((v) => <div key={v.id} className="chip" style={{ display: 'block', marginBottom: 6 }}>Hari {v.hari}: {v.catatan}</div>)}
            </div>
          </div>
        </div>

        <div className="kartu tanpa-padding">
          <div style={{ padding: 14 }}><h3 style={{ margin: 0 }}>Rekap hasil</h3></div>
          <Tabel kolom={[
            { judul: 'NIS', data: 'nis' }, { judul: 'Nama', data: 'nama' }, { judul: 'Kelas', data: 'kelas' },
            { judul: 'Pra UHQ', data: 'pra_uhq' }, { judul: 'Nilai UHQ', data: 'nilai_uhq' },
            { judul: 'Proses', data: 'nilai_proses' }, { judul: 'Gabungan', data: 'gabungan' },
            { judul: 'Status', render: (h) => <Badge teks={h.status} warna={h.status === 'Lulus' ? 'hijau' : h.status === 'Ditunda' ? 'kuning' : 'merah'} /> },
          ]} baris={hasil} />
        </div>
      </>}

      {form && <Modal judul={form._jenis === 'uhq' ? 'Buat UHQ' : form._jenis === 'kelompok' ? 'Tambah kelompok uji' : form._jenis === 'peserta' ? 'Tambah peserta' : `Setoran ujian — ${form.nis}`} tutup={() => setForm(null)} lebar>
        {form._jenis === 'uhq' && <div className="form-grid">
          <Field label="ID"><input className="field" value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} /></Field>
          <Field label="Periode"><select className="field" value={form.periode_id} onChange={(e) => setForm({ ...form, periode_id: e.target.value })}>{periode.filter((p) => p.jenis === 'mid').map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}</select></Field>
          <Field label="Nama"><input className="field" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} /></Field>
          <Field label="Mulai"><input className="field" type="date" value={form.tanggal_mulai} onChange={(e) => setForm({ ...form, tanggal_mulai: e.target.value })} /></Field>
          <Field label="Selesai"><input className="field" type="date" value={form.tanggal_selesai} onChange={(e) => setForm({ ...form, tanggal_selesai: e.target.value })} /></Field>
        </div>}
        {form._jenis === 'kelompok' && <div className="form-grid">
          <Field label="ID"><input className="field" value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} /></Field>
          <Field label="Kode"><input className="field" value={form.kode} onChange={(e) => setForm({ ...form, kode: e.target.value })} /></Field>
          <Field label="Target awal (JJ.HH)"><input className="field" value={form.target_awal} onChange={(e) => setForm({ ...form, target_awal: e.target.value })} /></Field>
          <Field label="Target akhir (JJ.HH)"><input className="field" value={form.target_akhir} onChange={(e) => setForm({ ...form, target_akhir: e.target.value })} /></Field>
        </div>}
        {form._jenis === 'peserta' && <div className="form-grid">
          <Field label="NIS"><input className="field" value={form.nis} onChange={(e) => setForm({ ...form, nis: e.target.value })} /></Field>
          <Field label="Target awal"><input className="field" value={form.target_awal} onChange={(e) => setForm({ ...form, target_awal: e.target.value })} /></Field>
          <Field label="Target akhir"><input className="field" value={form.target_akhir} onChange={(e) => setForm({ ...form, target_akhir: e.target.value })} /></Field>
          <Field label="Pra UHQ (kosong = otomatis)"><select className="field" value={form.pra_uhq} onChange={(e) => setForm({ ...form, pra_uhq: e.target.value })}><option value="">Otomatis</option><option>Selesai</option><option>Belum Rolling</option><option>Belum Target</option></select></Field>
          <Field label="Udzur"><select className="field" value={form.udzur ? '1' : '0'} onChange={(e) => setForm({ ...form, udzur: e.target.value === '1' })}><option value="0">Tidak</option><option value="1">Ya</option></select></Field>
        </div>}
        {form._jenis === 'setoran' && <div className="form-grid">
          <Field label="Sesi"><select className="field" value={form.sesi} onChange={(e) => setForm({ ...form, sesi: e.target.value })}><option>P</option><option>S</option><option>M</option></select></Field>
          <Field label="Jenis"><select className="field" value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value })}><option>Ujian</option><option>Lain</option></select></Field>
          {['a','b','c'].map((k) => <Field key={k} label={`Nilai ${k.toUpperCase()}`}><select className="field" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })}><option>A</option><option>B</option><option>C</option></select></Field>)}
          <Field label="Halaman dari"><input className="field" type="number" value={form.halaman_dari} onChange={(e) => setForm({ ...form, halaman_dari: e.target.value })} /></Field>
          <Field label="Halaman sampai"><input className="field" type="number" value={form.halaman_sampai} onChange={(e) => setForm({ ...form, halaman_sampai: e.target.value })} /></Field>
        </div>}
        <div className="kaki-modal"><button className="btn sekunder" onClick={() => setForm(null)}>Batal</button><button className="btn" onClick={simpan}>Simpan</button></div>
      </Modal>}
    </>
  );
}
