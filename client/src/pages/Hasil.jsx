import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Modal, Field, Tabel, Badge, Pesan, Stat } from '../components/ui.jsx';

const statusNarasi = (s) => ({ draft: '', disunting: 'kuning', disetujui: 'hijau', dicetak: 'biru' }[s] || '');

/* =============================== Hasil ================================ */
export function HasilPage({ user }) {
  const [periode, setPeriode] = useState([]);
  const [ref, setRef] = useState('');
  const [data, setData] = useState([]);
  const [terbit, setTerbit] = useState([]);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');
  const [pesan, setPesan] = useState('');
  const [cetak, setCetak] = useState(null);
  const admin = user.peran.includes('admin') || user.peran.includes('super_admin');
  const sekretaris = user.peran.includes('sekretaris') || admin;

  useEffect(() => { api('/periode').then((p) => { setPeriode(p); setRef((s) => s || p[0]?.id || ''); }); }, []);
  const muat = () => Promise.all([api(`/hasil?ref=${ref}`), api('/hasil/raport/status')]).then(([d, t]) => { setData(d); setTerbit(t); }).catch((e) => setErr(e.message));
  useEffect(() => { if (ref) muat(); }, [ref]);

  async function aksi(fn) { try { const r = await fn(); if (r?.pesan) setPesan(r.pesan); muat(); } catch (e) { setErr(e.message); } }

  async function simpanNarasi() {
    try { await api(`/hasil/${form.id}/narasi`, { method: 'PUT', body: { narasi_e: form.narasi_e, narasi_f: form.narasi_f } }); setForm(null); muat(); }
    catch (e) { setErr(e.message); }
  }

  const p = periode.find((x) => x.id === ref);
  const r = terbit.find((x) => x.ref === ref);

  return (
    <>
      <div className="kepala-halaman">
        <div><h2>Hasil Periode & Raport</h2><p>Nilai Proses dihitung dari data harian; aturan dibekukan per periode.</p></div>
        <select className="field" style={{ width: 220 }} value={ref} onChange={(e) => setRef(e.target.value)}>{periode.map((x) => <option key={x.id} value={x.id}>{x.nama} — {x.status}</option>)}</select>
      </div>
      <Pesan teks={err} /><Pesan teks={pesan} jenis="info" />
      <div className="stat-grid">
        <Stat label="Santri" nilai={data.length} />
        <Stat label="Narasi disetujui" nilai={data.filter((d) => d.status_narasi === 'disetujui').length} />
        <Stat label="Raport terbit" nilai={r ? r.tanggal_terbit : 'Belum'} />
        <Stat label="Pengesahan" nilai={r?.disahkan_at ? r.disahkan_oleh : 'Belum'} />
      </div>
      <div className="baris-aksi" style={{ marginBottom: 14 }}>
        {sekretaris && <button className="btn" onClick={() => aksi(() => api('/hasil/hitung', { method: 'POST', body: { periode_id: ref } }).then((x) => { setPesan(`${x.dihitung} santri dihitung.`); return x; }))}>Hitung hasil</button>}
        {admin && <button className="btn aksen" onClick={() => aksi(() => api('/hasil/raport/terbitkan', { method: 'POST', body: { jenis: p?.jenis || 'mid', ref } }))}>Terbitkan raport</button>}
        {(admin || user.peran.some((x) => x.startsWith('mudir'))) && <button className="btn sekunder" onClick={() => aksi(() => api('/hasil/raport/sahkan', { method: 'POST', body: { jenis: p?.jenis || 'mid', ref } }))}>Sahkan</button>}
        {sekretaris && <button className="btn sekunder" onClick={() => setCetak({ nis: [] })}>Cetak / tandai cetak</button>}
      </div>

      <div className="kartu tanpa-padding">
        <Tabel kolom={[
          { judul: 'NIS', data: 'nis' }, { judul: 'Nama', data: 'nama' }, { judul: 'Kelompok', data: 'kode_kelompok' },
          { judul: 'Ziyadah', data: 'ziyadah', angka: true }, { judul: 'Target', data: 'target', angka: true },
          { judul: 'Capaian %', render: (d) => Math.round(d.persen_capaian) },
          { judul: 'Proses', render: (d) => d.nilai_proses ?? '—' },
          { judul: 'Predikat', render: (d) => <Badge teks={d.predikat} warna="biru" /> },
          { judul: 'UHQ', data: 'nilai_uhq' }, { judul: 'Gabungan', data: 'nilai_gabungan' },
          { judul: 'Status', render: (d) => <Badge teks={d.status_capai} warna={d.status_capai === 'Tercapai' || d.status_capai === 'Terlampaui' ? 'hijau' : d.status_capai === 'Hampir' ? 'kuning' : 'merah'} /> },
          { judul: 'Narasi', render: (d) => <Badge teks={d.status_narasi} warna={statusNarasi(d.status_narasi)} /> },
          { judul: 'No. dokumen', data: 'no_dokumen' },
          { judul: 'Aksi', render: (d) => sekretaris ? <div className="baris-aksi">
            <button className="btn sekunder kecil" onClick={() => setForm({ ...d })}>Narasi</button>
            {admin && d.status_narasi !== 'disetujui' && d.status_narasi !== 'dicetak' && <button className="btn kecil" onClick={() => aksi(() => api(`/hasil/${d.id}/setujui`, { method: 'POST', body: {} }))}>Setujui</button>}
            {admin && ['disetujui','dicetak'].includes(d.status_narasi) && <button className="btn bahaya kecil" onClick={() => { const alasan = window.prompt('Alasan pembatalan:'); if (alasan) aksi(() => api(`/hasil/${d.id}/batalkan`, { method: 'POST', body: { alasan } })); }}>Batalkan</button>}
          </div> : '—' },
        ]} baris={data} />
      </div>

      {form && <Modal judul={`Narasi — ${form.nama}`} tutup={() => setForm(null)} lebar>
        <div className="form-grid satu">
          <Field label="Bagian E — Capaian (maks 1.400 karakter)"><textarea className="field" style={{ minHeight: 150 }} value={form.narasi_e || ''} onChange={(e) => setForm({ ...form, narasi_e: e.target.value })} /></Field>
          <Field label="Bagian F — Rencana (maks 900 karakter)"><textarea className="field" style={{ minHeight: 110 }} value={form.narasi_f || ''} onChange={(e) => setForm({ ...form, narasi_f: e.target.value })} /></Field>
        </div>
        <p className="mutlah">Narasi ditulis bergaya "Ananda", tanpa nama santri dan tanpa keterangan kesehatan.</p>
        <div className="kaki-modal"><button className="btn sekunder" onClick={() => setForm(null)}>Batal</button><button className="btn" onClick={simpanNarasi}>Simpan narasi</button></div>
      </Modal>}

      {cetak && <Modal judul="Tandai cetak" tutup={() => setCetak(null)} lebar>
        <p className="mutlah">Pilih maksimal 60 santri per kelompok.</p>
        <div style={{ maxHeight: 340, overflow: 'auto' }}>
          {data.map((d) => <label key={d.id} className="chip" style={{ display: 'flex', margin: '4px 0' }}>
            <input type="checkbox" checked={cetak.nis.includes(d.nis)} onChange={(e) => setCetak({ nis: e.target.checked ? [...cetak.nis, d.nis] : cetak.nis.filter((n) => n !== d.nis) })} />
            {d.nis} — {d.nama}
          </label>)}
        </div>
        <div className="kaki-modal"><button className="btn sekunder" onClick={() => setCetak(null)}>Batal</button>
          <button className="btn" onClick={async () => { try { const x = await api('/hasil/raport/cetak', { method: 'POST', body: { jenis: p?.jenis || 'mid', ref, nis: cetak.nis } }); setPesan(`${x.dicetak} ditandai cetak.`); setCetak(null); muat(); } catch (e) { setErr(e.message); } }}>Tandai cetak</button></div>
      </Modal>}
    </>
  );
}

