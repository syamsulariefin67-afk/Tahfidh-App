import React, { useEffect, useRef, useState } from 'react';
import { api, unduhCsv } from '../api.js';
import { Modal, Field, Tabel, Badge, Pesan, Konfirmasi, toast } from '../components/ui.jsx';

const hariIni = () => new Date().toISOString().slice(0, 10);
function juzKeHal(juz, hal) {
  const j = Number(juz), h = Number(hal);
  if (j === 30) return 1 + (Math.min(Math.max(h, 1), 20) - 1);
  if (j >= 1 && j <= 29) return 21 + (j - 1) * 20 + (Math.min(Math.max(h, 1), 20) - 1);
  return null;
}
function parseJuzHal(teks) {
  const m = String(teks || '').trim().match(/^(\d{1,2})[./](\d{1,2})$/);
  if (!m) return null;
  return juzKeHal(m[1], m[2]);
}
function halKeJuzStr(k) {
  if (k === null || k === undefined || k === '' || k === 'â€”' || Number(k) === 0) return 'â€”';
  const n = Math.min(Math.max(Math.round(Number(k)), 1), 604);
  let juz, hal;
  if (n <= 20) { juz = 30; hal = n; }
  else {
    const rest = n - 20;
    juz = Math.floor((rest - 1) / 20) + 1;
    hal = ((rest - 1) % 20) + 1;
    if (juz > 29) { juz = 29; hal = 20; }
  }
  return `${juz}.${String(hal).padStart(2, '0')}`;
}
const warnaStatus = (s) => ({ terbuka: 'kuning', terkunci: 'biru', disetujui: 'hijau' }[s] || '');
const NILAI_ROLING = [
  { value: 'Baik Sekali', label: 'Baik Sekali (9.9)' },
  { value: 'Baik', label: 'Baik (8)' },
  { value: 'Cukup', label: 'Cukup (6)' },
  { value: 'Kurang', label: 'Kurang (4)' },
  { value: 'Kurang Sekali', label: 'Kurang Sekali (2)' },
];

