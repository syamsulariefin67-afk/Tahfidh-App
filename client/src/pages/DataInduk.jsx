import React, { useEffect, useState } from 'react';
import { api, unduhCsv } from '../api.js';
import { Modal, Field, Tabel, Badge, PemisahCsv, toast } from '../components/ui.jsx';

const PERAN = [
  ['admin', 'Admin', 'staf'], ['sekretaris', 'Sekretaris', 'staf'], ['operator', 'Operator', 'staf'],
  ['muhaffidh', 'Muhaffidh', 'asatidz'], ['mursyid', 'Mursyid', 'asatidz'],
  ['mudir_aam', 'Mudir Aam', 'asatidz'], ['mudir_ketahfidhan', 'Mudir Ketahfidhan', 'asatidz'],
  ['super_admin', 'Super Admin', 'sistem'],
];
const ASATIDZ = ['muhaffidh', 'mursyid', 'mudir_aam', 'mudir_ketahfidhan'];
const STAF = ['admin', 'sekretaris', 'operator', 'super_admin'];
const labelPeran = (k) => PERAN.find((p) => p[0] === k)?.[1] || k;
const warnaPeran = { muhaffidh: 'hijau', mursyid: 'biru', mudir_aam: 'kuning', mudir_ketahfidhan: 'kuning', admin: 'kuning', sekretaris: 'kuning', operator: '', super_admin: 'merah' };
const statusBadge = (s) => <Badge teks={s} warna={s === 'Aktif' ? 'hijau' : s === 'Nonaktif' ? 'merah' : 'kuning'} />;
const salin = async (teks) => {
  try { await navigator.clipboard.writeText(teks); toast('Disalin ke papan klip.'); }
  catch { toast('Gagal menyalin. Pilih teks manual.', 'galat'); }
};
function halKeJuzStr(k) {
  if (k === null || k === undefined || k === '' || Number(k) === 0) return '—';
  const n = Math.max(1, Math.round(Number(k)));
  let juz, hal;
  if (n <= 20) { juz = 30; hal = n; }
  else { const rest = n - 20; juz = Math.floor((rest - 1) / 20) + 1; hal = ((rest - 1) % 20) + 1; if (juz > 29) { juz = 29; hal = 20; } }
  return `${juz}.${String(hal).padStart(2, '0')}`;
}

