import React, { useEffect, useState } from 'react';

/** Notifikasi ringan di bawah layar — dipakai semua tombol aksi. */
export function toast(pesan, jenis = 'info') {
  const lama = document.getElementById('ktf-toast');
  if (lama) lama.remove();
  const el = document.createElement('div');
  el.id = 'ktf-toast';
  el.className = `ktf-toast ${jenis}`;
  el.textContent = pesan;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

export function Modal({ judul, anak, children, tutup, lebar = false }) {
  const isi = children ?? anak;
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && tutup();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [tutup]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && tutup()}>
      <div className={`modal ${lebar ? 'lebar' : ''}`}>
        <h3>{judul}</h3>
        {isi}
      </div>
    </div>
  );
}

export function Field({ label, children, hint }) {
  return (
    <div>
      {label && <label className="label">{label}</label>}
      {children}
      {hint && <div className="mutlah" style={{ marginTop: 4 }}>{hint}</div>}
    </div>
  );
}

export function Tabel({ kolom, baris, kosong = 'Belum ada data.', cari = true, labelCari = 'Cari di tabel', filter = null, perHalaman = 10 }) {
  const [q, setQ] = useState('');
  const [nilaiFilter, setNilaiFilter] = useState('');
  const [urutan, setUrutan] = useState({ kunci: null, arah: 1 });
  const [hal, setHal] = useState(1);

  let data = Array.isArray(baris) ? baris : [];
  if (q.trim()) {
    const s = q.trim().toLowerCase();
    data = data.filter((r) => JSON.stringify(r).toLowerCase().includes(s));
  }
  if (filter?.key && nilaiFilter) {
    data = data.filter((r) => String(r[filter.key] ?? '') === nilaiFilter);
  }
  if (urutan.kunci) {
    const k = urutan.kunci;
    data = [...data].sort((a, b) => {
      const va = a[k], vb = b[k];
      const ca = typeof va === 'object' ? JSON.stringify(va) : va;
      const cb = typeof vb === 'object' ? JSON.stringify(vb) : vb;
      if (ca === cb) return 0;
      if (ca === null || ca === undefined) return 1;
      if (cb === null || cb === undefined) return -1;
      const na = Number(ca), nb = Number(cb);
      const hasil = !Number.isNaN(na) && !Number.isNaN(nb) ? na - nb : String(ca).localeCompare(String(cb), 'id');
      return hasil * urutan.arah;
    });
  }

  // reset halaman saat data/filter berubah
  const totalHal = Math.max(1, Math.ceil(data.length / perHalaman));
  if (hal > totalHal) setHal(totalHal);
  const awal = (hal - 1) * perHalaman;
  const tampil = data.slice(awal, awal + perHalaman);

  function klikUrut(k) {
    const kunci = k.sortKey || k.data;
    if (!kunci) return;
    setUrutan((u) => u.kunci === kunci ? { kunci, arah: -u.arah } : { kunci, arah: 1 });
  }

  return (
    <div>
      {cari && <div className="tabel-filter">
        <div className="tabel-filter-field">
          <label className="label">{labelCari}</label>
          <div className="tabel-filter-input">
            <span aria-hidden="true">⌕</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="cari..." aria-label={labelCari} />
            {q && <button type="button" onClick={() => setQ('')} aria-label="Hapus pencarian">×</button>}
          </div>
        </div>
        {filter && <div className="tabel-filter-field">
          <label className="label">{filter.label}</label>
          <select className="field" value={nilaiFilter} onChange={(e) => setNilaiFilter(e.target.value)}>
            <option value="">Semua</option>
            {filter.options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>}
      </div>}
      <div className="tabel-wrap">
        <table className="tabel">
          <thead><tr>{kolom.map((k, i) => {
            const kunci = k.sortKey || k.data;
            const aktif = urutan.kunci === kunci;
            const label = typeof k === "string" ? k : (k.judul ?? "");
            return <th key={i}>
              {kunci ? <button type="button" className="tabel-urut" onClick={() => klikUrut(k)}>
                {label}{aktif ? (urutan.arah === 1 ? " ↑" : " ↓") : " ↕"}
              </button> : label}
            </th>;
          })}</tr></thead>
          <tbody>
            {tampil.map((r, i) => (
              <tr key={r.id ?? r.nis ?? r.id_periode ?? i}>
                {kolom.map((k, j) => <td key={j} className={k.angka ? 'angka' : ''}>{k.render ? k.render(r) : r[k.data] ?? '—'}</td>)}
              </tr>
            ))}
            {!data.length && <tr><td colSpan={kolom.length} className="kosong">{q ? 'Tidak ada hasil pencarian.' : kosong}</td></tr>}
          </tbody>
        </table>
      </div>
      {data.length > perHalaman && (
        <div className="tabel-paginasi" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 14, marginBottom: 4, padding: '12px 14px 6px', flexWrap: 'wrap' }}>
          <span className="mutlah">Menampilkan {awal + 1}–{Math.min(awal + perHalaman, data.length)} dari {data.length} baris</span>
          <div className="baris-aksi">
            <button className="btn sekunder kecil" disabled={hal <= 1} onClick={() => setHal((h) => Math.max(1, h - 1))}>‹ Sebelumnya</button>
            {Array.from({ length: totalHal }, (_, i) => i + 1).filter((p) => p === 1 || p === totalHal || Math.abs(p - hal) <= 1).map((p, idx, arr) => (
              <React.Fragment key={p}>
                {idx > 0 && arr[idx - 1] !== p - 1 && <span className="mutlah">…</span>}
                <button className={`btn kecil ${p === hal ? '' : 'sekunder'}`} onClick={() => setHal(p)}>{p}</button>
              </React.Fragment>
            ))}
            <button className="btn sekunder kecil" disabled={hal >= totalHal} onClick={() => setHal((h) => Math.min(totalHal, h + 1))}>Berikutnya ›</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Badge({ teks, warna = '' }) {
  return <span className={`badge ${warna}`}>{teks ?? '—'}</span>;
}

export function Pesan({ teks, jenis = 'galat' }) {
  if (!teks) return null;
  return <div className={`pesan ${jenis}`}>{teks}</div>;
}

export function Konfirmasi({ pesan, ya, tutup }) {
  return (
    <Modal judul="Konfirmasi" tutup={tutup}>
      <p>{pesan}</p>
      <div className="kaki-modal">
        <button className="btn sekunder" onClick={tutup}>Batal</button>
        <button className="btn bahaya" onClick={ya}>Ya, lanjutkan</button>
      </div>
    </Modal>
  );
}

export function Stat({ label, nilai }) {
  return <div className="stat"><div className="label">{label}</div><div className="nilai">{nilai ?? '—'}</div></div>;
}

export function PemisahCsv({ onData, label = 'Pilih berkas CSV' }) {
  return (
    <input className="field" type="file" accept=".csv,text/csv" onChange={async (e) => {
      const f = e.target.files?.[0];
      if (f) onData(await f.text());
    }} aria-label={label} />
  );
}