function geserTanggal(tanggal, delta) {
  const d = tanggal ? new Date(`${tanggal}T00:00:00`) : new Date();
  d.setDate(d.getDate() + delta);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatTanggalPanjang(tanggal) {
  if (!tanggal) return 'â€” pilih tanggal â€”';
  const d = new Date(`${tanggal}T00:00:00`);
  if (Number.isNaN(d.getTime())) return 'â€” pilih tanggal â€”';
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function TanggalNav({ value, onChange }) {
  const ref = useRef(null);
  const buka = () => {
    const el = ref.current;
    if (el && typeof el.showPicker === 'function') {
      try { el.showPicker(); } catch (e) { /* biarkan perilaku bawaan */ }
    }
  };
  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      <button type="button" className="btn sekunder kecil" title="Hari sebelumnya" aria-label="Hari sebelumnya" onClick={() => onChange(geserTanggal(value, -1))}>â€¹</button>
      <div style={{ position: 'relative', flex: 1, minWidth: 0 }} onClick={buka}>
        <input ref={ref} className="field" type="date" value={value} onChange={(e) => onChange(e.target.value)} style={{ width: '100%', color: 'transparent', caretColor: 'transparent' }} />
        <span style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', maxWidth: 'calc(100% - 42px)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', pointerEvents: 'none' }}>{formatTanggalPanjang(value)}</span>
      </div>
      <button type="button" className="btn sekunder kecil" title="Hari berikutnya" aria-label="Hari berikutnya" onClick={() => onChange(geserTanggal(value, 1))}>â€º</button>
      <button type="button" className="btn kecil" title="Pilih hari ini" onClick={() => onChange(hariIni())}>Hari ini</button>
    </div>
  );
}

/* =============================== Periode ============================== */
const HARI_ID = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN_ID = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const fmtTgl = (s) => { if (!s) return 'â€”'; const d = new Date(`${s}T00:00:00`); return Number.isNaN(d.getTime()) ? s : `${d.getDate()} ${BULAN_ID[d.getMonth()]} ${d.getFullYear()}`; };
const sesiKalimat = (k) => k.efektif ? (Number(k.sesi) === 1 || (k.sesi_pagi && !k.sesi_sore) ? 'Efektif pagi saja' : 'Efektif') : `Tidak efektif${k.keterangan || k.alasan ? ' ' + (k.keterangan || k.alasan) : ''}`;

export function PeriodePage({ user }) {
  const [data, setData] = useState([]);
  const [kalender, setKalender] = useState([]);
  const [kel, setKel] = useState([]);
  const [ditutup, setDitutup] = useState({});
  const [bulanKal, setBulanKal] = useState(() => hariIni().slice(0, 7));
  const [ubahKal, setUbahKal] = useState(null);
  const [err, setErr] = useState('');
  const admin = user.peran.includes('admin') || user.peran.includes('super_admin');

  const muat = () => api('/periode').then(setData).catch((e) => setErr(e.message));
  const muatKalender = () => api('/periode/kalender/list').then(setKalender).catch(() => {});
  useEffect(() => { muat(); muatKalender(); api('/master/kelompok').then(setKel).catch(() => {}); }, []);

  const mids = data.filter((p) => p.jenis === 'mid').sort((a, b) => a.urutan - b.urutan);
  const tahunAjaran = mids[0]?.tahun_ajaran || '';
  const totalKel = kel.filter((k) => k.aktif).length;

  async function muatDitutup() {
    const entri = await Promise.all(mids.map((p) => api(`/periode/${p.id}/detail`).then((d) => [p.id, d]).catch(() => [p.id, null])));
    const map = {};
    for (const [id, d] of entri) map[id] = d;
    setDitutup(map);
  }
  useEffect(() => { if (mids.length) muatDitutup(); }, [data]);

  const kalenderBulan = (() => {
    const [y, m] = bulanKal.split('-').map(Number);
    const dari = `${bulanKal}-01`; const sampai = new Date(y, m, 0).toISOString().slice(0, 10);
    return kalender.filter((k) => k.tanggal >= dari && k.tanggal <= sampai);
  })();
  const hariEfektif = kalender.filter((k) => k.efektif).length;
  const rentangKal = kalender.length ? `${fmtTgl(kalender[0].tanggal)} s.d. ${fmtTgl(kalender[kalender.length - 1].tanggal)}` : '';

  async function simpanMid(p, patch) {
    try { await api(`/periode/${p.id}`, { method: 'PUT', body: { ...p, ...patch } }); await muat(); await muatKalender(); }
    catch (e) { setErr(e.message); }
  }
  async function aksi(p, aksi, alasan = null) {
    try { await api(`/periode/${p.id}/${aksi}`, { method: 'POST', body: { alasan } }); await muat(); await muatKalender(); }
    catch (e) { setErr(e.message); }
  }
  async function kalenderUbah(action, extra = {}) {
    try { await api(`/periode/kalender/${ubahKal.tanggal}/ubah`, { method: 'POST', body: { action, keterangan: ubahKal.keterangan, ...extra } }); setUbahKal(null); await muatKalender(); }
    catch (e) { setErr(e.message); }
  }
  function geserBulan(n) { const [y, m] = bulanKal.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); setBulanKal(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); }

  return (
    <>
      <div className="kepala-halaman"><div><h2>Periode & Kalender</h2><p>Empat Mid per tahun ajaran; kalender efektif dibangkitkan otomatis.</p></div></div>
      <Pesan teks={err} />
      <div className="pesan info" style={{ marginBottom: 12 }}>
        Tahun ajaran {tahunAjaran || 'â€”'}. Satu tahun terdiri dari empat Mid; Semester 1 = Mid 1 + 2, Semester 2 = Mid 3 + 4.
        <br />Mid 1 dimulai pada tanggal yang Anda isi. Mid berikutnya otomatis dimulai sehari setelah UHQ Mid sebelumnya selesai, dan setiap Mid berakhir pada hari UHQ-nya selesai. Hari UHQ, hari Jumat, dan hari libur bukan hari efektif. Hari Kamis hanya satu sesi (pagi); sesi sebuah tanggal dapat diubah di kalender. Setoran di luar periode atau di hari tidak efektif ditolak.
      </div>

      <div className="grid-dua">
        {mids.map((p, i) => (
          <div className="kartu" key={p.id}>
            <h3 style={{ marginTop: 0 }}>{p.nama} <span className="mutlah">Â· {i < 2 ? 'Semester 1' : 'Semester 2'}</span></h3>
            <Badge teks={p.status === 'rencana' ? 'belum diatur' : p.status} warna={warnaStatus(p.status)} />
            <div className="form-grid" style={{ marginTop: 10 }}>
              <Field label={i === 0 ? 'Mulai' : `Mulai${p.tanggal_mulai ? '' : `: sehari setelah UHQ ${mids[i - 1]?.nama || `Mid ${i}`}`}`}><input className="field" type="date" key={'mulai' + p.id + p.tanggal_mulai} defaultValue={p.tanggal_mulai || ''} disabled={!admin} onBlur={(e) => e.target.value !== p.tanggal_mulai && simpanMid(p, { tanggal_mulai: e.target.value })} /></Field>
              <Field label="UHQ selesai (akhir Mid)"><input className="field" type="date" key={'selesai' + p.id + p.tanggal_selesai} defaultValue={p.tanggal_selesai || ''} disabled={!admin} onBlur={(e) => e.target.value !== p.tanggal_selesai && simpanMid(p, { tanggal_selesai: e.target.value })} /></Field>
            </div>
            <div className="mutlah" style={{ margin: '8px 0' }}>Kelompok ditutup: {(ditutup[p.id]?.sesi ? Object.values(ditutup[p.id].sesi).reduce((a, b) => a + b, 0) : 0)} dari {totalKel}</div>
            {admin && <div className="baris-aksi">
              <button className="btn kecil" onClick={() => simpanMid(p, {})}>Simpan {p.nama}</button>
              {p.status === 'terbuka' && <button className="btn kecil" onClick={() => aksi(p, 'kunci')}>Kunci</button>}
              {p.status === 'terkunci' && <><button className="btn aksen kecil" onClick={() => { const a = window.prompt('Alasan (wajib):'); if (a) aksi(p, 'buka-kunci', a); }}>Buka</button><button className="btn kecil" onClick={() => aksi(p, 'setujui')}>Setujui</button></>}
              {p.status === 'disetujui' && <button className="btn bahaya kecil" onClick={() => { const a = window.prompt('Alasan (wajib):'); if (a) aksi(p, 'batal-setuju', a); }}>Batal setuju</button>}
            </div>}
          </div>
        ))}
      </div>

      <div className="kartu tanpa-padding" style={{ marginTop: 14 }}>
        <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--garis)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div><h3 style={{ margin: 0 }}>Kalender efektif</h3><div className="mutlah">{hariEfektif} hari efektif{rentangKal ? ` Â· ${rentangKal}` : ''}</div></div>
          {admin && <button className="btn kecil" onClick={async () => { const dari = kalender[0]?.tanggal || hariIni(); const sampai = kalender[kalender.length - 1]?.tanggal || hariIni(); await api('/periode/kalender/bangkitkan', { method: 'POST', body: { dari, sampai, hari_uhq: [] } }); await muatKalender(); }}>Bangkitkan kalender</button>}
        </div>
        <div style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="btn sekunder kecil" onClick={() => geserBulan(-1)}>â€¹</button>
          <strong>{BULAN_ID[Number(bulanKal.split('-')[1]) - 1]} {bulanKal.split('-')[0]}</strong>
          <button className="btn sekunder kecil" onClick={() => geserBulan(1)}>â€º</button>
        </div>
        <div className="tabel-wrap"><table className="tabel"><thead><tr><th>TANGGAL</th><th>STATUS</th><th>MID</th><th>KETERANGAN</th><th></th></tr></thead><tbody>
          {kalenderBulan.map((k) => { const d = new Date(`${k.tanggal}T00:00:00`); const mid = mids.find((p) => p.tanggal_mulai && p.tanggal_selesai && k.tanggal >= p.tanggal_mulai && k.tanggal <= p.tanggal_selesai)?.nama || '-'; return (
            <tr key={k.tanggal}><td>{`${String(d.getDate()).padStart(2, '0')} Â· ${HARI_ID[d.getDay()]}`}</td><td>{sesiKalimat(k)}</td><td>{mid}</td><td>{k.keterangan || k.alasan || ''}</td><td>{admin && <button className="btn sekunder kecil" onClick={() => setUbahKal({ tanggal: k.tanggal, keterangan: k.keterangan || '', sesi: k.sesi ? String(k.sesi) : '', efektif: !!k.efektif })}>Ubah</button>}</td></tr>
          ); })}
        </tbody></table></div>
      </div>

      {ubahKal && <Modal judul={fmtTgl(ubahKal.tanggal)} tutup={() => setUbahKal(null)}>
        <p className="mutlah">Saat ini: {ubahKal.efektif ? 'hari efektif' : 'hari libur'}.</p>
        <div className="form-grid">
          <Field label="Keterangan (opsional)"><input className="field" value={ubahKal.keterangan} onChange={(e) => setUbahKal({ ...ubahKal, keterangan: e.target.value })} /></Field>
          <Field label="Sesi"><select className="field" value={ubahKal.sesi} onChange={(e) => setUbahKal({ ...ubahKal, sesi: e.target.value })}><option value="">Otomatis</option><option value="1">Pagi saja</option><option value="2">Pagi dan sore</option></select></Field>
        </div>
        <div className="kaki-modal"><button className="btn sekunder" onClick={() => setUbahKal(null)}>Batal</button>
          <button className="btn" onClick={() => kalenderUbah('otomatis')}>Otomatis</button>
          <button className="btn" onClick={() => kalenderUbah('efektif', { sesi: ubahKal.sesi ? Number(ubahKal.sesi) : undefined })}>Jadikan efektif</button>
          <button className="btn bahaya" onClick={() => kalenderUbah('libur')}>Jadikan libur</button>
        </div>
      </Modal>}
    </>
  );
}

/* ============================== Setoran =============================== */
// state persisten lintas navigasi (agar halaman Setoran Harian tidak hilang saat pindah menu)
const _setoranState = { kelompokId: '', tanggal: '', sesi: '', baris: null };
const SESI_URUT = ['pagi', 'sore', 'malam'];
const SESI_LABEL = { pagi: 'Pagi', sore: 'Sore', malam: 'Malam' };