/* ======================= Asatidz & Staf BMTK ======================== */
export function OrangPage({ user, grupAwal = 'asatidz' }) {
  const [grup, setGrup] = useState(grupAwal);
  const [data, setData] = useState([]);
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [fAkun, setFAkun] = useState('');
  const [form, setForm] = useState(null);
  const [kred, setKred] = useState(null);
  const [ekspor, setEkspor] = useState(null);
  const [impor, setImpor] = useState(false);
  const [csv, setCsv] = useState('');
  const [preview, setPreview] = useState(null);
  const [langkah, setLangkah] = useState(1);
  const [menyimpan, setMenyimpan] = useState(false);
  const admin = user.peran.includes('admin') || user.peran.includes('super_admin');

  const muat = () => api('/orang').then(setData).catch((e) => toast(e.message, 'galat'));
  useEffect(() => { muat(); }, []);

  const daftarGrup = data.filter((o) => (grup === 'asatidz' ? o.peran.some((p) => ASATIDZ.includes(p)) : o.peran.some((p) => STAF.includes(p))));
  const stat = [
    [daftarGrup.length, grup === 'asatidz' ? 'Total asatidz' : 'Total staf'],
    [daftarGrup.filter((o) => o.status === 'Aktif').length, 'Aktif'],
    [daftarGrup.filter((o) => o.sandiAwal).length, 'Belum ganti sandi'],
    [grup === 'asatidz' ? daftarGrup.filter((o) => o.peran.includes('muhaffidh')).length : daftarGrup.filter((o) => o.peran.includes('admin')).length,
      grup === 'asatidz' ? 'Muhaffidh' : 'Admin'],
    [grup === 'asatidz' ? daftarGrup.filter((o) => o.peran.includes('mursyid')).length : daftarGrup.filter((o) => o.peran.includes('operator')).length,
      grup === 'asatidz' ? 'Mursyid' : 'Operator'],
    [daftarGrup.filter((o) => o.email || o.telepon).length, 'Punya kontak'],
  ];
  const tabOptions = grup === 'asatidz'
    ? [['all','Semua',daftarGrup.length],['muhaffidh','Muhaffidh',daftarGrup.filter((o)=>o.peran.includes('muhaffidh')).length],
       ['mursyid','Mursyid',daftarGrup.filter((o)=>o.peran.includes('mursyid')).length],
       ['mudir','Mudir',daftarGrup.filter((o)=>o.peran.includes('mudir_aam')||o.peran.includes('mudir_ketahfidhan')).length]]
    : [['all','Semua',daftarGrup.length],['admin','Admin',daftarGrup.filter((o)=>o.peran.includes('admin')).length],
       ['sekretaris','Sekretaris',daftarGrup.filter((o)=>o.peran.includes('sekretaris')).length],
       ['operator','Operator',daftarGrup.filter((o)=>o.peran.includes('operator')).length]];
  const cocokTab = (o) => tab === 'all' || (tab === 'mudir'
    ? o.peran.includes('mudir_aam') || o.peran.includes('mudir_ketahfidhan') : o.peran.includes(tab));
  const baris = daftarGrup.filter((o) => cocokTab(o));

  async function simpan() {
    try {
      const r = await api(form.id ? `/orang/${form.id}` : '/orang', { method: form.id ? 'PUT' : 'POST', body: form });
      setForm(null); await muat();
      if (r?.kredensial) setKred([r.kredensial]);
      else toast('Perubahan disimpan.');
    } catch (e) { toast(e.message, 'galat'); }
  }
  async function resetSandi(o) {
    if (!window.confirm(`Reset sandi ${o.nama} ke password123?`)) return;
    try {
      const r = await api(`/auth/reset-sandi/${o.id}`, { method: 'POST', body: { alasan: 'Reset dari Data Induk' } });
      setKred([r]); await muat();
    } catch (e) { toast(e.message, 'galat'); }
  }
  async function toggleStatus(o) {
    const nonaktif = o.status === 'Aktif';
    if (nonaktif && !window.confirm(`Nonaktifkan ${o.nama}? Akunnya langsung mati.`)) return;
    try { await api(`/orang/${o.id}`, { method: 'PUT', body: { status: nonaktif ? 'Nonaktif' : 'Aktif' } }); await muat(); toast(nonaktif ? 'Dinonaktifkan.' : 'Diaktifkan kembali.'); }
    catch (e) { toast(e.message, 'galat'); }
  }
  async function eksporAkun() {
    try { const r = await api('/orang/ekspor/akun'); setEkspor({ csv: r.csv, nama: r.nama, judul: 'Ekspor Akun' }); }
    catch (e) { toast(e.message, 'galat'); }
  }
  async function periksaImpor() {
    try {
      const r = await api('/orang/import', { method: 'POST', body: { csv, simpan: false } });
      setPreview(r); setLangkah(2);
    } catch (e) { toast(e.message, 'galat'); }
  }
  async function simpanImpor() {
    setMenyimpan(true);
    try {
      const r = await api('/orang/import', { method: 'POST', body: { csv, simpan: true } });
      setPreview({ ...r, tersimpan: true }); setLangkah(3); await muat();
      if (r.kredensial?.length) setKred(r.kredensial);
      else toast(`${r.valid} baris disimpan.`);
    } catch (e) { toast(e.message, 'galat'); }
    finally { setMenyimpan(false); }
  }
  async function kosongkan() {
    if (!window.confirm('Kosongkan SELURUH data aplikasi? Tindakan ini tidak bisa dibatalkan.')) return;
    try {
      await api('/master/kosongkan', { method: 'POST', body: {} });
      toast('Semua data dikosongkan.'); await muat();
    } catch (e) { toast(e.message, 'galat'); }
  }

  return (
    <>
      <div className="kepala-halaman">
        <div>
          <h2>{grup === 'asatidz' ? 'Asatidz' : 'Staf BMTK'}</h2>
          <p>Satu orang, satu ID permanen, satu akun. Orang yang merangkap muncul di kedua menu dengan ID yang sama.</p>
        </div>
        <div className="baris-aksi">
          <button className="btn sekunder" onClick={() => { setImpor(true); setCsv(''); setPreview(null); setLangkah(1); }}>⇩ Impor</button>
          <button className="btn sekunder" onClick={eksporAkun}>⇪ Ekspor akun</button>
          {admin && <button className="btn" onClick={() => setForm({ nama: '', peran: [grup === 'asatidz' ? 'muhaffidh' : 'operator'], status: 'Aktif', email: '', telepon: '' })}>+ {grup === 'asatidz' ? 'Asatidz' : 'Staf'}</button>}
          {admin && <button className="btn bahaya" onClick={kosongkan}>Kosongkan</button>}
        </div>
      </div>

      <div className="stat-grid">{stat.map(([n, l], i) => <div className="stat" key={i}><div className="label">{l}</div><div className="nilai">{n}</div></div>)}</div>

      <div className="tabs">
        <button className={grup === 'asatidz' ? 'aktif' : ''} onClick={() => { setGrup('asatidz'); setTab('all'); }}>Asatidz</button>
        <button className={grup === 'staf' ? 'aktif' : ''} onClick={() => { setGrup('staf'); setTab('all'); }}>Staf BMTK</button>
      </div>
      <div className="tabs">
        {tabOptions.map(([k, n, jml]) => <button key={k} className={tab === k ? 'aktif' : ''} onClick={() => setTab(k)}>{n}<span className="mutlah"> {jml}</span></button>)}
      </div>

      <div className="kartu tanpa-padding">
        <Tabel
          labelCari="Cari nama, ID, atau username"
          filter={{ label: 'Status', key: 'status', options: ['Aktif', 'Nonaktif'] }}
          kolom={[
          { judul: 'ID', data: 'id' },
          { judul: 'Nama', render: (o) => <div><strong>{o.nama}</strong>{o.penanda && <div className="mutlah" style={{ color: '#7359b8' }}>{o.penanda}</div>}{o.tanda_tangan && <div className="mutlah">tanda tangan tersimpan</div>}</div> },
          { judul: 'Peran', render: (o) => o.peran.length ? o.peran.map((p) => <Badge key={p} teks={labelPeran(p)} warna={warnaPeran[p]} />) : <Badge teks="tanpa peran" /> },
          { judul: 'Status', render: (o) => statusBadge(o.status) },
          { judul: 'Kontak', render: (o) => <div>{o.email || '—'}{o.telepon && <div className="mutlah">{o.telepon}</div>}</div> },
          { judul: 'Akun', render: (o) => o.status === 'Nonaktif' ? <span className="mutlah">nonaktif</span> : <div>{o.akun?.username || '—'}{o.sandiAwal && <div className="mutlah" style={{ color: 'var(--aksen)' }}>sandi awal</div>}</div> },
          { judul: 'Aksi', render: (o) => <div className="baris-aksi">
            {admin && <>
              <button className="btn sekunder kecil" onClick={() => setForm({ ...o, email: o.email || '', telepon: o.telepon || '' })}>Ubah</button>
              <button className="btn sekunder kecil" onClick={() => resetSandi(o)}>Reset</button>
              <button className="btn sekunder kecil" onClick={() => toggleStatus(o)}>{o.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}</button>
            </>}
          </div> },
        ]} baris={baris} kosong="Belum ada data. Tambah orang atau impor dari CSV." />
      </div>

      {form && <Modal judul={form.id ? 'Ubah data orang' : 'Tambah orang'} tutup={() => setForm(null)} lebar>
        <div className="form-grid">
          <Field label="ID Pengabdi"><input className="field" disabled value={form.id || 'otomatis (PGBD-…)'} /></Field>
          <Field label="Status"><select className="field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>Aktif</option><option>Nonaktif</option></select></Field>
          <Field label="Nama lengkap" hint="Boleh kembar — ID yang membedakan. Tulis dengan gelar."><input className="field" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} placeholder="Ust. Fulan bin fulan" /></Field>
          <Field label="Email · opsional"><input className="field" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="nama@email.com" /></Field>
          <Field label="No. HP · opsional"><input className="field" value={form.telepon || ''} onChange={(e) => setForm({ ...form, telepon: e.target.value })} placeholder="08xx xxxx xxxx" /></Field>
        </div>
        <div style={{ marginTop: 14 }}>
          <label className="label">Peran</label>
          {['Asatidz', 'Staf BMTK', 'Sistem'].map((grupLabel) => (
            <div key={grupLabel} style={{ marginBottom: 8 }}>
              <div className="mutlah" style={{ fontWeight: 700 }}>{grupLabel}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {PERAN.filter((p) => p[2] === ({ Asatidz: 'asatidz', 'Staf BMTK': 'staf', Sistem: 'sistem' }[grupLabel])).map(([kode, nama]) => (
                  <label key={kode} className="chip" style={{ cursor: 'pointer', border: (form.peran || []).includes(kode) ? '1px solid var(--utama)' : '1px solid var(--garis)' }}>
                    <input type="checkbox" checked={(form.peran || []).includes(kode)} onChange={(e) => setForm({
                      ...form, peran: e.target.checked ? [...(form.peran || []), kode] : form.peran.filter((p) => p !== kode),
                    })} /> {nama}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <p className="mutlah">Muhaffidh tidak boleh merangkap Mursyid/Mudir. Super Admin tidak digabung. Admin dan tiap Mudir hanya satu orang.</p>
        </div>
        {(form.peran || []).some((p) => p.startsWith('mudir')) && <Field label="Tanda tangan" hint="Hanya muncul untuk pemegang peran mudir.">
          <input type="file" accept="image/*" onChange={(e) => {
            const f = e.target.files?.[0]; if (!f) return;
            const rd = new FileReader();
            rd.onload = () => setForm({ ...form, tanda_tangan: String(rd.result) });
            rd.readAsDataURL(f);
          }} />
          {form.tanda_tangan && <img src={form.tanda_tangan} alt="Tanda tangan" style={{ maxHeight: 48, marginTop: 6 }} />}
        </Field>}
        <div className="kaki-modal"><button className="btn sekunder" onClick={() => setForm(null)}>Batal</button><button className="btn" onClick={simpan}>Simpan</button></div>
      </Modal>}

      {kred && <Modal judul="Akun dibuat / sandi direset" tutup={() => setKred(null)}>
        {kred.map((k) => <div key={k.id} style={{ marginBottom: 12 }}>
          <div className="mutlah" style={{ fontWeight: 700 }}>{k.nama}</div>
          {[['Username', k.username], ['Sandi awal', k.sandi]].map(([l, v]) => <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-3)', padding: '8px 10px', borderRadius: 8, marginTop: 4 }}>
            <span className="mutlah" style={{ flex: 1 }}>{l}: <strong>{v}</strong></span>
            <button className="btn sekunder kecil" onClick={() => salin(v)}>Salin</button>
          </div>)}
        </div>)}
        <p className="mutlah">Sandi awal berlaku untuk semua dan wajib diganti saat pertama masuk.</p>
        <div className="kaki-modal"><button className="btn" onClick={() => setKred(null)}>Selesai</button></div>
      </Modal>}

      {ekspor && <Modal judul={ekspor.judul} tutup={() => setEkspor(null)} lebar>
        <pre className="field" style={{ whiteSpace: 'pre-wrap', fontSize: 11, maxHeight: 280, overflow: 'auto' }}>{ekspor.csv.split('\r\n').slice(0, 8).join('\n')}{ekspor.csv.split('\r\n').length > 8 ? '\n…' : ''}</pre>
        <div className="kaki-modal">
          <button className="btn sekunder" onClick={() => salin(ekspor.csv)}>Salin CSV</button>
          <button className="btn" onClick={() => unduhCsv(ekspor.nama, ekspor.csv)}>Unduh .csv</button>
        </div>
      </Modal>}

      {impor && <Modal judul="Impor orang (CSV)" tutup={() => { setImpor(false); setPreview(null); }} lebar>
        <div className="baris-aksi" style={{ marginBottom: 12 }}>
          {[1, 2, 3].map((n) => <span key={n} className="chip" style={{ background: langkah === n ? 'var(--limau)' : 'var(--bg-3)' }}>{n}. {['Template & unggah', 'Pratinjau', 'Simpan'][n - 1]}</span>)}
        </div>
        {langkah === 1 && <>
          <div className="pesan info">Pemisah boleh titik koma, koma, atau tab. Peran boleh ditulis nama atau kode, dipisah koma. ID kosong = orang baru; ID terisi = perbarui.</div>
          <pre className="field" style={{ whiteSpace: 'pre-wrap', fontSize: 11 }}>{'ID;Nama;Peran;Status;Email;Telepon\n;Ust. Fulan bin fulan;Muhaffidh;Aktif;fulan@contoh.com;081234567890\n;Ust. Fulan bin fulan;Mursyid,Mudir Ketahfidhan;Aktif;;'}</pre>
          <div style={{ marginTop: 10 }}><PemisahCsv onData={setCsv} /></div>
          <textarea className="field" style={{ minHeight: 110, marginTop: 8 }} value={csv} onChange={(e) => setCsv(e.target.value)} />
        </>}
        {langkah === 2 && preview && <>
          <div className="stat-grid">
            {[['Baris sah', preview.valid], ['Orang baru', preview.baru], ['Diperbarui', preview.diperbarui], ['Bergalat', preview.galat]].map(([l, n]) => <div className="stat" key={l}><div className="label">{l}</div><div className="nilai">{n}</div></div>)}
          </div>
          <div style={{ maxHeight: 300, overflow: 'auto' }}>
            <Tabel kolom={[{ judul: 'Baris', data: 'baris' }, { judul: 'Nama', data: 'nama' }, { judul: 'Peran', render: (b) => b.peran?.join(', ') || '—' }, { judul: 'Status', data: 'status' },
              { judul: 'Hasil', render: (b) => b.errors.length ? <span style={{ color: 'var(--bahaya)' }}>{b.errors.join(' ')}</span> : <Badge teks={b.action === 'new' ? 'Baru' : 'Diperbarui'} warna="hijau" /> }]} baris={preview.baris} />
          </div>
          <p className="mutlah">Baris bergalat tidak disimpan.</p>
        </>}
        {langkah === 3 && <div className="kosong"><h3>{preview?.valid} baris disimpan</h3><p>{preview?.kredensial?.length || 0} akun baru dibuat dengan sandi awal password123.</p></div>}
        <div className="kaki-modal impor">
          {langkah > 1 && langkah < 3 && <button className="btn sekunder" onClick={() => setLangkah(langkah - 1)}>‹ Kembali</button>}
          {langkah === 1 && <button className="btn" onClick={periksaImpor}>Periksa</button>}
          {langkah === 2 && <button className="btn" onClick={simpanImpor} disabled={!preview?.valid || menyimpan}>{menyimpan ? 'Menyimpan…' : `Simpan ${preview?.valid || 0} baris`}</button>}
          {langkah === 3 && <button className="btn" onClick={() => { setImpor(false); setPreview(null); }}>Selesai</button>}
        </div>
      </Modal>}
    </>
  );
}

/* ================================= Santri ================================ */
export function SantriPage({ user }) {
  const [data, setData] = useState([]);
  const [tahun, setTahun] = useState([]);
  const [orang, setOrang] = useState([]);
  const [q, setQ] = useState('');
  const [prog, setProg] = useState('');
  const [tab, setTab] = useState('all');
  const [form, setForm] = useState(null);
  const [impor, setImpor] = useState(null);
  const [csv, setCsv] = useState('');
  const [preview, setPreview] = useState(null);
  const [riwayat, setRiwayat] = useState(null);
  const [ekspor, setEkspor] = useState(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const bisa = user.peran.some((p) => ['admin', 'sekretaris', 'operator', 'super_admin'].includes(p));
  const bisaMursyid = user.peran.includes('admin') || user.peran.includes('super_admin');

  const muat = () => api('/santri').then(setData).catch((e) => toast(e.message, 'galat'));
  useEffect(() => { muat(); Promise.all([api('/master/tahun'), api('/orang'), api('/master/kelompok')]).then(([t, o, k]) => { setTahun(t); setOrang(o); setKelompok(k); }); }, []);
  const [kelompok, setKelompok] = useState([]);

  const parsedKelas = (s) => {
    const v = String(s || '').trim();
    if (!v) return 'Tulis kelas apa adanya: 3A, 4 MA B, 6 IPS C, Takmili.';
    const m = v.match(/^(1|2|3|4|5|6|Takmili)(?:\s+(.+))?$/i);
    if (!m) return { error: `Kelas "${v}" tidak dikenali. Gunakan tingkat 1–6 atau Takmili.` };
    const sisa = (m[2] || '').trim().split(/\s+/);
    const rombel = sisa.length ? sisa[sisa.length - 1] : '';
    const jurusan = sisa.length > 1 ? sisa.slice(0, -1).join(' ') : (sisa.length === 1 && sisa[0].length > 2 ? sisa[0] : '');
    return `Terbaca: tingkat ${m[1]} · jurusan ${jurusan || '—'} · rombel ${rombel || '—'}`;
  };

  const baris = data.filter((s) => (tab === 'all' || (tab === 'aktif' ? s.status === 'Aktif' : s.status !== 'Aktif')));

  async function simpan() {
    try {
      await api(form.nis && form._ada ? `/santri/${form.nis}` : '/santri', { method: form._ada ? 'PUT' : 'POST', body: form });
      setForm(null); await muat(); toast(form._ada ? 'Data santri diperbarui.' : 'Santri ditambahkan.');
    } catch (e) { toast(e.message, 'galat'); }
  }
  async function periksa() {
    try { const r = await api('/santri/import', { method: 'POST', body: { csv, simpan: false, mode: impor.mode, tahun_id: impor.tahun_id } }); setPreview(r); }
    catch (e) { toast(e.message, 'galat'); }
  }
  async function simpanImpor() {
    setMenyimpan(true);
    try {
      const r = await api('/santri/import', { method: 'POST', body: { csv, simpan: true, mode: impor.mode, tahun_id: impor.tahun_id } });
      setPreview(r); await muat(); toast(`${r.valid} baris disimpan.`);
      if (r.errorCsv) setEkspor({ csv: r.errorCsv, nama: 'galat-impor-santri.csv', judul: 'Laporan galat impor' });
    } catch (e) { toast(e.message, 'galat'); }
    finally { setMenyimpan(false); }
  }
  async function lihatRiwayat(nis) {
    try { setRiwayat({ nis, ...(await api(`/santri/${nis}/riwayat`)) }); } catch (e) { toast(e.message, 'galat'); }
  }

  return (
    <>
      <div className="kepala-halaman">
        <div><h2>Santri</h2><p>NIS permanen · kelas dibaca menjadi tingkat, jurusan, rombel · mursyid bisa ditimpa per santri.</p></div>
        <div className="baris-aksi">
          {bisa && <>
            <button className="btn sekunder" onClick={async () => { const r = await api('/santri/ekspor/csv'); setEkspor({ ...r, judul: 'Ekspor Santri' }); }}>⇪ Ekspor</button>
            <button className="btn sekunder" onClick={() => { setImpor({ mode: 'naik', tahun_id: tahun.find((t) => t.status === 'Aktif')?.id || '' }); setCsv(''); setPreview(null); }}>⇩ Impor kenaikan</button>
            <button className="btn sekunder" onClick={() => { setImpor({ mode: 'baru', tahun_id: tahun.find((t) => t.status === 'Aktif')?.id || '' }); setCsv(''); setPreview(null); }}>⇩ Santri baru</button>
            <button className="btn" onClick={() => setForm({ nis: '', nama: '', kelas: '3A', asal: '', program: 'Biasa', kategori: 'Reguler', status: 'Aktif', kelompok_id: '', mursyid_id: '', _ada: false })}>+ Santri</button>
          </>}
        </div>
      </div>

      <div className="stat-grid">
        {[[data.length,'Total santri'],[data.filter((s)=>s.status==='Aktif').length,'Aktif'],[data.filter((s)=>!s.kelompok_id).length,'Belum berkelompok'],
          ...['Biasa','Takhassus','MAK'].map((p)=>[data.filter((s)=>s.program===p).length,p])].map(([n,l],i)=><div className="stat" key={i}><div className="label">{l}</div><div className="nilai">{n}</div></div>)}
      </div>

      <div className="tabs">{['all','aktif','arsip'].map((k) => <button key={k} className={tab === k ? 'aktif' : ''} onClick={() => setTab(k)}>{({ all: 'Semua', aktif: 'Aktif', arsip: 'Arsip' })[k]}</button>)}</div>

      <div className="kartu tanpa-padding"><Tabel
        labelCari="Cari NIS atau nama"
        filter={{ label: 'Program', key: 'program', options: ['Biasa', 'Takhassus', 'MAK'] }}
        kolom={[
        { judul: 'NIS', data: 'nis' }, { judul: 'Nama', data: 'nama' }, { judul: 'Kelas', data: 'kelas' },
        { judul: 'Program', render: (s) => <Badge teks={s.program} warna={s.program === 'Biasa' ? '' : 'kuning'} /> },
        { judul: 'Kategori', data: 'kategori' }, { judul: 'Kelompok', render: (s) => s.nomor_kelompok || '—' },
        { judul: 'Mursyid', render: (s) => <div>{s.nama_mursyid || '—'}{s.mursyid_id && <div className="mutlah" style={{ color: 'var(--aksen)' }}>timpaan</div>}</div> },
        { judul: 'Status', render: (s) => statusBadge(s.status) },
        { judul: 'Aksi', render: (s) => <div className="baris-aksi">{bisa && <button className="btn sekunder kecil" onClick={() => setForm({ ...s, _ada: true })}>Ubah</button>}<button className="btn sekunder kecil" onClick={() => lihatRiwayat(s.nis)}>Riwayat</button></div> },
      ]} baris={baris} kosong="Belum ada santri. Tambah manual atau impor CSV." /></div>

      {form && <Modal judul={form._ada ? 'Ubah santri' : 'Tambah santri'} tutup={() => setForm(null)} lebar>
        <div className="form-grid">
          <Field label="NIS" hint={form._ada ? 'Permanen, tidak diubah.' : ''}><input className="field" disabled={form._ada} value={form.nis} onChange={(e) => setForm({ ...form, nis: e.target.value })} /></Field>
          <Field label="Status"><select className="field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>Aktif</option><option>Nonaktif</option><option>Lulus</option><option>Keluar</option></select></Field>
          <Field label="Nama lengkap"><input className="field" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} /></Field>
          <Field label="Kelas" hint={typeof parsedKelas(form.kelas) === 'string' ? parsedKelas(form.kelas) : ''}><input className="field" value={form.kelas} onChange={(e) => setForm({ ...form, kelas: e.target.value })} /></Field>
          {typeof parsedKelas(form.kelas) !== 'string' && <div className="pesan galat">{parsedKelas(form.kelas).error}</div>}
          <Field label="Program"><select className="field" value={form.program} onChange={(e) => setForm({ ...form, program: e.target.value })}><option>Biasa</option><option>Takhassus</option><option>MAK</option></select></Field>
          <Field label="Kategori"><select className="field" value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value })}><option>Reguler</option><option>Akselerasi</option><option>Intensif</option></select></Field>
          <Field label="Asal"><input className="field" value={form.asal || ''} onChange={(e) => setForm({ ...form, asal: e.target.value })} /></Field>
          <Field label="Kelompok"><select className="field" value={form.kelompok_id || ''} onChange={(e) => setForm({ ...form, kelompok_id: e.target.value })}><option value="">— belum berkelompok —</option>{kelompok.map((k) => <option key={k.id} value={k.id}>{k.nomor} · {k.jenis}</option>)}</select></Field>
          <Field label="Mursyid (timpaan)" hint={bisaMursyid ? 'Kosongkan untuk mengikuti mursyid kelompok.' : 'Hanya Admin/Super Admin yang boleh menimpa mursyid.'}>
            <select className="field" disabled={!bisaMursyid} value={form.mursyid_id || ''} onChange={(e) => setForm({ ...form, mursyid_id: e.target.value })}>
              <option value="">— ikut mursyid kelompok —</option>{orang.filter((o) => o.peran.includes('mursyid')).map((o) => <option key={o.id} value={o.id}>{o.nama}</option>)}
            </select>
          </Field>
        </div>
        <div className="kaki-modal"><button className="btn sekunder" onClick={() => setForm(null)}>Batal</button><button className="btn" onClick={simpan}>Simpan</button></div>
      </Modal>}

      {impor && <Modal judul={impor.mode === 'baru' ? 'Impor Santri Baru' : 'Impor Kenaikan'} tutup={() => { setImpor(null); setPreview(null); }} lebar>
        <div className="pesan info">{impor.mode === 'baru'
          ? 'Untuk NIS yang belum pernah ada. NIS yang sudah terdaftar ditolak; status otomatis Aktif.'
          : 'Untuk NIS yang sudah ada. Kelas/Program/Kategori boleh kosong untuk memakai data lama; NIS asing ditolak.'}</div>
        <Field label="Tahun ajaran"><select className="field" value={impor.tahun_id} onChange={(e) => setImpor({ ...impor, tahun_id: e.target.value })}>{tahun.map((t) => <option key={t.id} value={t.id}>{t.nama} · {t.status}</option>)}</select></Field>
        <pre className="field" style={{ whiteSpace: 'pre-wrap', fontSize: 11, marginTop: 10 }}>
          {impor.mode === 'baru'
            ? 'NIS;Nama;Kelas;Program;Kategori;Asal\n32024005500;Fulan bin fulan;1A;Biasa;Reguler;Sumenep'
            : 'NIS;Kelas;Status;Program;Kategori\n32024005481;4A;Aktif;;\n32024005482;4 MA B;Aktif;Takhassus;'}
        </pre>
        <PemisahCsv onData={setCsv} />
        <textarea className="field" style={{ minHeight: 110, marginTop: 8 }} value={csv} onChange={(e) => setCsv(e.target.value)} />
        <div className="kaki-modal impor"><button className="btn sekunder" onClick={() => salin(impor.mode === 'baru' ? 'NIS;Nama;Kelas;Program;Kategori;Asal' : 'NIS;Kelas;Status;Program;Kategori')}>Salin template</button>
          <button className="btn" onClick={periksa}>Periksa</button>
          {preview && <button className="btn" disabled={!preview.valid || menyimpan} onClick={simpanImpor}>{menyimpan ? 'Menyimpan…' : `Simpan ${preview.valid} baris`}</button>}
          {preview?.errorCsv && <button className="btn aksen" onClick={() => unduhCsv('galat-impor-santri.csv', preview.errorCsv)}>Unduh galat CSV</button>}
        </div>
        {preview && <>
          <div className="stat-grid">{[['Baris sah', preview.valid], ['Baru', preview.baru], ['Diperbarui', preview.diperbarui], ['Bergalat', preview.galat]].map(([l, n]) => <div className="stat" key={l}><div className="label">{l}</div><div className="nilai">{n}</div></div>)}</div>
          <div style={{ maxHeight: 260, overflow: 'auto' }}><Tabel kolom={[{ judul: 'Baris', data: 'baris' }, { judul: 'NIS', data: 'nis' }, { judul: 'Nama', data: 'nama' }, { judul: 'Kelas', data: 'kelas' },
            { judul: 'Hasil', render: (b) => b.errors.length ? <span style={{ color: 'var(--bahaya)' }}>{b.errors.join(' ')}</span> : <Badge teks={b.action === 'new' ? 'Baru' : 'Diperbarui'} warna="hijau" /> }]} baris={preview.baris} /></div>
        </>}
      </Modal>}

      {riwayat && <Modal judul={`Riwayat — ${riwayat.nis}`} tutup={() => setRiwayat(null)} lebar>
        <h3 style={{ fontSize: 14 }}>Riwayat penempatan</h3>
        <Tabel kolom={[['Tanggal','mulai'],['Kelompok','nomor'],['Mursyid','nama_mursyid'],['Selesai','selesai'],['Alasan','alasan']].map((c) => ({ judul: c[0], data: c[1] }))} baris={riwayat.penempatan} kosong="Belum ada riwayat penempatan." />
        <h3 style={{ fontSize: 14, marginTop: 18 }}>Roling terakhir</h3>
        <Tabel kolom={[['Tanggal','tanggal'],['Dari','posisi_dari'],['Ke','posisi_sampai'],['Bentuk','bentuk'],['Kualitas','kualitas']].map((c) => ({ judul: c[0], data: c[1] }))} baris={riwayat.roling} kosong="Belum ada roling." />
      </Modal>}

      {ekspor && <Modal judul={ekspor.judul} tutup={() => setEkspor(null)} lebar>
        <pre className="field" style={{ whiteSpace: 'pre-wrap', fontSize: 11, maxHeight: 260, overflow: 'auto' }}>{String(ekspor.csv).split('\r\n').slice(0, 8).join('\n')}</pre>
        <div className="kaki-modal"><button className="btn sekunder" onClick={() => salin(ekspor.csv)}>Salin</button><button className="btn" onClick={() => unduhCsv(ekspor.nama || 'ekspor.csv', ekspor.csv)}>Unduh .csv</button></div>
      </Modal>}
    </>
  );
}

/* ================================ Kelompok =============================== */
export function KelompokPage({ user }) {
  const [data, setData] = useState([]);
  const [santri, setSantri] = useState([]);
  const [orang, setOrang] = useState([]);
  const [tahun, setTahun] = useState([]);
  const [wilayah, setWilayah] = useState([]);
  const [alihan, setAlihan] = useState([]);
  const [mode, setMode] = useState('kelompok');
  const [filterMursyid, setFilterMursyid] = useState('');
  const [form, setForm] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [impor, setImpor] = useState(null);
  const [csv, setCsv] = useState('');
  const [preview, setPreview] = useState(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const admin = user.peran.includes('admin') || user.peran.includes('super_admin');

  const muat = () => Promise.all([api('/master/kelompok'), api('/santri'), api('/orang'), api('/master/tahun'), api('/master/wilayah'), api('/master/alihan')])
    .then(([k, s, o, t, w, a]) => { setData(k); setSantri(s); setOrang(o); setTahun(t); setWilayah(w); setAlihan(a); })
    .catch((e) => toast(e.message, 'galat'));
  useEffect(() => { muat(); }, []);
  const muhaffidh = orang.filter((o) => o.peran.includes('muhaffidh') && o.status === 'Aktif');
  const mursyid = orang.filter((o) => o.peran.includes('mursyid') && o.status === 'Aktif');
  const anggota = (id) => santri.filter((s) => s.kelompok_id === id);
  const batasRolling = (() => { const d = new Date(); d.setMonth(d.getMonth() - 1); return d.toISOString().slice(0, 10); })();

  async function simpanForm() {
    try {
      const url = form.id ? `/master/kelompok/${form.id}` : '/master/kelompok';
      await api(url, { method: form.id ? 'PUT' : 'POST', body: form });
      setForm(null); await muat(); toast('Kelompok disimpan.');
    } catch (e) { toast(e.message, 'galat'); }
  }
  async function jalankan(d = dialog) {
    try {
      if (d.jenis === 'pindah') await api('/santri/pindah', { method: 'POST', body: { nis: d.nis, kelompok_id: d.kelompok_id, sesuaikan_mursyid: d.sesuaikan } });
      if (d.jenis === 'bubar') await api(`/master/kelompok/bubarkan/${d.id}`, { method: 'POST', body: { alasan: d.alasan, pindahan: d.pindahan } });
      if (d.jenis === 'alihkan') await api(`/master/kelompok/alihkan/${d.id}`, { method: 'POST', body: d.body });
      if (d.jenis === 'akhiri') await api(`/master/alihan/${d.id}/akhiri`, { method: 'POST', body: {} });
      if (d.jenis === 'hapus') await api('/master/kelompok/hapus-semua', { method: 'POST', body: {} });
      if (d.jenis === 'wilayah') await api(d.hapus ? '/master/wilayah/hapus' : '/master/wilayah', { method: 'POST', body: { nama: d.nama } });
      setDialog(null); await muat(); toast('Berhasil.');
    } catch (e) { toast(e.message, 'galat'); }
  }
  async function cekImpor() {
    try {
      const url = impor.jenis === 'kelompok' ? '/master/kelompok/import' : '/master/penempatan/import';
      const r = await api(url, { method: 'POST', body: { csv, simpan: false } });
      setPreview(r);
    } catch (e) { toast(e.message, 'galat'); }
  }
  async function simpanImpor() {
    setMenyimpan(true);
    try {
      const url = impor.jenis === 'kelompok' ? '/master/kelompok/import' : '/master/penempatan/import';
      await api(url, { method: 'POST', body: { csv, simpan: true } });
      setImpor(null); setPreview(null); await muat(); toast('Impor berhasil.');
    } catch (e) { toast(e.message, 'galat'); }
    finally { setMenyimpan(false); }
  }

  return (
    <>
      <div className="kepala-halaman">
        <div><h2>Kelompok</h2><p>Tasmi' & Khotimin · nomor otomatis · satu muhaffidh mengasuh satu kelompok aktif.</p></div>
        <div className="baris-aksi">
          <button className="btn sekunder" onClick={() => setDialog({ jenis: 'wilayah' })}>Wilayah</button>
          <button className="btn sekunder" onClick={() => { setImpor({ jenis: 'kelompok' }); setCsv(''); setPreview(null); }}>⇩ Impor kelompok</button>
          <button className="btn sekunder" onClick={() => { setImpor({ jenis: 'penempatan' }); setCsv(''); setPreview(null); }}>⇩ Impor penempatan</button>
          {admin && <button className="btn bahaya" onClick={() => setDialog({ jenis: 'hapus' })}>Hapus semua</button>}
          {admin && <button className="btn" onClick={() => setForm({ kode: '', nama: '', nomor: data.length + 1, jenis: "Tasmi'", tingkat: '', program: 'Biasa', muhaffidh_id: '', mursyid_id: '', wilayah: wilayah[0]?.nama || '', aktif: 1 })}>+ Kelompok</button>}
        </div>
      </div>

      <div className="stat-grid">
        {[[data.length,'Total kelompok'],[data.filter((k)=>k.aktif).length,'Aktif'],[data.filter((k)=>k.jenis==="Tasmi'").length,"Tasmi'"],
          [data.filter((k)=>k.jenis==='Khotimin').length,'Khotimin'],[santri.filter((s)=>s.kelompok_id).length,'Santri ditempatkan'],
          [santri.filter((s)=>!s.kelompok_id).length,'Belum berkelompok']].map(([n,l],i)=><div className="stat" key={i}><div className="label">{l}</div><div className="nilai">{n}</div></div>)}
      </div>

      <div className="tabs">
        {[['kelompok','Tampilan Kelompok'],['santri','Tampilan Santri'],['mursyid','Tampilan Mursyid']].map(([k,n]) => <button key={k} className={mode === k ? 'aktif' : ''} onClick={() => setMode(k)}>{n}</button>)}
      </div>

      {alihan.filter((a) => a.status === 'Aktif').length > 0 && <div className="pesan peringatan">
        {alihan.filter((a) => a.status === 'Aktif').length} kelompok sedang dialihkan.{' '}
        {alihan.filter((a) => a.status === 'Aktif').map((a) => <button key={a.id} className="btn sekunder kecil" onClick={() => setDialog({ jenis: 'akhiri', id: a.id })}>Akhiri alihan {a.nomor}</button>)}
      </div>}

      {mode === 'kelompok' && <div className="kartu tanpa-padding"><Tabel labelCari="Cari kelompok" kolom={[
        { judul: 'No', data: 'nomor', angka: true }, { judul: 'Kelas', render: (k) => k.jenis === 'Khotimin' ? 'Lintas' : k.tingkat || '—' },
        { judul: 'Program', data: 'program' }, { judul: 'Muhaffidh', data: 'nama_muhaffidh' },
        { judul: 'Mursyid', render: (k) => <div>{k.nama_mursyid || '—'}{anggota(k.id).some((s) => s.mursyid_id) && <div className="mutlah">+ timpaan</div>}</div> },
        { judul: 'Wilayah', data: 'wilayah' }, { judul: 'Santri', render: (k) => anggota(k.id).length, angka: true },
        { judul: 'Status', render: (k) => statusBadge(k.aktif ? 'Aktif' : 'Nonaktif') },
        { judul: 'Aksi', render: (k) => <div className="baris-aksi">
          <button className="btn sekunder kecil" onClick={() => setDialog({ jenis: 'pindah', nis: anggota(k.id)[0]?.nis, kelompok_id: k.id })}>Buka</button>
          {admin && <><button className="btn sekunder kecil" onClick={() => setForm({ ...k, aktif: k.aktif ? 1 : 0 })}>Ubah</button>
            <button className="btn sekunder kecil" onClick={() => setDialog({ jenis: 'alihkan', id: k.id, body: { penerima_id: '', mulai: '', selesai: '', alasan: '' } })}>Alihkan</button>
            <button className="btn bahaya kecil" onClick={() => setDialog({ jenis: 'bubar', id: k.id, alasan: '', pindahan: {} })}>Bubarkan</button></>}
        </div> },
      ]} baris={data} kosong="Belum ada kelompok. Tambah atau impor dari CSV." /></div>}

            {mode === 'santri' && <div className="kartu tanpa-padding"><Tabel kolom={[
        { judul: 'Kelompok', render: (s) => data.find((k) => k.id === s.kelompok_id)?.nomor || '—' },
        { judul: 'NIS', data: 'nis' }, { judul: 'Nama', data: 'nama' }, { judul: 'Kelas', data: 'kelas' },
        { judul: 'Program', data: 'program' },
        { judul: 'Hafalan Akhir', render: (s) => halKeJuzStr(s.posisi_kini_k) },
        { judul: 'Rolling Terakhir', render: (s) => halKeJuzStr(s.roling_posisi) },
        { judul: 'Muhaffidh', render: (s) => data.find((k) => k.id === s.kelompok_id)?.nama_muhaffidh || '—' },
        { judul: 'Mursyid', render: (s) => <div>{s.nama_mursyid || '—'}{s.mursyid_id && <div className="mutlah">timpaan</div>}</div> },
        { judul: 'Aksi', render: (s) => <button className="btn sekunder kecil" onClick={() => setDialog({ jenis: 'pindah', nis: s.nis, kelompok_id: s.kelompok_id, sesuaikan: false })}>Pindah</button> },
      ]} baris={santri.filter((s) => s.kelompok_id)} kosong="Belum ada santri ditempatkan." /></div>}

            {mode === 'mursyid' && (() => {
        const baris = santri
          .filter((s) => s.kelompok_id)
          .map((s) => {
            const kel = data.find((k) => k.id === s.kelompok_id);
            const mursyidId = s.mursyid_id || kel?.mursyid_id || '';
            const mursyidNama = s.nama_mursyid || kel?.nama_mursyid || '—';
            const rolingStale = !s.roling_tanggal || s.roling_tanggal < batasRolling;
            return { ...s, _kel: kel, _mursyidId: mursyidId, _mursyidNama: mursyidNama, _rolingStale: rolingStale };
          })
          .filter((s) => !filterMursyid || s._mursyidId === filterMursyid)
          .sort((a, b) => (Number(b._rolingStale) - Number(a._rolingStale)) || String(a.nama || '').localeCompare(String(b.nama || ''), 'id'));
        return (
          <div className="kartu tanpa-padding">
            <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--garis)', display: 'flex', gap: 12, alignItems: 'end', flexWrap: 'wrap' }}>
              <div style={{ minWidth: 220 }}>
                <label className="label">Filter Mursyid</label>
                <select className="field" value={filterMursyid} onChange={(e) => setFilterMursyid(e.target.value)}>
                  <option value="">Semua mursyid</option>
                  {mursyid.map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}
                </select>
              </div>
              <div className="mutlah" style={{ paddingBottom: 8 }}>{baris.length} santri</div>
            </div>
            <Tabel kolom={[
              { judul: 'NIS', data: 'nis' },
              { judul: 'Nama', render: (s) => <span style={s._rolingStale ? { color: 'var(--bahaya)', fontWeight: 600 } : undefined}>{s.nama}</span> },
              { judul: 'Kelas', data: 'kelas' },
              { judul: 'Kelompok', render: (s) => s._kel?.nomor || '—' },
              { judul: 'Mursyid', data: '_mursyidNama' },
              { judul: 'Rolling Terakhir', render: (s) => halKeJuzStr(s.roling_posisi) },
              { judul: 'Tanggal Rolling', render: (s) => s.roling_tanggal || '—' },
              { judul: 'Status Rolling', render: (s) => s._rolingStale ? <Badge teks="Perlu rolling" warna="merah" /> : <Badge teks="Aktif" warna="hijau" /> },
            ]} baris={baris} kosong="Belum ada santri untuk filter ini." />
          </div>
        );
      })()}

{form && <Modal judul={form.id ? 'Ubah kelompok' : 'Tambah kelompok'} tutup={() => setForm(null)} lebar>
        <div className="form-grid">
          <Field label="Nomor"><input className="field" disabled value={form.nomor} /></Field>
          <Field label="Jenis"><select className="field" value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value, program: e.target.value === 'Khotimin' ? 'Khotimin' : 'Biasa', tingkat: e.target.value === 'Khotimin' ? '' : form.tingkat })}><option>Tasmi'</option><option>Khotimin</option></select></Field>
          <Field label="Kelas / tingkat"><input className="field" disabled={form.jenis === 'Khotimin'} value={form.tingkat || ''} onChange={(e) => setForm({ ...form, tingkat: e.target.value })} placeholder="3" /></Field>
          <Field label="Program"><select className="field" disabled={form.jenis === 'Khotimin'} value={form.program} onChange={(e) => setForm({ ...form, program: e.target.value })}>{(form.jenis === 'Khotimin' ? ['Khotimin'] : ['Biasa','Takhassus','MAK']).map((p) => <option key={p}>{p}</option>)}</select></Field>
          <Field label="Muhaffidh"><select className="field" value={form.muhaffidh_id || ''} onChange={(e) => setForm({ ...form, muhaffidh_id: e.target.value })}><option value="">— pilih —</option>{muhaffidh.map((o) => <option key={o.id} value={o.id}>{o.nama}</option>)}</select></Field>
          <Field label="Mursyid"><select className="field" value={form.mursyid_id || ''} onChange={(e) => setForm({ ...form, mursyid_id: e.target.value })}><option value="">— pilih —</option>{mursyid.map((o) => <option key={o.id} value={o.id}>{o.nama}</option>)}</select></Field>
          <Field label="Wilayah"><select className="field" value={form.wilayah || ''} onChange={(e) => setForm({ ...form, wilayah: e.target.value })}>{wilayah.map((w) => <option key={w.nama}>{w.nama}</option>)}</select></Field>
          <Field label="Status"><select className="field" value={form.aktif} onChange={(e) => setForm({ ...form, aktif: Number(e.target.value) })}><option value={1}>Aktif</option><option value={0}>Nonaktif</option></select></Field>
        </div>
        <div className="kaki-modal"><button className="btn sekunder" onClick={() => setForm(null)}>Batal</button><button className="btn" onClick={simpanForm}>Simpan</button></div>
      </Modal>}

      {dialog && <Modal judul={({ pindah: 'Pindahkan santri', bubar: 'Bubarkan kelompok', alihkan: 'Alihkan kelompok', hapus: 'Hapus semua kelompok', wilayah: 'Wilayah', akhiri: 'Akhiri alihan' })[dialog.jenis]} tutup={() => setDialog(null)} lebar>
        {dialog.jenis === 'pindah' && <>
          <p className="mutlah">Pilih santri dan kelompok tujuan.</p>
          <div className="form-grid">
            <Field label="Santri"><select className="field" value={dialog.nis || ''} onChange={(e) => setDialog({ ...dialog, nis: e.target.value })}><option value="">— pilih —</option>{santri.map((s) => <option key={s.nis} value={s.nis}>{s.nis} — {s.nama}</option>)}</select></Field>
            <Field label="Kelompok tujuan"><select className="field" value={dialog.kelompok_id || ''} onChange={(e) => setDialog({ ...dialog, kelompok_id: e.target.value })}><option value="">— belum ditempatkan —</option>{data.filter((k) => k.aktif && k.id !== dialog.kelompok_id).map((k) => <option key={k.id} value={k.id}>{k.nomor} · {k.jenis}</option>)}</select></Field>
          </div>
          <label className="chip" style={{ marginTop: 12 }}><input type="checkbox" checked={!!dialog.sesuaikan} onChange={(e) => setDialog({ ...dialog, sesuaikan: e.target.checked })} /> Sesuaikan mursyid dengan kelompok baru</label>
        </>}
        {dialog.jenis === 'bubar' && <>
          <Field label="Alasan"><input className="field" value={dialog.alasan} onChange={(e) => setDialog({ ...dialog, alasan: e.target.value })} placeholder="Muhaffidh berhenti mengabdi" /></Field>
          <div style={{ maxHeight: 260, overflow: 'auto', marginTop: 10 }}>
            <Tabel kolom={[['NIS','nis'],['Nama','nama'],{ judul: 'Kelompok tujuan', render: (s) => <select className="field" value={dialog.pindahan?.[s.nis] || ''} onChange={(e) => setDialog({ ...dialog, pindahan: { ...dialog.pindahan, [s.nis]: e.target.value } })}><option value="">— belum ditempatkan —</option>{data.filter((k) => k.id !== dialog.id && k.aktif).map((k) => <option key={k.id} value={k.id}>{k.nomor}</option>)}</select> }]} baris={anggota(dialog.id)} />
          </div>
        </>}
        {dialog.jenis === 'alihkan' && <div className="form-grid">
          <Field label="Muhaffidh penerima"><select className="field" value={dialog.body.penerima_id} onChange={(e) => setDialog({ ...dialog, body: { ...dialog.body, penerima_id: e.target.value } })}><option value="">— pilih —</option>{muhaffidh.filter((o) => o.id !== data.find((k) => k.id === dialog.id)?.muhaffidh_id).map((o) => <option key={o.id} value={o.id}>{o.nama}</option>)}</select></Field>
          <Field label="Mulai"><input className="field" type="date" value={dialog.body.mulai} onChange={(e) => setDialog({ ...dialog, body: { ...dialog.body, mulai: e.target.value } })} /></Field>
          <Field label="Selesai"><input className="field" type="date" value={dialog.body.selesai} onChange={(e) => setDialog({ ...dialog, body: { ...dialog.body, selesai: e.target.value } })} /></Field>
          <Field label="Alasan"><input className="field" value={dialog.body.alasan} onChange={(e) => setDialog({ ...dialog, body: { ...dialog.body, alasan: e.target.value } })} /></Field>
        </div>}
        {dialog.jenis === 'hapus' && <p>Semua kelompok tahun berjalan akan dihapus dan santri menjadi belum berkelompok. Data santri dan asatidz tidak dihapus.</p>}
        {dialog.jenis === 'wilayah' && <>
          <Tabel kolom={[['Nama','nama'],['Dipakai','jumlah'],{ judul: 'Aksi', render: (w) => w.jumlah ? '—' : <button className="btn bahaya kecil" onClick={() => jalankan({ ...dialog, hapus: true, nama: w.nama })}>Hapus</button> }]} baris={wilayah} />
          <div style={{ marginTop: 12, display: 'flex', gap: 8 }}><input className="field" placeholder="Nama wilayah baru" id="wilBaru" /><button className="btn" onClick={() => { const v = document.getElementById('wilBaru').value.trim(); if (v) jalankan({ ...dialog, nama: v }); }}>Tambah</button></div>
        </>}
        {dialog.jenis === 'akhiri' && <p>Akhiri pengalihan kelompok ini?</p>}
        <div className="kaki-modal"><button className="btn sekunder" onClick={() => setDialog(null)}>Batal</button>
          <button className="btn" onClick={dialog.jenis === 'wilayah' ? () => setDialog(null) : () => jalankan()}>{dialog.jenis === 'wilayah' ? 'Tutup' : 'Lanjutkan'}</button></div>
      </Modal>}

      {impor && <Modal judul={impor.jenis === 'kelompok' ? 'Impor Kelompok' : 'Impor Penempatan'} tutup={() => { setImpor(null); setPreview(null); }} lebar>
        <div className="pesan info">{impor.jenis === 'kelompok'
          ? 'Kolom: Jenis;Kelas;Program;Muhaffidh;Mursyid;Wilayah. Muhaffidh/Mursyid dicocokkan berdasarkan nama.'
          : 'Kolom: NIS;Muhaffidh;Mursyid. Muhaffidh dicocokkan ke kelompok yang diasuhnya.'}</div>
        <Field label="Template CSV">
          <pre className="field" style={{ whiteSpace: 'pre-wrap', fontSize: 11, marginBottom: 6 }}>{impor.jenis === 'kelompok'
            ? "Jenis;Kelas;Program;Muhaffidh;Mursyid;Wilayah\nTasmi';3;Takhassus;Ust. Fulan bin fulan;Ust. Fulan bin fulan;Majlis\nKhotimin;Lintas;Khotimin;Ust. Fulan bin fulan;Ust. Fulan bin fulan;Aula Mini"
            : 'NIS;Muhaffidh;Mursyid\n32024005481;Ust. Fulan bin fulan;Ust. Fulan bin fulan\n32024005482;Ust. Fulan bin fulan;'}</pre>
          <div className="baris-aksi">
            <button className="btn sekunder kecil" onClick={() => salin(impor.jenis === 'kelompok'
              ? "Jenis;Kelas;Program;Muhaffidh;Mursyid;Wilayah\nTasmi';3;Takhassus;Ust. Fulan bin fulan;Ust. Fulan bin fulan;Majlis"
              : 'NIS;Muhaffidh;Mursyid\n32024005481;Ust. Fulan bin fulan;Ust. Fulan bin fulan')}>Salin template</button>
            <button className="btn sekunder kecil" onClick={() => unduhCsv(impor.jenis === 'kelompok' ? 'contoh-kelompok.csv' : 'contoh-penempatan.csv', impor.jenis === 'kelompok'
              ? "Jenis;Kelas;Program;Muhaffidh;Mursyid;Wilayah\r\nTasmi';3;Takhassus;Ust. Fulan bin fulan;Ust. Fulan bin fulan;Majlis"
              : 'NIS;Muhaffidh;Mursyid\r\n32024005481;Ust. Fulan bin fulan;Ust. Fulan bin fulan')}>Unduh template</button>
          </div>
        </Field>
        <div style={{ height: 10 }} />
        <PemisahCsv onData={setCsv} />
        <textarea className="field" style={{ minHeight: 110, marginTop: 8 }} value={csv} onChange={(e) => setCsv(e.target.value)} />
        <div className="kaki-modal impor"><button className="btn" onClick={cekImpor}>Periksa</button>{preview && <button className="btn" disabled={!preview.valid || menyimpan} onClick={simpanImpor}>{menyimpan ? 'Menyimpan…' : `Simpan ${preview.valid} baris`}</button>}</div>
        {preview && <><div className="stat-grid">{[['Valid',preview.valid],['Baru',preview.baru || 0],['Diperbarui',preview.diperbarui || 0],['Galat',preview.galat]].map(([l,n])=><div className="stat" key={l}><div className="label">{l}</div><div className="nilai">{n}</div></div>)}</div>
          <div style={{ maxHeight: 260, overflow: 'auto' }}><Tabel kolom={[['Baris','baris'],...Object.keys(preview.baris[0] || {}).filter((k) => ['nis','nama','kelas','jenis','program','muhaffidh','mursyid','wilayah'].includes(k)).map((k) => ({ judul: k, data: k })),{ judul: 'Hasil', render: (b) => b.errors?.length ? <span style={{ color: 'var(--bahaya)' }}>{b.errors.join(' ')}</span> : b.action || 'Baru' }]} baris={preview.baris} /></div></>}
      </Modal>}
    </>
  );
}