/* ============================== Evaluasi ============================== */
function GrafikGaris({ titik }) {
  if (!titik.length) return <div className="kosong">Belum ada data setoran.</div>;
  const w = 620, h = 180, pad = 30;
  const maks = Math.max(...titik.map((t) => t.ziyadah), 1);
  const x = (i) => pad + (i / Math.max(titik.length - 1, 1)) * (w - 2 * pad);
  const y = (v) => h - pad - (v / maks) * (h - 2 * pad);
  const path = titik.map((t, i) => `${i ? 'L' : 'M'}${x(i)},${y(t.ziyadah)}`).join(' ');
  return <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto' }} role="img" aria-label="Tren ziyadah per bulan">
    <line x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} stroke="var(--garis)" />
    <line x1={pad} y1={pad} x2={pad} y2={h - pad} stroke="var(--garis)" />
    <path d={path} fill="none" stroke="var(--utama)" strokeWidth="2.5" />
    {titik.map((t, i) => <g key={t.bulan}><circle cx={x(i)} cy={y(t.ziyadah)} r="3.5" fill="var(--utama)" />
      <text x={x(i)} y={h - 8} fontSize="10" textAnchor="middle" fill="var(--teks-2)">{t.bulan}</text></g>)}
  </svg>;
}

function GrafikBatang({ dimensi }) {
  if (!dimensi) return <div className="kosong">Belum ada hasil yang dihitung.</div>;
  const pasangan = Object.entries(dimensi).filter(([k]) => k !== 'tanpa');
  return <div>{pasangan.map(([k, v]) => <div key={k} style={{ marginBottom: 10 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}><span>{k}</span><strong>{v ?? 'tanpa'}</strong></div>
    <div style={{ background: 'var(--bg-3)', borderRadius: 6, height: 9, overflow: 'hidden' }}>
      <div style={{ width: `${((v || 0) / 9.9) * 100}%`, height: '100%', background: 'var(--utama)' }} />
    </div>
  </div>)}</div>;
}

export function EvaluasiPage() {
  const [santri, setSantri] = useState([]);
  const [periode, setPeriode] = useState([]);
  const [nis, setNis] = useState('');
  const [ref, setRef] = useState('');
  const [data, setData] = useState(null);
  useEffect(() => { Promise.all([api('/santri'), api('/periode')]).then(([s, p]) => { setSantri(s); setNis((x) => x || s[0]?.nis || ''); setPeriode(p); setRef((x) => x || p[0]?.id || ''); }); }, []);
  useEffect(() => { if (nis && ref) api(`/hasil/evaluasi?nis=${nis}&periode_id=${ref}`).then(setData).catch(() => {}); }, [nis, ref]);
  return (
    <>
      <div className="kepala-halaman"><div><h2>Evaluasi</h2><p>Grafik SVG tanpa pustaka luar. Skor Berjalan hanya indikatif dan tidak dicetak.</p></div>
        <div className="baris-aksi">
          <select className="field" style={{ width: 200 }} value={nis} onChange={(e) => setNis(e.target.value)}>{santri.map((s) => <option key={s.nis} value={s.nis}>{s.nis} — {s.nama}</option>)}</select>
          <select className="field" style={{ width: 180 }} value={ref} onChange={(e) => setRef(e.target.value)}>{periode.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}</select>
        </div>
      </div>
      <div className="grid-dua">
        <div className="kartu"><h3 style={{ marginTop: 0 }}>Tren Skor Berjalan per bulan</h3><GrafikGaris titik={data?.tren || []} /></div>
        <div className="kartu"><h3 style={{ marginTop: 0 }}>Lima dimensi</h3><GrafikBatang dimensi={data?.dimensi} />{data?.dimensi?.tanpa && <p className="mutlah">Tanpa data: {data.dimensi.tanpa}</p>}</div>
      </div>
      <div className="kartu">
        <h3 style={{ marginTop: 0 }}>Strip kehadiran</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
          {(data?.kehadiran || []).flatMap((k) => [k.hadir_pagi, k.hadir_sore]).map((kode, i) => <span key={i} title={kode} style={{ width: 12, height: 12, borderRadius: 2, background: kode === 'A' ? 'var(--bahaya)' : kode === 'H' ? 'var(--baik)' : 'var(--aksen)' }} />)}
        </div>
        <p className="mutlah" style={{ marginTop: 8 }}>Hijau = Hadir/Izin/Sakit · Merah = Alpha</p>
      </div>
      <div className="grid-dua">
        <div className="kartu"><h3 style={{ marginTop: 0 }}>Distribusi predikat</h3>
          <Tabel kolom={[{ judul: 'Predikat', data: 'predikat' }, { judul: 'Jumlah', data: 'n', angka: true }]} baris={data?.predikat || []} />
        </div>
        <div className="kartu"><h3 style={{ marginTop: 0 }}>Perlu perhatian</h3>
          <Tabel kolom={[{ judul: 'NIS', data: 'nis' }, { judul: 'Nama', data: 'nama' }, { judul: 'Proses', data: 'nilai_proses' }, { judul: 'Predikat', data: 'predikat' }]} baris={data?.perluPerhatian || []} />
        </div>
      </div>
    </>
  );
}