export function SetoranPage({ user }) {
  const [kelompok, setKelompok] = useState([]);
  const [kelompokId, setKelompokId] = useState(_setoranState.kelompokId);
  const [tanggal, setTanggal] = useState(_setoranState.tanggal);
  const [sesi, setSesi] = useState(_setoranState.sesi);
  const [baris, setBaris] = useState(_setoranState.baris || []);
  const [menyimpan, setMenyimpan] = useState(null);
  const [err, setErr] = useState('');
  const [pesan, setPesan] = useState('');
  const [detail, setDetail] = useState(null);
  const [awal, setAwal] = useState({});
  const [config, setConfig] = useState(null);
  const [ketersediaan, setKetersediaan] = useState(null);
  useEffect(() => { _setoranState.kelompokId = kelompokId; _setoranState.tanggal = tanggal; _setoranState.sesi = sesi; _setoranState.baris = baris; }, [kelompokId, tanggal, sesi, baris]);

  useEffect(() => {
    api('/master/kelompok').then((k) => setKelompok(k));
    api('/periode/kalender/konfigurasi').then(setConfig).catch(() => {});
  }, []);

  useEffect(() => {
    if (!tanggal) { setKetersediaan(null); return; }
    api(`/periode/kalender/hari/${tanggal}`).then((r) => {
      const k = r.kalender || {};
      setKetersediaan({
        efektif: !!k.efektif,
        pagi: !!Number(k.sesi_pagi), sore: !!Number(k.sesi_sore), malam: !!Number(k.sesi_malam),
        keterangan: k.keterangan || '',
      });
    }).catch(() => setKetersediaan(null));
  }, [tanggal]);

  const katalog = (config?.katalog || SESI_URUT.map((id) => ({ id, nama: SESI_LABEL[id], aktif: 1 })))
    .filter((k) => k.aktif).sort((a, b) => (a.urutan || 0) - (b.urutan || 0));
  const tersedia = (id) => !ketersediaan || !!ketersediaan[id];

  useEffect(() => {
    if (!katalog.length) return;
    if (!sesi || !tersedia(sesi)) {
      const pertama = katalog.find((k) => tersedia(k.id));
      setSesi(pertama ? pertama.id : '');
    }
  }, [katalog.map((k) => k.id).join(','), ketersediaan, sesi]);

  const muat = () => { if (!kelompokId || !tanggal) { setBaris([]); return; } api(`/operasional/setoran?tanggal=${tanggal}&kelompok=${kelompokId}`).then((r) => setBaris(r.santri)).catch((e) => setErr(e.message)); };
  useEffect(() => { muat(); }, [kelompokId, tanggal]);

  function ubah(nis, patch) { setBaris((b) => b.map((x) => x.nis === nis ? { ...x, ...patch } : x)); }
  const hadirField = `hadir_${sesi || 'pagi'}`;
  const belumAwal = kelompokId ? baris.filter((s) => !Number(s.posisi_kini_k) || !Number(s.roling_posisi)) : [];

  async function simpanAwal(s) {
    const a = awal[s.nis] || {};
    const posisiJuz = a.posisi_juz || '';
    const posisiHal = a.posisi_hal || '1';
    const rollingJuz = a.rolling_juz || '';
    const rollingHal = a.rolling_hal || '1';
    const butuhPosisi = !Number(s.posisi_kini_k);
    const butuhRolling = !Number(s.roling_posisi);
    if (butuhPosisi && !posisiJuz) { setErr(`Pilih hafalan akhir (Juz & Halaman) untuk ${s.nama}.`); return; }
    if (butuhRolling && !rollingJuz) { setErr(`Pilih rolling awal (Juz & Halaman) untuk ${s.nama}.`); return; }
    setErr(''); setMenyimpan(s.nis);
    try {
      if (butuhPosisi) {
        const base = juzKeHal(posisiJuz, posisiHal);
        await api(`/santri/${s.nis}`, { method: 'PUT', body: { posisi_awal_k: base, posisi_kini_k: base } });
      }
      if (butuhRolling) {
        const pos = juzKeHal(rollingJuz, rollingHal);
        await api('/operasional/roling', { method: 'POST', body: {
          nis: s.nis, tanggal: tanggal || hariIni(), posisi_dari: pos, posisi_sampai: pos,
          bentuk: 'Maju', hasil: 'Awal', kelancaran: 'A', fashohah: 'A', tajwid: 'A', catatan: 'Data awal',
        } });
      }
      setAwal((m) => { const n = { ...m }; delete n[s.nis]; return n; });
      await muat();
      setPesan(`Data awal ${s.nama} tersimpan.`);
    } catch (e) { setErr(e.message); }
    finally { setMenyimpan(null); }
  }

  async function simpanSatu(s) {
    const mur = String(s.murajaah || '').trim();
    if (mur && !/^\d{1,2}\.\d{2}\s*-\s*\d{1,2}\.\d{2}$/.test(mur)) {
      setErr("Format murajaah harus seperti 1.01 - 1.05 (juz.halaman - juz.halaman)."); return;
    }
    if (!sesi) { setErr("Tidak ada sesi tasmi' pada tanggal ini."); return; }
    setErr(''); setMenyimpan(s.nis);
    try {
      // jika data awal hafalan akhir belum ada, set dulu supaya delta ziyadah menumpuk di atasnya
      if (!s.posisi_kini_k && s.posisi_juz) {
        const base = juzKeHal(s.posisi_juz, s.posisi_hal || 1);
        if (base) {
          try { await api(`/santri/${s.nis}`, { method: 'PUT', body: { posisi_awal_k: base, posisi_kini_k: base } }); } catch (e) { /* abaikan */ }
        }
      }
      await api('/operasional/setoran/satu', { method: 'POST', body: {
        tanggal, kelompok_id: kelompokId, nis: s.nis, sesi,
        hadir: s[hadirField], ziyadah: Number(s.ziyadah || 0), murajaah: mur,
      } });
      // simpan rolling awal jika dipilih
      if (s.rolling_juz) {
        try {
          const pos = juzKeHal(s.rolling_juz, s.rolling_hal || 1);
          await api('/operasional/roling', { method: 'POST', body: {
            nis: s.nis, tanggal: tanggal || hariIni(), posisi_dari: pos, posisi_sampai: pos,
            bentuk: 'Maju', hasil: 'Awal', kelancaran: 'A', fashohah: 'A', tajwid: 'A', catatan: 'Data awal',
          } });
        } catch (e) { setErr(e.message); }
      }
      await muat(); setPesan(`Setoran ${s.nama} (sesi ${SESI_LABEL[sesi] || sesi}) tersimpan.`);
    } catch (e) { setErr(e.message); }
    finally { setMenyimpan(null); }
  }

  async function simpanSemua() {
    setErr(''); setPesan('');
    const salah = baris.find((s) => { const m = String(s.murajaah || '').trim(); return m && !/^\d{1,2}\.\d{2}\s*-\s*\d{1,2}\.\d{2}$/.test(m); });
    if (salah) { setErr(`Format murajaah ${salah.nama} tidak valid. Gunakan format Juz.Hal - Juz.Hal, contoh 1.01 - 1.05.`); return; }
    try {
      const r = await api('/operasional/setoran/simpan', { method: 'POST', body: {
        tanggal, kelompok_id: kelompokId,
        entries: baris.map((s) => ({ nis: s.nis, hadir_pagi: s.hadir_pagi, hadir_sore: s.hadir_sore, ziyadah: Number(s.ziyadah || 0), murajaah: s.murajaah })),
      } });
      setPesan(`${r.tersimpan} setoran berhasil disimpan.`); await muat();
    } catch (e) { setErr(e.message); }
  }

  const ziSesi = (s) => Number(s[`ziyadah_${sesi || 'pagi'}`] || 0);
  const murSesi = (s) => s[`murajaah_${sesi || 'pagi'}`] || '';
  const absenSesi = (s) => Number(s[`absen_${sesi || 'pagi'}`] || 0);
  const baseSesi = (s) => {
    if (!sesi) return Number(s.posisi_kini_k || 0);
    const idx = SESI_URUT.indexOf(sesi);
    const sesudah = SESI_URUT.slice(Math.max(idx, 0)).reduce((a, id) => a + Number(s[`ziyadah_${id}`] || 0), 0);
    const b = Number(s.posisi_kini_k || 0) - sesudah;
    return b > 0 ? b : Number(s.posisi_kini_k || 0);
  };
  const setorSesi = (s) => ziSesi(s) > 0 || String(murSesi(s)).trim() !== '';
  const belumAbsen = (kelompokId && sesi && baris.length > 0) ? baris.filter((s) => absenSesi(s) !== 1) : [];
  const kolom = [
    { judul: 'No.', render: (s) => baris.indexOf(s) + 1 },
    { judul: 'NIS', data: 'nis' }, { judul: 'Nama', data: 'nama' }, { judul: 'Kelas', data: 'kelas' },
    { judul: 'Hafalan akhir', render: (s) => halKeJuzStr(baseSesi(s)) },
    { judul: 'Hafalan baru', render: (s) => { const z = ziSesi(s); return z > 0 ? halKeJuzStr(baseSesi(s) + z) : "-"; } },
    { judul: 'Rolling', render: (s) => s.roling_posisi ? halKeJuzStr(s.roling_posisi) : "-" },
    { judul: "Muraja'ah", render: (s) => murSesi(s) || "-" },
    { judul: 'Status', render: (s) => <Badge teks={setorSesi(s) ? 'Setor' : 'Tidak setor'} warna={setorSesi(s) ? 'hijau' : 'merah'} /> },
    { judul: 'Aksi', render: (s) => <button className="btn kecil" disabled={menyimpan === s.nis} onClick={() => { const z = ziSesi(s); const m = murSesi(s); setDetail({ ...s, ziyadah: z, _savedZi: z, _baseSesi: baseSesi(s), murajaah: m, posisi_juz: '', posisi_hal: '1', rolling_juz: '', rolling_hal: '1' }); }}>{menyimpan === s.nis ? 'Menyimpan...' : 'Input'}</button> },
  ];
  const adaSesi = !ketersediaan || ['pagi', 'sore', 'malam'].some((x) => ketersediaan[x]);

  return (
    <>
      <div className="kepala-halaman"><div><h2>Setoran Harian</h2><p>Sesi mengikuti kalender dan Pengaturan &rarr; Sesi Tasmi'. Pilih tanggal, sesi, dan kelompok; simpan per baris santri.</p></div></div>
      <Pesan teks={err} /><Pesan teks={pesan} jenis="info" />
      <div className="kartu"><div className="form-grid">
        <div><label className="label">Tanggal</label><TanggalNav value={tanggal} onChange={setTanggal} /></div>
        <div><label className="label">Sesi</label><select className="field" value={sesi} onChange={(e) => setSesi(e.target.value)} disabled={!katalog.length}>
          {!katalog.length && <option value="">- tidak ada sesi aktif -</option>}
          {katalog.map((k) => <option key={k.id} value={k.id} disabled={!tersedia(k.id)}>{SESI_LABEL[k.id] || k.nama}{tersedia(k.id) ? '' : ' (tidak ada)'}</option>)}
        </select></div>
        <div><label className="label">Kelompok</label>
          <select className="field" value={kelompokId} onChange={(e) => setKelompokId(e.target.value)}>
            <option value="">- Kelompok -</option>
            {kelompok.map((k) => <option key={k.id} value={k.id}>{k.nama} - {k.nama_muhaffidh || '-'}</option>)}
          </select>
        </div>
      </div></div>
      {tanggal && ketersediaan && !ketersediaan.efektif && (
        <Pesan jenis="peringatan" teks={`Tanggal ${tanggal} tidak efektif${ketersediaan.keterangan ? ` (${ketersediaan.keterangan})` : ''}. Input setoran dinonaktifkan.`} />
      )}
      {tanggal && ketersediaan && ketersediaan.efektif && !adaSesi && (
        <Pesan jenis="peringatan" teks={`Tidak ada sesi tasmi' pada tanggal ${tanggal}. Ubah di Kalender Pendidikan bila perlu.`} />
      )}
      {kelompokId && baris.length > 0 && belumAwal.length > 0 ? (
        <div className="kartu">
          <div className="kepala-halaman" style={{ marginBottom: 12 }}><div><h3 style={{ margin: 0 }}>Data Awal Santri</h3><p className="mutlah" style={{ margin: '4px 0 0' }}>Lengkapi hafalan akhir dan rolling awal semua santri sebelum input setoran harian. ({belumAwal.length} santri belum lengkap)</p></div></div>
          <div className="tabel-wrap"><table className="tabel">
            <thead><tr><th>No.</th><th>NIS</th><th>Nama</th><th>Kelas</th><th>Hafalan Akhir (Juz)</th><th>Halaman</th><th>Rolling Awal (Juz)</th><th>Halaman</th><th>Aksi</th></tr></thead>
            <tbody>{belumAwal.map((s, i) => { const a = awal[s.nis] || {}; return (
              <tr key={s.nis}>
                <td>{i + 1}</td><td>{s.nis}</td><td>{s.nama}</td><td>{s.kelas || '-'}</td>
                <td>{Number(s.posisi_kini_k) ? halKeJuzStr(s.posisi_kini_k) : <select className="field" value={a.posisi_juz || ''} onChange={(e) => setAwal((m) => ({ ...m, [s.nis]: { ...m[s.nis], posisi_juz: e.target.value } }))}><option value="">Pilih juz</option>{Array.from({ length: 30 }, (_, j) => j + 1).map((j) => <option key={j} value={j}>{j}</option>)}</select>}</td>
                <td>{Number(s.posisi_kini_k) ? '-' : <select className="field" value={a.posisi_hal || '1'} onChange={(e) => setAwal((m) => ({ ...m, [s.nis]: { ...m[s.nis], posisi_hal: e.target.value } }))}>{Array.from({ length: 20 }, (_, j) => j + 1).map((h) => <option key={h} value={h}>{h}</option>)}</select>}</td>
                <td>{Number(s.roling_posisi) ? halKeJuzStr(s.roling_posisi) : <select className="field" value={a.rolling_juz || ''} onChange={(e) => setAwal((m) => ({ ...m, [s.nis]: { ...m[s.nis], rolling_juz: e.target.value } }))}><option value="">Pilih juz</option>{Array.from({ length: 30 }, (_, j) => j + 1).map((j) => <option key={j} value={j}>{j}</option>)}</select>}</td>
                <td>{Number(s.roling_posisi) ? '-' : <select className="field" value={a.rolling_hal || '1'} onChange={(e) => setAwal((m) => ({ ...m, [s.nis]: { ...m[s.nis], rolling_hal: e.target.value } }))}>{[1,5,10,15,20].map((h) => <option key={h} value={h}>{String(h).padStart(2,'0')}</option>)}</select>}</td>
                <td><button className="btn kecil" disabled={menyimpan === s.nis} onClick={() => simpanAwal(s)}>{menyimpan === s.nis ? 'Menyimpan...' : 'Simpan'}</button></td>
              </tr>
            ); })}</tbody>
          </table></div>
        </div>
      ) : (
      <div className="kartu tanpa-padding">
        {belumAbsen.length > 0 && (
          <div style={{ padding: 12 }}>
            <Pesan jenis="peringatan" teks={`Peringatan: ${belumAbsen.length} santri belum diisi absensi sesi ${SESI_LABEL[sesi] || sesi}: ${belumAbsen.slice(0, 5).map((s) => s.nama).join(', ')}${belumAbsen.length > 5 ? ', ...' : ''}. Buka Input untuk mengisi kehadiran.`} />
          </div>
        )}
        <Tabel cari={false} kolom={kolom} baris={baris} kosong="Belum ada santri di kelompok ini." />
        {detail && <Modal judul={`Data santri: ${detail.nama} - Sesi ${SESI_LABEL[sesi] || sesi}`} tutup={() => setDetail(null)}>
          <div className="form-grid">
            <div><label className="label">NIS</label><div>{detail.nis}</div></div>
            <div><label className="label">Nama</label><div>{detail.nama}</div></div>
            <div><label className="label">Kelas</label><div>{detail.kelas || "-"}</div></div>
            {detail.posisi_kini_k ? (
              <div><label className="label">Hafalan akhir (tersimpan)</label><div>{halKeJuzStr(detail._baseSesi > 0 ? detail._baseSesi : detail.posisi_kini_k)}</div></div>
            ) : (
              <>
                <div><label className="label">Hafalan akhir - Juz</label><select className="field" value={detail.posisi_juz || ''} onChange={(e) => setDetail({ ...detail, posisi_juz: e.target.value })}><option value="">- pilih juz -</option>{Array.from({ length: 30 }, (_, i) => i + 1).map((j) => <option key={j} value={j}>{j}</option>)}</select></div>
                <div><label className="label">Hafalan akhir - Halaman</label><select className="field" value={detail.posisi_hal || '1'} onChange={(e) => setDetail({ ...detail, posisi_hal: e.target.value })}>{Array.from({ length: 20 }, (_, i) => i + 1).map((h) => <option key={h} value={h}>{h}</option>)}</select></div>
              </>
            )}
            <div><label className="label">Hafalan baru (otomatis)</label><div>{(() => { const z = Number(detail.ziyadah || 0); if (z <= 0) return "-"; const dasar = detail.posisi_kini_k ? Number(detail._baseSesi || 0) : (detail.posisi_juz ? juzKeHal(detail.posisi_juz, detail.posisi_hal || 1) : 0); const baru = dasar + z; return baru > 0 ? halKeJuzStr(baru) : "-"; })()}</div></div>
            <div><label className="label">Rolling terakhir</label><div>{detail.roling_posisi ? halKeJuzStr(detail.roling_posisi) : "-"}</div></div>
            {!detail.roling_posisi && (
              <>
                <div><label className="label">Input rolling awal (Juz)</label><select className="field" value={detail.rolling_juz || ''} onChange={(e) => setDetail({ ...detail, rolling_juz: e.target.value })}><option value="">- pilih juz -</option>{Array.from({ length: 30 }, (_, i) => i + 1).map((j) => <option key={j} value={j}>{j}</option>)}</select></div>
                <div><label className="label">Halaman</label><select className="field" value={detail.rolling_hal || '1'} onChange={(e) => setDetail({ ...detail, rolling_hal: e.target.value })}>{[1, 5, 10, 15, 20].map((h) => <option key={h} value={h}>{String(h).padStart(2, '0')}</option>)}</select></div>
              </>
            )}
            <div><label className="label">Kehadiran ({SESI_LABEL[sesi] || sesi})</label><select className="field" value={detail[hadirField]} onChange={(e) => { ubah(detail.nis, { [hadirField]: e.target.value }); setDetail({ ...detail, [hadirField]: e.target.value }); }}>{['H','A','I','S'].map((k) => <option key={k}>{k}</option>)}</select></div>
            <div><label className="label">Ziyadah (hlm)</label><input className="field" type="number" min="0" value={detail.ziyadah} onChange={(e) => { ubah(detail.nis, { ziyadah: e.target.value }); setDetail({ ...detail, ziyadah: e.target.value }); }} /></div>
            <div><label className="label">Muraja'ah</label><input className="field" value={detail.murajaah || ''} placeholder="1.01 - 1.05" onChange={(e) => { ubah(detail.nis, { murajaah: e.target.value }); setDetail({ ...detail, murajaah: e.target.value }); }} /></div>
          </div>
          <div className="kaki-modal">
            <button className="btn sekunder" onClick={() => setDetail(null)}>Tutup</button>
            <button className="btn" disabled={menyimpan === detail.nis || !sesi} onClick={() => { simpanSatu(detail); setDetail(null); }}>{menyimpan === detail.nis ? 'Menyimpan...' : 'Simpan'}</button>
          </div>
        </Modal>}
      </div>
      )}
    </>
  );
}