/* ============================== Alihkan =============================== */
export function AlihanPage({ user }) {
  const [kelompok, setKelompok] = useState([]);
  const [alihan, setAlihan] = useState([]);
  const [orang, setOrang] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [cari, setCari] = useState('');
  const admin = user.peran.includes('admin') || user.peran.includes('super_admin') || user.peran.includes('sekretaris');

  const muat = () => Promise.all([api('/master/kelompok'), api('/master/alihan'), api('/orang')])
    .then(([k, a, o]) => { setKelompok(k); setAlihan(a); setOrang(o); }).catch((e) => toast(e.message, 'galat'));
  useEffect(() => { muat(); }, []);

  const hariIniStr = () => new Date().toISOString().slice(0, 10);
  const namaOrang = (id) => orang.find((o) => o.id === id)?.nama || '—';
  const namaKelompok = (id) => kelompok.find((k) => k.id === id)?.nama || '—';
  const tasmi = kelompok.filter((k) => (k.jenis || "Tasmi'") === "Tasmi'" || k.jenis === 'Tasmi');
  const aktifAlihan = alihan.filter((a) => a.status === 'Aktif');
  const dialihkan = new Set(aktifAlihan.map((a) => a.kelompok_id));

  const baris = tasmi.filter((k) => {
    const q = cari.trim().toLowerCase();
    if (!q) return true;
    return `${k.nama} ${k.nama_muhaffidh || ''} ${k.nomor || ''}`.toLowerCase().includes(q);
  });

  async function jalankan(d = dialog) {
    try {
      await api(`/master/kelompok/alihkan/${d.id}`, { method: 'POST', body: d.body });
      setDialog(null); await muat(); toast('Kelompok dialihkan.');
    } catch (e) { toast(e.message, 'galat'); }
  }
  async function akhiri(a) {
    try { await api(`/master/alihan/${a.id}/akhiri`, { method: 'POST', body: {} }); await muat(); toast('Alihan diakhiri.'); }
    catch (e) { toast(e.message, 'galat'); }
  }

  return (
    <>
      <div className="kepala-halaman"><div><h2>Alihkan</h2><p>Alihkan santri kelompok tasmi' sementara saat muhaffidh tidak hadir, agar muhaffidh penerima bisa mengisi data dari akunnya.</p></div></div>

      {!admin && <div className="pesan peringatan">Anda hanya bisa melihat. Hanya admin/sekretaris yang dapat mengalihkan.</div>}

      {aktifAlihan.length > 0 && <div className="kartu tanpa-padding" style={{ marginBottom: 12 }}>
        <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--garis)' }}><strong>Alihan aktif</strong></div>
        <Tabel kolom={[
          { judul: 'Kelompok', render: (a) => namaKelompok(a.kelompok_id) },
          { judul: 'Penerima (muhaffidh)', render: (a) => namaOrang(a.penerima_id) },
          { judul: 'Mulai', data: 'mulai' }, { judul: 'Selesai', data: 'selesai' },
          { judul: 'Sesi', render: (a) => a.sesi === 'pagi' ? 'Pagi' : a.sesi === 'sore' ? 'Sore' : 'Pagi & Sore' },
          { judul: 'Alasan', data: 'alasan' }, { judul: 'Status', render: (a) => <Badge teks={a.status} warna="kuning" /> },
          { judul: 'Aksi', render: (a) => admin ? <button className="btn sekunder kecil" onClick={() => akhiri(a)}>Akhiri alihan</button> : '—' },
        ]} baris={aktifAlihan} kosong="Belum ada alihan aktif." />
      </div>}

      <div className="kartu tanpa-padding">
        <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--garis)', display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <strong>Kelompok Tasmi'</strong>
          <input className="field" style={{ maxWidth: 280 }} placeholder="Cari kelompok / muhaffidh..." value={cari} onChange={(e) => setCari(e.target.value)} />
        </div>
        <Tabel cari={false} kolom={[
          { judul: 'Kelompok', render: (k) => k.nama },
          { judul: 'Muhaffidh', render: (k) => k.nama_muhaffidh || '—' },
          { judul: 'Santri', render: (k) => kelompok.find((x) => x.id === k.id)?.jumlah_santri ?? '—' },
          { judul: 'Status', render: (k) => dialihkan.has(k.id) ? <Badge teks="Sedang dialihkan" warna="kuning" /> : <Badge teks="Normal" warna="hijau" /> },
          { judul: 'Aksi', render: (k) => admin ? <button className="btn kecil" onClick={() => setDialog({ id: k.id, body: { target_kelompok_id: '', mulai: hariIniStr(), selesai: '', alasan: '', sesi: 'pagi,sore' } })}>Alihkan</button> : '—' },
        ]} baris={baris} kosong="Belum ada kelompok tasmi'." />
      </div>

      {dialog && <Modal judul={`Alihkan ${namaKelompok(dialog.id)}`} tutup={() => setDialog(null)}>
        <div className="pesan info" style={{ marginBottom: 12 }}>Muhaffidh tidak bisa hadir? Pilih kelompok tasmi' tujuan. Muhaffidh penerima akan bisa mengakses santri yang dialihkan dari akunnya sebagai muhaffidh selama periode ini.</div>
        <div className="form-grid">
          <Field label="Kelompok tujuan"><select className="field" value={dialog.body.target_kelompok_id} onChange={(e) => setDialog({ ...dialog, body: { ...dialog.body, target_kelompok_id: e.target.value } })}>
            <option value="">— pilih kelompok —</option>
            {tasmi.filter((k) => k.id !== dialog.id).map((k) => <option key={k.id} value={k.id}>{k.nama} · {k.nama_muhaffidh || '—'}</option>)}
          </select></Field>
          <Field label="Sesi alihan"><select className="field" value={dialog.body.sesi} onChange={(e) => setDialog({ ...dialog, body: { ...dialog.body, sesi: e.target.value } })}>
            <option value="pagi,sore">Pagi & Sore</option><option value="pagi">Pagi saja</option><option value="sore">Sore saja</option>
          </select></Field>
          <Field label="Mulai"><input className="field" type="date" value={dialog.body.mulai} onChange={(e) => setDialog({ ...dialog, body: { ...dialog.body, mulai: e.target.value } })} /></Field>
          <Field label="Selesai"><input className="field" type="date" value={dialog.body.selesai} onChange={(e) => setDialog({ ...dialog, body: { ...dialog.body, selesai: e.target.value } })} /></Field>
          <div style={{ gridColumn: '1 / -1' }}><label className="label">Alasan</label><input className="field" value={dialog.body.alasan} onChange={(e) => setDialog({ ...dialog, body: { ...dialog.body, alasan: e.target.value } })} placeholder="mis. muhaffidh sakit / sesi tertentu" /></div>
        </div>
        <div className="kaki-modal"><button className="btn sekunder" onClick={() => setDialog(null)}>Batal</button><button className="btn" onClick={() => jalankan()}>Lanjutkan</button></div>
      </Modal>}
    </>
  );
}

