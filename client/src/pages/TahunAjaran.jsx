import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Modal, Field, Tabel, Badge, toast } from '../components/ui.jsx';

const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const HARI = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
const SESI_NAMA = { pagi: 'Pagi', sore: 'Sore', malam: 'Malam' };
const SESI_URUT = ['pagi', 'sore', 'malam'];
const labelSesi = (h) => {
  if (!h) return 'belum dibangkitkan';
  const ids = SESI_URUT.filter((x) => Number(h[`sesi_${x}`]));
  if (ids.length) return ids.map((x) => SESI_NAMA[x]).join(' + ');
  return h.sumber === 'manual' ? 'Libur' : (h.keterangan || 'Libur');
};
const tglPendek = (s) => s ? `${s.slice(8, 10)} ${BULAN[Number(s.slice(5, 7)) - 1] || ''} ${s.slice(0, 4)}` : 'â€”';
const warnaStatus = { rencana: '', terbuka: 'hijau', terkunci: 'kuning', disetujui: 'biru' };
const labelStatus = { rencana: 'Rencana', terbuka: 'Terbuka', terkunci: 'Terkunci', disetujui: 'Disetujui' };

export default function TahunAjaranPage({ user }) {
  const [tab, setTab] = useState('tahun');
  const [tahun, setTahun] = useState([]);
  const [periode, setPeriode] = useState([]);
  const [kalender, setKalender] = useState([]);
  const [bulan, setBulan] = useState(new Date().toISOString().slice(0, 7));
  const [dialog, setDialog] = useState(null);
  const [detail, setDetail] = useState(null);
  const [sesiCfg, setSesiCfg] = useState(null);
  const [hariUbah, setHariUbah] = useState(null);
  const staf = user.peran.some((p) => ['admin', 'sekretaris', 'super_admin'].includes(p));
  const su = user.peran.includes('super_admin');
  const aktif = tahun.find((t) => t.status === 'Aktif');

  const muatTahun = () => api('/master/tahun').then(setTahun).catch((e) => toast(e.message, 'galat'));
  const muatPeriode = () => api(`/periode${aktif ? `?tahun=${aktif.id}` : ''}`).then(setPeriode).catch((e) => toast(e.message, 'galat'));
  const muatKalender = () => api(`/periode/kalender/list?dari=${bulan}-01&sampai=${bulan}-31`).then(setKalender).catch((e) => toast(e.message, 'galat'));
  useEffect(() => { muatTahun(); }, []);
  useEffect(() => { if (tab === 'periode') muatPeriode(); if (tab === 'kalender') muatKalender(); }, [tab, tahun]);
  useEffect(() => { if (tab === 'kalender') api('/periode/kalender/konfigurasi').then(setSesiCfg).catch(() => {}); }, [tab]);

  async function aksi(fn, pesan) {
    try { await fn(); toast(pesan); setDialog(null); setHariUbah(null); await muatTahun(); if (tab === 'periode') muatPeriode(); if (tab === 'kalender') muatKalender(); }
    catch (e) { toast(e.message, 'galat'); }
  }
  async function buatPeriode() {
    if (!aktif) return toast('Aktifkan dulu satu tahun ajaran.', 'galat');
    const ada = periode.filter((p) => p.tahun_id === aktif.id);
    if (ada.length) return;
    try {
      await Promise.all([1, 2, 3, 4].map((i) => api('/periode', { method: 'POST', body: {
        id: `MID-${aktif.id}-${i}`, jenis: 'mid', nama: `Mid ${i}`, tahun_ajaran: aktif.nama,
        tahun_id: aktif.id, urutan: i, tanggal_mulai: '', tanggal_selesai: '',
      } })));
      await muatPeriode(); toast('Empat Mid dibuat (Rencana).');
    } catch (e) { toast(e.message, 'galat'); }
  }
  const geserBulan = (n) => {
    const [y, m] = bulan.split('-').map(Number);
    const d = new Date(y, m - 1 + n, 1);
    setBulan(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  return (
    <>
      <div className="kepala-halaman">
        <div><h2>Kalender Pendidikan</h2><p>Tahun ajaran, empat Mid, hari efektif, dan sesi dalam satu menu.</p></div>
        <div className="baris-aksi">{staf && tab === 'tahun' && <button className="btn" onClick={() => setDialog({ jenis: 'baru' })}>+ Tahun ajaran</button>}</div>
      </div>

      <div className="tabs">
        {[['tahun','Tahun Ajaran'],['periode','Periode'],['kalender','Kalender']].map(([k, n]) => <button key={k} className={tab === k ? 'aktif' : ''} onClick={() => setTab(k)}>{n}</button>)}
      </div>

      {tab === 'tahun' && <div className="grid-dua">
        {tahun.slice().reverse().map((t) => <div className="kartu" key={t.id}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <div><h3 style={{ margin: 0, fontSize: 17 }}>{t.nama} <Badge teks={t.status} warna={t.status === 'Aktif' ? 'hijau' : t.status === 'Ditutup' ? 'merah' : 'kuning'} /></h3>
              <p className="mutlah">Mulai {tglPendek(t.mulai)}{t.ditutup_pada ? ` Â· ditutup ${tglPendek(t.ditutup_pada)}` : ''}{t.catatan ? ` Â· ${t.catatan}` : ''}</p></div>
            <div className="baris-aksi">
              {t.status !== 'Aktif' && t.status !== 'Ditutup' && staf && <button className="btn kecil" onClick={() => aksi(() => api(`/master/tahun/${t.id}/aktifkan`, { method: 'POST', body: {} }), 'Tahun diaktifkan.')}>Aktifkan</button>}
              {t.status === 'Aktif' && su && <button className="btn bahaya kecil" onClick={() => setDialog({ jenis: 'tutup', id: t.id, nama: t.nama })}>Tutup tahun</button>}
              {t.status === 'Ditutup' && su && <button className="btn kecil" onClick={() => setDialog({ jenis: 'buka', id: t.id, nama: t.nama })}>Buka kembali</button>}
            </div>
          </div>
          <div className="stat-grid" style={{ marginTop: 12, marginBottom: 0 }}>
            {[[t.jumlah_santri,'Santri'],[t.jumlah_kelompok,'Kelompok']].map(([n,l])=><div className="stat" key={l}><div className="label">{l}</div><div className="nilai">{n}</div></div>)}
          </div>
        </div>)}
        {!tahun.length && <div className="kartu kosong">Belum ada tahun ajaran. {staf ? 'Buat tahun pertama.' : 'Hubungi Staf BMTK.'}</div>}
      </div>}

            {tab === 'periode' && <>
        <div className="baris-aksi" style={{ marginBottom: 12 }}>
          <span className="mutlah">Tahun: <strong>{aktif?.nama || '-'}</strong></span>
          {staf && !periode.length && <button className="btn" onClick={buatPeriode}>Bangkitkan 4 Mid</button>}
        </div>
        <div className="grid-dua" style={{ gap: 14 }}>
          {[1, 2, 3, 4].map((ur) => {
            const p = periode.find((x) => x.urutan === ur);
            const sem = ur <= 2 ? 'Semester 1' : 'Semester 2';
            return <div className="kartu" key={ur}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 18 }}>{p?.nama || `Mid ${ur}`}</h3>
                  <div className="mutlah">{sem}</div>
                </div>
                {p ? <Badge teks={labelStatus[p.status] || p.status} warna={warnaStatus[p.status]} /> : <Badge teks="Belum dibuat" />}
              </div>
              {p ? <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                  <div><div className="mutlah" style={{ fontSize: 12 }}>Mulai</div><strong>{p.tanggal_mulai ? tglPendek(p.tanggal_mulai) : 'Belum diatur'}</strong></div>
                  <div><div className="mutlah" style={{ fontSize: 12 }}>Selesai</div><strong>{p.tanggal_selesai ? tglPendek(p.tanggal_selesai) : 'Belum diatur'}</strong></div>
                  <div><div className="mutlah" style={{ fontSize: 12 }}>Sesi acuan</div><strong>{p.sesi_acuan || 0}</strong></div>
                  <div><div className="mutlah" style={{ fontSize: 12 }}>Status</div><strong>{labelStatus[p.status] || p.status}</strong></div>
                </div>
                <div className="baris-aksi" style={{ flexWrap: 'wrap' }}>
                  <button className="btn sekunder kecil" onClick={async () => setDetail(await api(`/periode/${p.id}/detail`))}>Lihat</button>
                  {staf && <>
                    {p.status === 'rencana' && <button className="btn sekunder kecil" onClick={() => setDialog({ jenis: 'tanggal', id: p.id, nama: p.nama, mulai: p.tanggal_mulai, akhir: p.tanggal_selesai })}>Atur tanggal</button>}
                    {p.status === 'rencana' && p.tanggal_mulai && p.tanggal_selesai && <button className="btn kecil" onClick={() => aksi(() => api(`/periode/${p.id}/buka`, { method: 'POST', body: {} }), 'Mid dibuka, sesi dibangkitkan.')}>Buka</button>}
                    {p.status === 'terbuka' && <button className="btn kecil" onClick={() => setDialog({ jenis: 'alasan', judul: `Kunci ${p.nama}`, id: p.id, aksi: 'kunci' })}>Kunci</button>}
                    {p.status === 'terkunci' && <><button className="btn aksen kecil" onClick={() => setDialog({ jenis: 'alasan', judul: `Buka kunci ${p.nama}`, id: p.id, aksi: 'buka-kunci' })}>Buka kunci</button>
                      {(user.peran.includes('admin') || user.peran.includes('super_admin')) && <button className="btn kecil" onClick={() => aksi(() => api(`/periode/${p.id}/setujui`, { method: 'POST', body: {} }), 'Periode disetujui.')}>Setujui</button>}</>}
                    {p.status === 'disetujui' && (user.peran.includes('admin') || user.peran.includes('super_admin')) && <button className="btn bahaya kecil" onClick={() => setDialog({ jenis: 'alasan', judul: `Batal setuju ${p.nama}`, id: p.id, aksi: 'batal-setuju' })}>Batal setuju</button>}
                  </>}
                </div>
              </> : <p className="mutlah" style={{ margin: 0 }}>Belum ada Mid. Bangkitkan 4 Mid.</p>}
            </div>;
          })}
        </div>
      </>}

{tab === 'kalender' && <div className="kartu">
        <h3 style={{ marginTop: 0 }}>Kalender Efektif</h3>
        <p className="mutlah">Sesi mengikuti aturan di Pengaturan &rarr; Sesi Tasmi'. Klik tanggal untuk mengatur hari libur atau memilih sesi yang ada (mis. hanya Pagi + Malam). Jumat libur pondok.</p>
        <div className="baris-aksi" style={{ justifyContent: 'center', margin: '10px 0' }}>
          <button className="btn sekunder" onClick={() => geserBulan(-1)}>&#8249;</button>
          <strong style={{ minWidth: 170, textAlign: 'center' }}>{BULAN[Number(bulan.slice(5, 7)) - 1]} {bulan.slice(0, 4)}</strong>
          <button className="btn sekunder" onClick={() => geserBulan(1)}>&#8250;</button>
          {staf && <button className="btn kecil" onClick={async () => {
            try {
              const [y, m] = bulan.split('-').map(Number);
              const sampai = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
              await api('/periode/kalender/bangkitkan', { method: 'POST', body: { dari: `${bulan}-01`, sampai } });
              await muatKalender();
              toast('Kalender bulan ini dibangkitkan ulang.');
            } catch (e) { toast(e.message, 'galat'); }
          }}>Bangkitkan ulang bulan ini</button>}
        </div>
        <div className="baris-aksi" style={{ justifyContent: 'center', marginBottom: 10 }}>
          {SESI_URUT.map((x) => <span key={x} className="mutlah"><Badge teks={SESI_NAMA[x]} warna={x === 'pagi' ? 'hijau' : x === 'sore' ? 'kuning' : 'biru'} /></span>)}
          <span className="mutlah">Klik tanggal untuk mengubah.</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 5 }}>
          {HARI.map((h) => <div key={h} className="mutlah" style={{ textAlign: 'center', fontWeight: 700 }}>{h}</div>)}
          {Array.from({ length: new Date(Number(bulan.slice(0, 4)), Number(bulan.slice(5, 7)) - 1, 1).getDay() }, (_, i) => <div key={`k${i}`} />)}
          {Array.from({ length: new Date(Number(bulan.slice(0, 4)), Number(bulan.slice(5, 7)), 0).getDate() }, (_, i) => {
            const tanggal = `${bulan}-${String(i + 1).padStart(2, '0')}`;
            const h = kalender.find((x) => x.tanggal === tanggal);
            const efektif = h?.efektif;
            const label = labelSesi(h);
            return <button key={tanggal} className="btn sekunder" disabled={!staf}
              style={{ height: 66, flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-start', padding: 6, gap: 2,
                background: !h ? '' : (efektif ? 'rgba(22,121,75,.12)' : (h.sumber === 'manual' ? 'rgba(245,145,30,.14)' : 'var(--bg-3)')) }}
              title={`${tanggal} - ${label}${h?.keterangan ? ` - ${h.keterangan}` : ''}`}
              onClick={() => setHariUbah({ tanggal, keterangan: h?.keterangan || '', efektif: !!efektif,
                sesi_pagi: !!Number(h?.sesi_pagi), sesi_sore: !!Number(h?.sesi_sore), sesi_malam: !!Number(h?.sesi_malam) })}>
              <strong>{i + 1}</strong><span className="mutlah" style={{ fontSize: 10, lineHeight: 1.1 }}>{label}</span>
            </button>;
          })}
        </div>
        {sesiCfg && <p className="mutlah" style={{ marginTop: 10 }}>
          Aturan per hari: {['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map((n, i) => {
            const ids = sesiCfg.per_hari?.[i] || [];
            return `${n} ${ids.length ? ids.map((x) => SESI_NAMA[x] || x).join(' + ') : 'Libur'}`;
          }).join(' | ')}.
          {sesiCfg.full_sebelum_uhq?.aktif ? ` Sesi penuh (${sesiCfg.full_sebelum_uhq.sesi.map((x) => SESI_NAMA[x] || x).join(' + ')}) berlaku ${sesiCfg.full_sebelum_uhq.hari} hari sebelum UHQ.` : ''}
        </p>}
      </div>}

      {dialog && <Modal judul={({ baru: 'Tahun ajaran baru', tutup: `Tutup ${dialog.nama}`, buka: `Buka ${dialog.nama}`, tanggal: `Atur tanggal Â· ${dialog.nama}`, alasan: dialog.judul, hari: `Tanggal ${dialog.tanggal}` })[dialog.jenis]} tutup={() => setDialog(null)}>
        {dialog.jenis === 'baru' && <div className="form-grid">
          <Field label="Nama tahun ajaran" hint="Contoh: 2027/2028"><input className="field" id="thNama" placeholder="2027/2028" /></Field>
          <Field label="Tanggal mulai"><input className="field" type="date" id="thMulai" /></Field>
        </div>}
        {dialog.jenis === 'tutup' && <div className="form-grid">
          <Field label="Catatan penutupan Â· opsional"><input className="field" id="thCatatan" /></Field>
        </div>}
        {dialog.jenis === 'buka' && <Field label="Alasan"><input className="field" id="thAlasan" /></Field>}
        {dialog.jenis === 'tanggal' && <div className="form-grid">
          <Field label="Nama Mid"><input className="field" id="mdNama" defaultValue={dialog.nama} /></Field>
          <Field label="Mulai"><input className="field" type="date" id="mdMulai" defaultValue={dialog.mulai} /></Field>
          <Field label="Selesai"><input className="field" type="date" id="mdAkhir" defaultValue={dialog.akhir} /></Field>
        </div>}
        {dialog.jenis === 'alasan' && <Field label="Alasan" hint="Tindakan tercatat di riwayat."><textarea className="field" id="alText" /></Field>}
        <div className="kaki-modal"><button className="btn sekunder" onClick={() => setDialog(null)}>Batal</button>
          <button className="btn" onClick={() => {
            const val = (id) => document.getElementById(id)?.value || '';
            if (dialog.jenis === 'baru') return aksi(() => api('/master/tahun', { method: 'POST', body: { nama: val('thNama'), mulai: val('thMulai') } }), 'Tahun dibuat (Persiapan).');
            if (dialog.jenis === 'tutup') return aksi(() => api(`/master/tahun/${dialog.id}/tutup`, { method: 'POST', body: { catatan: val('thCatatan') } }), 'Tahun ditutup.');
            if (dialog.jenis === 'buka') return aksi(() => api(`/master/tahun/${dialog.id}/buka`, { method: 'POST', body: { alasan: val('thAlasan') } }), 'Tahun dibuka kembali.');
            if (dialog.jenis === 'tanggal') return aksi(() => api(`/periode/${dialog.id}`, { method: 'PUT', body: { nama: val('mdNama'), tanggal_mulai: val('mdMulai'), tanggal_selesai: val('mdAkhir') } }), 'Tanggal Mid disimpan.');
            if (dialog.jenis === 'alasan') return aksi(() => api(`/periode/${dialog.id}/${dialog.aksi}`, { method: 'POST', body: { alasan: val('alText') } }), 'Berhasil.');
          }}>Simpan</button></div>
      </Modal>}

      {hariUbah && <Modal judul={`Tanggal ${hariUbah.tanggal}`} tutup={() => setHariUbah(null)}>
        <p className="mutlah">Saat ini: {hariUbah.efektif ? 'hari efektif' : 'hari libur'}. Centang sesi yang ada; biarkan kosong untuk libur.</p>
        <div className="form-grid">
          <Field label="Sesi yang ada">
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', paddingTop: 6 }}>
              {SESI_URUT.map((x) => {
                const ada = sesiCfg?.katalog?.find((k) => k.id === x);
                const aktif = ada ? !!ada.aktif : true;
                return <label key={x} style={{ display: 'flex', alignItems: 'center', gap: 6, opacity: aktif ? 1 : 0.5 }}>
                  <input type="checkbox" disabled={!aktif} checked={!!hariUbah[`sesi_${x}`]}
                    onChange={(e) => setHariUbah({ ...hariUbah, [`sesi_${x}`]: e.target.checked })} />
                  {SESI_NAMA[x]}{aktif ? '' : ' (nonaktif)'}
                </label>;
              })}
            </div>
          </Field>
          <Field label="Keterangan (opsional)" hint="Mis. rapat, kegiatan pondok, atau libur sesi sore.">
            <input className="field" value={hariUbah.keterangan} onChange={(e) => setHariUbah({ ...hariUbah, keterangan: e.target.value })} />
          </Field>
        </div>
        <div className="kaki-modal">
          <button className="btn sekunder" onClick={() => setHariUbah(null)}>Batal</button>
          <button className="btn sekunder" onClick={() => aksi(() => api(`/periode/kalender/${hariUbah.tanggal}/ubah`, { method: 'POST', body: { action: 'otomatis', keterangan: hariUbah.keterangan } }), 'Dikembalikan otomatis.')}>Otomatis</button>
          <button className="btn bahaya" onClick={() => aksi(() => api(`/periode/kalender/${hariUbah.tanggal}/ubah`, { method: 'POST', body: { action: 'libur', keterangan: hariUbah.keterangan } }), 'Hari ditandai libur.')}>Jadikan libur</button>
          <button className="btn" onClick={() => aksi(() => api(`/periode/kalender/${hariUbah.tanggal}/ubah`, { method: 'POST', body: { action: 'simpan', keterangan: hariUbah.keterangan, sesi_pagi: hariUbah.sesi_pagi, sesi_sore: hariUbah.sesi_sore, sesi_malam: hariUbah.sesi_malam } }), 'Sesi hari disimpan.')}>Simpan sesi</button>
        </div>
      </Modal>}

      {detail && <Modal judul={`Detail Â· ${detail.nama}`} tutup={() => setDetail(null)}>
        <Tabel cari={false} kolom={[['Keterangan','label'],['Nilai','nilai']].map((c) => ({ judul: c[0], data: c[1] }))} baris={[
          { label: 'Status', nilai: labelStatus[detail.status] || detail.status },
          { label: 'Mulai', nilai: tglPendek(detail.tanggal_mulai) }, { label: 'Selesai', nilai: tglPendek(detail.tanggal_selesai) },
          { label: 'Hari efektif', nilai: detail.hari_efektif }, { label: 'Sesi acuan', nilai: detail.sesi_acuan },
          { label: 'Dibuka', nilai: detail.dibuka_pada ? `${tglPendek(detail.dibuka_pada)} Â· ${detail.dibuka_oleh || ''}` : 'â€”' },
          { label: 'Dikunci', nilai: detail.dikunci_pada ? `${tglPendek(detail.dikunci_pada)} Â· ${detail.dikunci_oleh || ''}` : 'â€”' },
          { label: 'Catatan', nilai: detail.catatan || 'â€”' },
          ...Object.entries(detail.sesi || {}).map(([k, v]) => ({ label: `Sesi ${k}`, nilai: v })),
        ]} />
      </Modal>}
    </>
  );
}