/* =============================== Roling =============================== */
function KelompokCari({ value, options, onChange, placeholder }) {
  const [buka, setBuka] = useState(false);
  const [cari, setCari] = useState('');
  const ref = useRef(null);
  const kel = (options || []).find((k) => k.id === value);
  useEffect(() => {
    if (!buka) return;
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setBuka(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [buka]);
  const filtered = (options || []).filter((k) => `${k.nama} ${k.nama_muhaffidh || ''} ${k.jenis || ''}`.toLowerCase().includes(cari.toLowerCase()));
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <input className="field" value={buka ? cari : (kel ? `${kel.nama} Â· ${kel.nama_muhaffidh || 'â€”'}` : '')} placeholder={placeholder || 'Cari kelompok...'} onFocus={() => { setBuka(true); setCari(''); }} onChange={(e) => { setCari(e.target.value); setBuka(true); }} />
      {buka && (
        <div className="kartu" style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20, maxHeight: 240, overflow: 'auto', marginTop: 4, padding: 4 }}>
          <div style={{ padding: '6px 8px', cursor: 'pointer', borderRadius: 6 }} onClick={() => { onChange(''); setBuka(false); setCari(''); }}><span>â€” Kelompok â€”</span></div>
          {filtered.map((k) => (
            <div key={k.id} className="baris-aksi" style={{ padding: '6px 8px', cursor: 'pointer', borderRadius: 6 }} onClick={() => { onChange(k.id); setBuka(false); setCari(''); }}>
              <span>{k.nama}</span><span className="mutlah" style={{ marginLeft: 8 }}>{k.nama_muhaffidh || 'â€”'}</span>
            </div>
          ))}
          {!filtered.length && <div className="mutlah" style={{ padding: 8 }}>Tidak ditemukan.</div>}
        </div>
      )}
    </div>
  );
}