/* ============================== Pengaturan ============================== */
const HARI_SESI = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const SESI_URUT = ['pagi', 'sore', 'malam'];
const SESI_DEFAULT_KLIEN = {
  katalog: [
    { id: 'pagi', nama: 'Pagi', aktif: 1, urutan: 1 },
    { id: 'sore', nama: 'Sore', aktif: 1, urutan: 2 },
    { id: 'malam', nama: 'Malam', aktif: 1, urutan: 3 },
  ],
  per_hari: { 0: ['pagi', 'sore'], 1: ['pagi', 'sore'], 2: ['pagi', 'malam'], 3: ['pagi', 'sore'], 4: ['pagi'], 5: [], 6: ['pagi', 'sore'] },
  full_sebelum_uhq: { aktif: 0, hari: 7, sesi: ['pagi', 'sore', 'malam'] },
};
const salinCfg = (v) => JSON.parse(JSON.stringify(v));
function normalisasiCfgKlien(cfg) {
  const dasar = salinCfg(SESI_DEFAULT_KLIEN);
  return {
    katalog: Array.isArray(cfg?.katalog) && cfg.katalog.length ? cfg.katalog : dasar.katalog,
    per_hari: { ...dasar.per_hari, ...(cfg?.per_hari || {}) },
    full_sebelum_uhq: { ...dasar.full_sebelum_uhq, ...(cfg?.full_sebelum_uhq || {}) },
  };
}