export function RolingPage({ user }) {
  const [kelompok, setKelompok] = useState([]);
  const [kelompokId, setKelompokId] = useState('');
  const [tanggal, setTanggal] = useState(hariIni());
  const [santri, setSantri] = useState([]);
  const [riwayat, setRiwayat] = useState([]);
  const [bulanRiwayat, setBulanRiwayat] = useState([]);
  const [cari, setCari] = useState('');
  const [detail, setDetail] = useState(null);
  const [riwayatSantri, setRiwayatSantri] = useState(null);
  const [menyimpan, setMenyimpan] = useState(null);
  const bisa = user.peran.some((p) => ['muhaffidh', 'mursyid', 'operator', 'sekretaris', 'admin', 'super_admin'].includes(p));

  const bulan = tanggal.slice(0, 7);
  const akhirBulan = (() => { const [y, m] = bulan.split('-').map(Number); return new Date(y, m, 0).toISOString().slice(0, 10); })();

  useEffect(() => { api('/master/kelompok').then((k) => setKelompok(k)); }, []);
  const muat = () => Promise.all([
    api('/santri'),
    api(`/operasional/roling?dari=${tanggal}&sampai=${tanggal}`),
    api(`/operasional/roling?dari=${bulan}-01&sampai=${akhirBulan}`),
  ]).then(([s, r, rb]) => { setSantri(s.filter((x) => x.status === 'Aktif')); setRiwayat(r); setBulanRiwayat(rb); })
    .catch((e) => toast(e.message, 'galat'));
  useEffect(() => { if (tanggal) muat(); }, [tanggal]);

  const kelTerpilih = kelompok.find((k) => k.id === kelompokId);
  const sudahBulanIni = new Set(bulanRiwayat.map((r) => r.nis));
  const baris = (() => {
    const q = cari.trim().toLowerCase();
    const mh = (s) => String(s.nama_muhaffidh || kelompok.find((k) => k.id === s.kelompok_id)?.nama_muhaffidh || '').toLowerCase();
    if (!kelompokId) return [];
    if (q) return santri.filter((s) => String(s.nama || '').toLowerCase().includes(q) || String(s.nis || '').toLowerCase().includes(q) || mh(s).includes(q));
    return santri.filter((s) => s.kelompok_id === kelompokId);
  })();

  function bukaInput(s) {
    const rLulus = bulanRiwayat.find((r) => r.nis === s.nis && r.hasil !== 'Tidak Lulus') || riwayat.find((r) => r.nis === s.nis && r.hasil !== 'Tidak Lulus');
    const acuan = rLulus?.posisi_sampai ?? s.roling_posisi ?? s.posisi_kini_k ?? 0;
    const next = acuan ? Math.min(acuan + 5, 600) : 1;
    let juz = '1', hal = '5';
    if (next <= 20) { juz = '30'; hal = String(next); }
    else { const rest = next - 20; juz = String(Math.floor((rest - 1) / 20) + 1); hal = String(((rest - 1) % 20) + 1); }
    setDetail({
      ...s,
      bentuk: 'Maju', hasil: 'Lulus',
      roling_juz: juz, roling_hal: ['5', '10', '15', '20'].includes(hal) ? hal : '5',
      kelancaran: '', fashohah: '', tajwid: '', catatan: '',
      _acuan: acuan,
    });
  }

  async function bukaRiwayat(s) {
    try {
      const r = await api(`/operasional/roling?nis=${s.nis}`);
      setRiwayatSantri({ ...s, rows: (r || []).slice(0, 8) });
    } catch (e) { toast(e.message, 'galat'); }
  }

  async function simpan() {
    if (!detail) return;
    const v = detail;
    if (!v.roling_juz || !v.roling_hal) return toast('Pilih juz dan halaman roling.', 'galat');
    if (!v.kelancaran || !v.fashohah || !v.tajwid) return toast('Kelancaran, Fashohah, dan Tajwid wajib dipilih.', 'galat');
    const posisiSampai = juzKeHal(v.roling_juz, v.roling_hal);
    const posisiDari = Number(v._acuan || 0) || 1;
    setMenyimpan(v.nis);
    try {
      await api('/operasional/roling', {
        method: 'POST',
        body: {
          nis: v.nis, tanggal,
          posisi_dari: posisiDari, posisi_sampai: posisiSampai,
          bentuk: v.bentuk, hasil: v.hasil,
          kelancaran: v.kelancaran, fashohah: v.fashohah, tajwid: v.tajwid,
          catatan: v.catatan || null,
        },
      });
      setDetail(null);
      await muat();
      toast(`Roling ${v.nama} tersimpan.`);
    } catch (e) { toast(e.message, 'galat'); }
    finally { setMenyimpan(null); }
  }

  const sudah = baris.filter((s) => sudahBulanIni.has(s.nis)).length;
  const belum = baris.length - sudah;

  return (
    <>
      <div className="kepala-halaman"><div><h2>Roling Mursyid</h2><p>Posisi roling maju dari roling terakhir (lulus), beserta nilai Kelancaran, Fashohah, dan Tajwid.</p></div></div>
      <div className="kartu"><div className="form-grid">
        <div><label className="label">Cari santri</label><input className="field" placeholder="Ketik nama santri, NIS, atau nama muhaffidh..." value={cari} onChange={(e) => setCari(e.target.value)} /></div>
        <div><label className="label">Kelompok</label><KelompokCari value={kelompokId} options={kelompok} onChange={setKelompokId} placeholder="Cari kelompok..." /></div>
        <div><label className="label">Tanggal roling</label><TanggalNav value={tanggal} onChange={setTanggal} /></div>
      </div></div>

      <div className="kartu tanpa-padding">
        <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--garis)' }} className="mutlah">Bulan {bulan}: <strong>{sudah}</strong> dari {baris.length} santri sudah diroling, <strong>{belum}</strong> belum.</div>
        <Tabel cari={false} kolom={[
          { judul: 'SANTRI', render: (s) => <div><div>{s.nama}</div><div className="mutlah">{s.nis} Â· {s.program || 'â€”'}</div></div> },
          { judul: 'Muhaffidh', render: (s) => s.nama_muhaffidh || kelompok.find((k) => k.id === s.kelompok_id)?.nama_muhaffidh || 'â€”' },
          { judul: 'POSISI HAFALAN', render: (s) => halKeJuzStr(s.posisi_kini_k) },
          { judul: 'BULAN INI', render: (s) => sudahBulanIni.has(s.nis) ? <Badge teks="sudah" warna="hijau" /> : <Badge teks="belum" warna="kuning" /> },
          { judul: 'ROLING TERAKHIR (LULUS)', render: (s) => s.roling_posisi ? `${halKeJuzStr(s.roling_posisi)}${s.roling_tanggal ? ` Â· ${s.roling_tanggal}` : ''}` : 'belum ada acuan' },
          { judul: '', render: (s) => <div className="baris-aksi"><button className="btn kecil" disabled={!bisa} onClick={() => bukaInput(s)}>Roling</button><button className="btn sekunder kecil" onClick={() => bukaRiwayat(s)}>Riwayat</button></div> },
        ]} baris={baris} kosong="Belum ada santri di kelompok ini." />
      </div>

      {detail && <Modal judul={`Roling Â· ${detail.nama}`} tutup={() => setDetail(null)}>
        <div style={{ marginBottom: 12 }} className="mutlah">{detail.nama} Â· hafalan tercatat: {halKeJuzStr(detail.posisi_kini_k)} Â· tanggal {tanggal}</div>
        {!detail._acuan && <div className="pesan peringatan">Santri ini belum punya acuan roling terakhir (lulus). Pilih posisi roling awal.</div>}
        <div className="form-grid">
          <Field label="Bentuk"><select className="field" value={detail.bentuk} onChange={(e) => setDetail({ ...detail, bentuk: e.target.value })}><option>Maju</option><option>Duduk</option></select></Field>
          <Field label="Hasil"><select className="field" value={detail.hasil} onChange={(e) => setDetail({ ...detail, hasil: e.target.value })}><option>Lulus</option><option>Tidak Lulus</option></select></Field>
          <Field label="Roling sampai juz"><select className="field" value={detail.roling_juz} onChange={(e) => setDetail({ ...detail, roling_juz: e.target.value })}>{Array.from({ length: 30 }, (_, i) => i + 1).map((j) => <option key={j} value={j}>Juz {j}</option>)}</select></Field>
          <Field label="Halaman"><select className="field" value={detail.roling_hal} onChange={(e) => setDetail({ ...detail, roling_hal: e.target.value })}>{[5, 10, 15, 20].map((h) => <option key={h} value={h}>{h}</option>)}</select></Field>
          <Field label="Kelancaran"><select className="field" value={detail.kelancaran} onChange={(e) => setDetail({ ...detail, kelancaran: e.target.value })}><option value="">Pilih nilai...</option><option value="Baik Sekali">Baik Sekali (9.9)</option><option value="Baik">Baik (8)</option><option value="Cukup">Cukup (6)</option><option value="Kurang">Kurang (4)</option><option value="Kurang Sekali">Kurang Sekali (2)</option></select></Field>
          <Field label="Fashohah"><select className="field" value={detail.fashohah} onChange={(e) => setDetail({ ...detail, fashohah: e.target.value })}><option value="">Pilih nilai...</option><option value="Baik Sekali">Baik Sekali (9.9)</option><option value="Baik">Baik (8)</option><option value="Cukup">Cukup (6)</option><option value="Kurang">Kurang (4)</option><option value="Kurang Sekali">Kurang Sekali (2)</option></select></Field>
          <Field label="Tajwid"><select className="field" value={detail.tajwid} onChange={(e) => setDetail({ ...detail, tajwid: e.target.value })}><option value="">Pilih nilai...</option><option value="Baik Sekali">Baik Sekali (9.9)</option><option value="Baik">Baik (8)</option><option value="Cukup">Cukup (6)</option><option value="Kurang">Kurang (4)</option><option value="Kurang Sekali">Kurang Sekali (2)</option></select></Field>
          <div style={{ gridColumn: '1 / -1' }}><label className="label">Catatan (opsional)</label><input className="field" value={detail.catatan || ''} onChange={(e) => setDetail({ ...detail, catatan: e.target.value })} /></div>
        </div>
        <div className="pesan info" style={{ marginTop: 12 }}>Hasil lulus/tidak lulus adalah penilaian mursyid. Roling Tidak Lulus tersimpan tetapi tidak menggeser roling terakhir (lulus).</div>
        <div className="kaki-modal">
          <button className="btn sekunder" onClick={() => setDetail(null)}>Batal</button>
          <button className="btn" disabled={menyimpan === detail.nis} onClick={simpan}>{menyimpan === detail.nis ? 'Menyimpanâ€¦' : 'Simpan'}</button>
        </div>
      </Modal>}

      {riwayatSantri && <Modal judul={`Riwayat roling Â· ${riwayatSantri.nama}`} tutup={() => setRiwayatSantri(null)}>
        {riwayatSantri.rows.length ? <div className="tabel-wrap"><table className="tabel"><thead><tr><th>Tanggal</th><th>Dari</th><th>Sampai</th><th>Bentuk</th><th>Hasil</th><th>K/F/T</th><th>Kualitas</th></tr></thead><tbody>
          {riwayatSantri.rows.map((r) => <tr key={r.id}><td>{r.tanggal}</td><td>{halKeJuzStr(r.posisi_dari)}</td><td>{halKeJuzStr(r.posisi_sampai)}</td><td>{r.bentuk}</td><td>{r.hasil || 'â€”'}</td><td>{r.kelancaran}/{r.fashohah}/{r.tajwid}</td><td>{r.kualitas}</td></tr>)}
        </tbody></table></div> : <p className="mutlah">Belum ada roling tercatat.</p>}
        <p className="mutlah" style={{ marginTop: 8 }}>Menampilkan sampai 8 roling terakhir.</p>
        <div className="kaki-modal"><button className="btn sekunder" onClick={() => setRiwayatSantri(null)}>Tutup</button></div>
      </Modal>}
    </>
  );
}

/* ============================== Target =============================== */
export function TargetRubrikPage({ user }) {
  const [periode, setPeriode] = useState([]);
  const [ref, setRef] = useState('');
  const [target, setTarget] = useState([]);
  const [err, setErr] = useState('');
  const bisa = user.peran.some((p) => ['admin', 'sekretaris', 'super_admin'].includes(p));
  useEffect(() => {
    api('/periode').then((p) => {
      const mid = p.filter((x) => x.jenis === 'mid');
      setPeriode(mid); setRef((s) => s || mid[0]?.id || '');
    }).catch((e) => setErr(e.message));
  }, []);
  const muat = () => api(`/operasional/target?periode_id=${ref}`).then(setTarget).catch((e) => setErr(e.message));
  useEffect(() => { if (ref) muat(); }, [ref]);

  async function simpanTarget(nis, nilai) {
    try {
      await api('/operasional/target', { method: 'PUT', body: { nis, periode_id: ref, target: Number(nilai) } });
      await muat();
    } catch (e) { setErr(e.message); }
  }

  return (
    <>
      <div className="kepala-halaman"><div><h2>Target Santri</h2><p>Target bawaan 10 halaman (Biasa) dan 20 (Takhassus/MAK) per Mid, dapat ditimpa per santri. Untuk rubrik, gunakan menu Rubrik Mid.</p></div>
        <select className="field" style={{ width: 180 }} value={ref} onChange={(e) => setRef(e.target.value)}>{periode.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}</select>
      </div>
      <Pesan teks={err} />
      <div className="baris-aksi" style={{ marginBottom: 14 }}>
        {bisa && <button className="btn sekunder" onClick={async () => { try { await api('/operasional/target/bangkitkan', { method: 'POST', body: { periode_id: ref } }); await muat(); toast('Target bawaan dibangkitkan.'); } catch (e) { setErr(e.message); } }}>Bangkitkan target bawaan</button>}
      </div>
      <div className="kartu tanpa-padding">
        <Tabel kolom={[
          { judul: 'NIS', data: 'nis' }, { judul: 'Nama', data: 'nama' },
          { judul: 'Kelas', data: 'kelas' }, { judul: 'Program', data: 'program' },
          { judul: 'Target (hlm)', data: 'target', angka: true, render: (t) => bisa
            ? <input className="field" style={{ width: 84 }} type="number" min="0" value={t.target} onChange={(e) => simpanTarget(t.nis, e.target.value)} />
            : t.target },
        ]} baris={target} kosong="Belum ada target. Bangkitkan target bawaan lebih dulu." />
      </div>
    </>
  );
}