export function PengaturanPage({ user }) {
  const [data, setData] = useState(null);
  const [kunci, setKunci] = useState(null);
  const [teks, setTeks] = useState('');
  const [penanda, setPenanda] = useState([]);
  const [cfg, setCfg] = useState(null);
  const admin = user.peran.includes('admin') || user.peran.includes('super_admin');
  const muat = () => Promise.all([api('/master/pengaturan'), api('/orang/penanda-tangan')]).then(([p, t]) => {
    setData(p); setPenanda(t);
    setCfg(normalisasiCfgKlien(p.sesi_tasmi));
  }).catch((e) => toast(e.message, 'galat'));
  useEffect(() => { muat(); }, []);

  const namaSesi = (id) => cfg?.katalog.find((k) => k.id === id)?.nama || id;
  const aktifSesi = (id) => !!cfg?.katalog.find((k) => k.id === id)?.aktif;
  const punyaSesi = (hari, id) => (cfg?.per_hari?.[hari] || []).includes(id);

  function ubahKatalog(id, aktif) {
    setCfg((c) => ({ ...c, katalog: c.katalog.map((k) => k.id === id ? { ...k, aktif: aktif ? 1 : 0 } : k) }));
  }
  function ubahHari(hari, id, aktif) {
    setCfg((c) => {
      const lama = c.per_hari?.[hari] || [];
      const baru = aktif ? [...new Set([...lama, id])] : lama.filter((x) => x !== id);
      return { ...c, per_hari: { ...c.per_hari, [hari]: SESI_URUT.filter((x) => baru.includes(x)) } };
    });
  }
  function ubahFull(patch) { setCfg((c) => ({ ...c, full_sebelum_uhq: { ...c.full_sebelum_uhq, ...patch } })); }

  async function simpanSesi() {
    try {
      await api('/master/pengaturan/sesi_tasmi', { method: 'PUT', body: cfg });
      toast('Pengaturan sesi tasmi disimpan.');
      await muat();
    } catch (e) { toast(e.message, 'galat'); }
  }

  return (
    <>
      <div className="kepala-halaman"><div><h2>Pengaturan</h2><p>Identitas, aturan nilai, rubrik, sesi tasmi, dan penanda tangan.</p></div></div>

      {cfg && <div className="kartu" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div><h3 style={{ margin: 0 }}>Sesi Tasmi'</h3>
            <p className="mutlah" style={{ margin: '4px 0 0' }}>Sesi tidak dijadikan aturan sistem. Admin menentukan sesi mana yang ada pada tiap hari; kalender mengikuti aturan ini dan tetap bisa diubah per tanggal.</p></div>
          {admin && <button className="btn kecil" onClick={simpanSesi}>Simpan sesi</button>}
        </div>

        <div style={{ marginTop: 12 }}>
          <strong>Katalog sesi</strong>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 6 }}>
            {cfg.katalog.map((k) => <label key={k.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={!!k.aktif} disabled={!admin} onChange={(e) => ubahKatalog(k.id, e.target.checked)} />
              {k.nama}
            </label>)}
          </div>
          <p className="mutlah" style={{ margin: '6px 0 0' }}>Sesi yang tidak dicentang tidak akan muncul di kalender maupun input setoran.</p>
        </div>

        <div style={{ marginTop: 14 }}>
          <strong>Aturan sesi per hari</strong>
          <div className="tabel-wrap" style={{ marginTop: 6 }}><table className="tabel">
            <thead><tr><th>Hari</th>{SESI_URUT.map((x) => <th key={x} style={{ textAlign: 'center' }}>{namaSesi(x)}</th>)}</tr></thead>
            <tbody>{HARI_SESI.map((nama, hari) => <tr key={hari}>
              <td><strong>{nama}</strong></td>
              {SESI_URUT.map((x) => <td key={x} style={{ textAlign: 'center' }}>
                <input type="checkbox" checked={punyaSesi(hari, x)} disabled={!admin || !aktifSesi(x)}
                  onChange={(e) => ubahHari(hari, x, e.target.checked)} />
              </td>)}
            </tr>)}</tbody>
          </table></div>
          <p className="mutlah" style={{ margin: '6px 0 0' }}>Contoh bawaan: Selasa Pagi + Malam; Kamis Pagi; Jumat libur. Jadwal UHQ dan libur pondok tetap diproses saat kalender dibangkitkan.</p>
        </div>

        <div style={{ marginTop: 14 }}>
          <strong>Sesi penuh sebelum UHQ</strong>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginTop: 6 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={!!cfg.full_sebelum_uhq?.aktif} disabled={!admin}
                onChange={(e) => ubahFull({ aktif: e.target.checked ? 1 : 0 })} /> Aktifkan
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input className="field" type="number" min="1" max="30" style={{ width: 80 }} value={cfg.full_sebelum_uhq?.hari || 7} disabled={!admin}
                onChange={(e) => ubahFull({ hari: Number(e.target.value) || 7 })} /> hari sebelum UHQ
            </label>
            {SESI_URUT.map((x) => <label key={x} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={(cfg.full_sebelum_uhq?.sesi || []).includes(x)} disabled={!admin || !aktifSesi(x)}
                onChange={(e) => { const lama = cfg.full_sebelum_uhq?.sesi || []; const baru = e.target.checked ? [...new Set([...lama, x])] : lama.filter((y) => y !== x); ubahFull({ sesi: SESI_URUT.filter((y) => baru.includes(y)) }); }} />
              {namaSesi(x)}
            </label>)}
          </div>
          <p className="mutlah" style={{ margin: '6px 0 0' }}>Jika aktif, semua hari efektif dalam rentang tersebut memakai sesi penuh (bawaan Pagi + Sore + Malam). Kalender per tanggal tetap bisa menimpa.</p>
        </div>
      </div>}

      <div className="kartu"><h3 style={{ marginTop: 0 }}>Penanda Tangan</h3>
        <p className="mutlah">Hanya pemegang peran mudir. Nama tidak disunting di halaman ini.</p>
        <Tabel kolom={['Nama','Peran'].map((j) => ({ judul: j, data: j === 'Nama' ? 'nama' : 'peran', render: j === 'Peran' ? (r) => r.peran.join(', ') : undefined }))} baris={penanda} />
      </div>
      <div className="grid-dua">{data && Object.entries(data).filter(([k]) => k !== 'sesi_tasmi').map(([k, v]) => <div className="kartu" key={k}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}><h3 style={{ margin: 0 }}>{k.replace(/_/g, ' ')}</h3>
          {admin && <button className="btn sekunder kecil" onClick={() => { setKunci(k); setTeks(JSON.stringify(v, null, 2)); }}>Ubah</button>}</div>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, color: 'var(--teks-2)', maxHeight: 180, overflow: 'auto' }}>{JSON.stringify(v, null, 2)}</pre>
      </div>)}</div>
      {kunci && <Modal judul={`Ubah ${kunci}`} tutup={() => setKunci(null)} lebar>
        <textarea className="field" style={{ minHeight: 320, fontFamily: 'monospace' }} value={teks} onChange={(e) => setTeks(e.target.value)} />
        <div className="kaki-modal"><button className="btn sekunder" onClick={() => setKunci(null)}>Batal</button><button className="btn" onClick={async () => { try { await api(`/master/pengaturan/${kunci}`, { method: 'PUT', body: JSON.parse(teks) }); setKunci(null); muat(); toast('Pengaturan disimpan.'); } catch (e) { toast(e.message, 'galat'); } }}>Simpan</button></div>
      </Modal>}
    </>
  );
}