/* ============================== Rekap BMTK ============================ */
function awalPekan(d = new Date()) {
  const x = new Date(d);
  const day = x.getDay(); // 0 Minggu
  const diff = day === 0 ? -6 : 1 - day; // Senin
  x.setDate(x.getDate() + diff);
  return x.toISOString().slice(0, 10);
}
function akhirPekan(d = new Date()) {
  const a = new Date(awalPekan(d) + 'T00:00:00');
  a.setDate(a.getDate() + 6);
  return a.toISOString().slice(0, 10);
}
function csvAman(v) {
  const s = String(v ?? '');
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function buatCsv(header, rows) {
  const baris = [header, ...rows].map((r) => r.map(csvAman).join(';'));
  return '\uFEFFsep=;\r\n' + baris.join('\r\n');
}

export function RekapBmtkPage() {
  const [dari, setDari] = useState(awalPekan());
  const [sampai, setSampai] = useState(akhirPekan());
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('kurang');
  const [err, setErr] = useState('');
  const [memuat, setMemuat] = useState(false);

  const muat = async (d = dari, s = sampai) => {
    if (!d || !s) return;
    setMemuat(true); setErr('');
    try { setData(await api(`/operasional/rekap-bmtk?dari=${d}&sampai=${s}`)); }
    catch (e) { setErr(e.message); setData(null); }
    finally { setMemuat(false); }
  };
  useEffect(() => { muat(); }, []);

  function preset(jenis) {
    const now = new Date();
    let d, s;
    if (jenis === 'pekan') { d = awalPekan(now); s = akhirPekan(now); }
    else if (jenis === '7hari') { s = hariIni(); const x = new Date(); x.setDate(x.getDate() - 6); d = x.toISOString().slice(0, 10); }
    else if (jenis === 'bulan') { const y = now.getFullYear(), m = String(now.getMonth() + 1).padStart(2, '0'); d = `${y}-${m}-01`; s = new Date(y, now.getMonth() + 1, 0).toISOString().slice(0, 10); }
    else return;
    setDari(d); setSampai(s); muat(d, s);
  }

  function unduhTidakTercapai() {
    const rows = (data?.tidak_tercapai || []).map((r) => [r.nis, r.nama, r.kelas || '', r.program || '', r.muhaffidh || '', r.total_ziyadah, r.target_ziyadah, r.kurang]);
    unduhCsv(`rekap-bmtk-tidak-tercapai-${dari}-sd-${sampai}.csv`, buatCsv(['NIS', 'Nama', 'Kelas', 'Program', 'Muhaffidh', 'Banyak nambah (halaman)', 'Target (halaman)', 'Kekurangan (halaman)'], rows));
  }

  function unduhAbsensi() {
    const rows = (data?.santri || []).map((r) => {
      const total = Number(r.hadir_h || 0) + Number(r.hadir_a || 0) + Number(r.hadir_i || 0) + Number(r.hadir_s || 0);
      return [r.nis, r.nama, r.kelas || '', r.program || '', r.muhaffidh || '', r.hadir_h, r.hadir_a, r.hadir_i, r.hadir_s, total];
    });
    unduhCsv(`rekap-absensi-santri-${dari}-sd-${sampai}.csv`, buatCsv(['NIS', 'Nama', 'Kelas', 'Program', 'Muhaffidh', 'Hadir (H)', 'Alpa (A)', 'Izin (I)', 'Sakit (S)', 'Total Sesi Tercatat'], rows));
  }

  function unduhSemua() {
    const rows = (data?.santri || []).map((r) => [r.nis, r.nama, r.kelas || '', r.program || '', r.muhaffidh || '', r.total_ziyadah, r.target_ziyadah, r.tercapai ? 'Tercapai' : 'Tidak tercapai', r.hadir_h, r.hadir_a, r.hadir_i, r.hadir_s]);
    unduhCsv(`rekap-bmtk-semua-${dari}-sd-${sampai}.csv`, buatCsv(['NIS', 'Nama', 'Kelas', 'Program', 'Muhaffidh', 'Total Ziyadah (halaman)', 'Target (halaman)', 'Status', 'Hadir (H)', 'Alpa (A)', 'Izin (I)', 'Sakit (S)'], rows));
  }

  const kolom = [
    { judul: 'NIS', data: 'nis' },
    { judul: 'Nama', data: 'nama' },
    { judul: 'Kelas', data: 'kelas' },
    { judul: 'Program', data: 'program' },
    { judul: 'Muhaffidh', data: 'muhaffidh' },
    { judul: 'Ziyadah', render: (r) => <span>{r.total_ziyadah} hlm</span> },
    { judul: 'Target', render: (r) => <span className="mutlah">{r.target_ziyadah} hlm</span> },
    { judul: 'Kehadiran', render: (r) => <span className="mutlah">H:{r.hadir_h} A:{r.hadir_a} I:{r.hadir_i} S:{r.hadir_s}</span> },
    { judul: 'Status', render: (r) => <Badge teks={r.tercapai ? 'Tercapai' : `Kurang ${r.kurang}`} warna={r.tercapai ? 'hijau' : 'merah'} /> },
  ];
  const kolomKurang = [
    { judul: 'NIS', data: 'nis' },
    { judul: 'Nama', data: 'nama' },
    { judul: 'Kelas', data: 'kelas' },
    { judul: 'Program', data: 'program' },
    { judul: 'Muhaffidh', data: 'muhaffidh' },
    { judul: 'Banyak nambah (hlm)', render: (r) => <strong>{r.total_ziyadah}</strong> },
    { judul: 'Target', render: (r) => `${r.target_ziyadah} hlm` },
    { judul: 'Kekurangan', render: (r) => <Badge teks={`${r.kurang} hlm`} warna="merah" /> },
  ];
  const kolomAbsensi = [
    { judul: 'NIS', data: 'nis' },
    { judul: 'Nama', data: 'nama' },
    { judul: 'Kelas', data: 'kelas' },
    { judul: 'Program', data: 'program' },
    { judul: 'Muhaffidh', data: 'muhaffidh' },
    { judul: 'Hadir (H)', render: (r) => r.hadir_h },
    { judul: 'Alpa (A)', render: (r) => r.hadir_a },
    { judul: 'Izin (I)', render: (r) => r.hadir_i },
    { judul: 'Sakit (S)', render: (r) => r.hadir_s },
    { judul: 'Total Sesi', render: (r) => Number(r.hadir_h || 0) + Number(r.hadir_a || 0) + Number(r.hadir_i || 0) + Number(r.hadir_s || 0) },
  ];

  const baris = tab === 'kurang' ? (data?.tidak_tercapai || []) : (data?.santri || []);
  const kolomAktif = tab === 'kurang' ? kolomKurang : tab === 'absensi' ? kolomAbsensi : kolom;

  return (
    <>
      <div className="kepala-halaman">
        <div><h2>Rekap BMTK</h2><p>Rekapitulasi hafalan (ziyadah) dan absensi kehadiran santri per periode.</p></div>
        <div className="baris-aksi">
          <button className="btn sekunder kecil" onClick={unduhAbsensi} disabled={!data?.santri?.length}>Unduh absensi</button>
          <button className="btn sekunder kecil" onClick={unduhSemua} disabled={!data}>Unduh semua</button>
          <button className="btn kecil" onClick={unduhTidakTercapai} disabled={!data?.tidak_tercapai?.length}>Unduh tidak tercapai</button>
        </div>
      </div>
      <Pesan teks={err} />

      <div className="kartu" style={{ marginBottom: 12 }}>
        <div className="baris-aksi" style={{ marginBottom: 10, flexWrap: 'wrap' }}>
          <button className="btn sekunder kecil" onClick={() => preset('pekan')}>Pekan ini</button>
          <button className="btn sekunder kecil" onClick={() => preset('7hari')}>7 hari terakhir</button>
          <button className="btn sekunder kecil" onClick={() => preset('bulan')}>Bulan ini</button>
        </div>
        <div className="form-grid">
          <Field label="Dari tanggal"><input className="field" type="date" value={dari} onChange={(e) => setDari(e.target.value)} /></Field>
          <Field label="Sampai tanggal"><input className="field" type="date" value={sampai} onChange={(e) => setSampai(e.target.value)} /></Field>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}><button className="btn" onClick={() => muat()} disabled={memuat}>{memuat ? 'Memuat...' : 'Tampilkan'}</button></div>
        </div>
        <p className="mutlah" style={{ margin: '10px 0 0' }}>Ketentuan BMTK: Program <strong>Biasa</strong> minimal <strong>2 halaman</strong>/periode, <strong>Takhassus</strong> dan <strong>MAK</strong> minimal <strong>5 halaman</strong>/periode.</p>
      </div>

      {data && <div className="stat-grid" style={{ marginBottom: 12 }}>
        <div className="stat"><div className="label">Total santri</div><div className="nilai">{data.ringkasan.total_santri}</div></div>
        <div className="stat"><div className="label">Tercapai</div><div className="nilai" style={{ color: 'var(--hijau)' }}>{data.ringkasan.tercapai}</div></div>
        <div className="stat"><div className="label">Tidak tercapai</div><div className="nilai" style={{ color: 'var(--merah)' }}>{data.ringkasan.tidak_tercapai}</div></div>
      </div>}

      <div className="kartu tanpa-padding">
        <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--garis)', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className={`btn kecil ${tab === 'kurang' ? '' : 'sekunder'}`} onClick={() => setTab('kurang')}>Tidak tercapai ({data?.tidak_tercapai?.length ?? 0})</button>
          <button className={`btn kecil ${tab === 'semua' ? '' : 'sekunder'}`} onClick={() => setTab('semua')}>Seluruh santri ({data?.santri?.length ?? 0})</button>
          <button className={`btn kecil ${tab === 'absensi' ? '' : 'sekunder'}`} onClick={() => setTab('absensi')}>Absensi kehadiran</button>
        </div>
        <Tabel kolom={kolomAktif} baris={baris} kosong={tab === 'kurang' ? 'Semua santri mencapai ketentuan pada periode ini.' : 'Tidak ada data santri.'} />
      </div>
    </>
  );
}

/* =============================== Koreksi ============================== */
export function KoreksiPage({ user }) {
  const [data, setData] = useState([]);
  const [form, setForm] = useState({ nis: '', posisi_baru: '', alasan: '' });
  const [err, setErr] = useState('');
  const muat = () => api('/operasional/koreksi').then(setData).catch((e) => setErr(e.message));
  useEffect(() => { muat(); }, []);
  return (
    <>
      <div className="kepala-halaman"><div><h2>Koreksi Posisi</h2><p>Diajukan lalu disetujui orang lain (empat mata). Hanya mengubah posisi, bukan Kuantitas.</p></div></div>
      <Pesan teks={err} />
      <div className="kartu">
        <div className="form-grid">
          <Field label="NIS"><input className="field" value={form.nis} onChange={(e) => setForm({ ...form, nis: e.target.value })} /></Field>
          <Field label="Posisi baru (hlm)"><input className="field" type="number" value={form.posisi_baru} onChange={(e) => setForm({ ...form, posisi_baru: e.target.value })} /></Field>
          <Field label="Alasan"><input className="field" value={form.alasan} onChange={(e) => setForm({ ...form, alasan: e.target.value })} /></Field>
        </div>
        <div style={{ marginTop: 12 }}><button className="btn" onClick={async () => { try { await api('/operasional/koreksi', { method: 'POST', body: form }); setForm({ nis: '', posisi_baru: '', alasan: '' }); muat(); } catch (e) { setErr(e.message); } }}>Ajukan koreksi</button></div>
      </div>
      <div className="kartu tanpa-padding">
        <Tabel kolom={[
          { judul: 'ID', data: 'id' }, { judul: 'NIS', data: 'nis' }, { judul: 'Nama', data: 'nama_santri' },
          { judul: 'Lama', data: 'posisi_lama' }, { judul: 'Baru', data: 'posisi_baru' },
          { judul: 'Alasan', data: 'alasan' }, { judul: 'Diajukan', data: 'diajukan_oleh' },
          { judul: 'Status', render: (r) => <Badge teks={r.status} warna={r.status === 'disetujui' ? 'hijau' : r.status === 'ditolak' ? 'merah' : 'kuning'} /> },
          { judul: 'Aksi', render: (r) => r.status === 'diajukan' && r.diajukan_oleh !== user.nama ? <div className="baris-aksi">
            <button className="btn kecil" onClick={async () => { try { await api(`/operasional/koreksi/${r.id}/setujui`, { method: 'POST', body: {} }); muat(); } catch (e) { setErr(e.message); } }}>Setujui</button>
          </div> : 'â€”' },
        ]} baris={data} />
      </div>
    </>
  );
}