/* =============================== Akun Saya ============================== */
export function AkunSayaPage({ user, onRefresh }) {
  const [profil, setProfil] = useState(null);
  const [sandi, setSandi] = useState({ lama: '', baru: '', ulang: '' });
  useEffect(() => { api('/orang/akun-saya/profil').then(setProfil).catch((e) => toast(e.message, 'galat')); }, []);
  return (
    <>
      <div className="kepala-halaman"><div><h2>Akun Saya</h2><p>Halaman pribadi: identitas terbaca, email/HP opsional, dan ganti sandi.</p></div></div>
      {profil && <div className="kartu"><div className="form-grid">
        <Field label="ID"><input className="field" disabled value={profil.id} /></Field>
        <Field label="Nama"><input className="field" disabled value={profil.nama} /></Field>
        <Field label="Username"><input className="field" disabled value={profil.akun?.username || ''} /></Field>
        <Field label="Peran"><input className="field" disabled value={profil.peran.join(', ')} /></Field>
        <Field label="Status"><input className="field" disabled value={`${profil.status}${profil.sandiAwal ? ' · sandi awal' : ''}`} /></Field>
        <Field label="Email"><input className="field" value={profil.email || ''} onChange={(e) => setProfil({ ...profil, email: e.target.value })} /></Field>
        <Field label="No. HP"><input className="field" value={profil.telepon || ''} onChange={(e) => setProfil({ ...profil, telepon: e.target.value })} /></Field>
      </div><div style={{ marginTop: 14 }}><button className="btn" onClick={async () => { try { await api('/orang/akun-saya/profil', { method: 'PUT', body: { email: profil.email, telepon: profil.telepon } }); toast('Profil tersimpan.'); onRefresh?.(); } catch (e) { toast(e.message, 'galat'); } }}>Simpan kontak</button></div></div>}
      <div className="kartu"><h3 style={{ marginTop: 0 }}>Ganti sandi</h3>
        <div className="form-grid">
          <Field label="Sandi lama"><input className="field" type="password" value={sandi.lama} onChange={(e) => setSandi({ ...sandi, lama: e.target.value })} /></Field>
          <Field label="Sandi baru" hint="Minimal 8 karakter, bukan password123, bukan username."><input className="field" type="password" value={sandi.baru} onChange={(e) => setSandi({ ...sandi, baru: e.target.value })} /></Field>
          <Field label="Ulangi sandi baru"><input className="field" type="password" value={sandi.ulang} onChange={(e) => setSandi({ ...sandi, ulang: e.target.value })} /></Field>
        </div>
        <div style={{ marginTop: 12 }}><button className="btn" onClick={async () => { try { await api('/auth/ganti-sandi', { method: 'POST', body: { sandi_lama: sandi.lama, sandi_baru: sandi.baru, ulang: sandi.ulang } }); toast('Sandi diganti.'); setSandi({ lama: '', baru: '', ulang: '' }); } catch (e) { toast(e.message, 'galat'); } }}>Ganti sandi</button></div>
        <p className="mutlah" style={{ marginTop: 10 }}>Sandi awal: password123.</p>
      </div>
    </>
  );
}
