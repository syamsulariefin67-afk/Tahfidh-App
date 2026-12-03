import React, { useEffect, useState } from 'react';
import { api } from './api.js';
import Login, { GantiSandi, Logo } from './pages/Login.jsx';
import { OrangPage, SantriPage, KelompokPage, PengaturanPage, AkunSayaPage, AlihanPage } from './pages/DataInduk.jsx';
import { PeriodePage, SetoranPage, RolingPage, TargetRubrikPage, RekapBmtkPage, KoreksiPage } from './pages/Operasional.jsx';
import { HasilPage, EvaluasiPage } from './pages/Hasil.jsx';
import UhqPage from './pages/Uhq.jsx';
import TahunAjaranPage from './pages/TahunAjaran.jsx';
import Beranda from './pages/Beranda.jsx';
import RubrikMidPage from './pages/RubrikMid.jsx';
import { toast } from './components/ui.jsx';

const MENU = [
  { grup: 'Utama', items: [
    { id: 'beranda', nama: 'Beranda', ikon: '⌂', peran: [] },
  ]},
  { grup: 'Data Master', items: [
    { id: 'asatidz', nama: 'Asatidz', ikon: 'أ', peran: ['admin', 'super_admin'] },
    { id: 'santri', nama: 'Santri', ikon: '◎', peran: ['admin', 'sekretaris', 'operator', 'super_admin'] },
    { id: 'kelompok', nama: "Kelompok Tasmi'", ikon: '▦', peran: ['admin', 'super_admin'] },
  ]},
  { grup: 'Kegiatan', items: [
    { id: 'setoran', nama: 'Setoran Harian', ikon: '✎', peran: ['muhaffidh', 'operator', 'sekretaris', 'admin', 'super_admin'] },
    { id: 'roling', nama: 'Roling', ikon: '↗', peran: ['mursyid', 'admin', 'super_admin'] },
    { id: 'rekap', nama: 'Rekap BMTK', ikon: '◉', peran: [] },
    { id: 'alihkan', nama: 'Alihkan', ikon: '⇄', peran: ['admin', 'sekretaris', 'super_admin'] },
  ]},
  { grup: 'Pengaturan', items: [
    { id: 'pengaturan', nama: 'Pengaturan', ikon: '⚑', peran: ['admin', 'super_admin'] },
    { id: 'akun', nama: 'Akun Saya', ikon: '☺', peran: [] },
    { id: 'tahun', nama: 'Kalender Pendidikan', ikon: '▤', peran: ['admin', 'sekretaris', 'super_admin'] },
    { id: 'koreksi', nama: 'Koreksi Posisi', ikon: '⇄', peran: [] },
  ]},
  { grup: 'UHQ', items: [
    { id: 'uhq', nama: 'UHQ', ikon: '❖', peran: ['sekretaris', 'operator', 'admin', 'super_admin'] },
    { id: 'uhq-nonformal', nama: 'UHQ Non-Formal', ikon: '❖', peran: ['sekretaris', 'admin', 'super_admin'] },
    { id: 'target-uhq', nama: 'Target UHQ', ikon: '✓', peran: ['sekretaris', 'admin', 'super_admin'] },
    { id: 'hasil-uhq', nama: 'Hasil UHQ', ikon: '▣', peran: ['sekretaris', 'admin', 'super_admin'] },
  ]},
  { grup: 'Raport Ketahfidhan', items: [
    { id: 'rubrik', nama: 'Rubrik Mid', ikon: '☑', peran: ['muhaffidh', 'admin', 'sekretaris', 'super_admin'] },
    { id: 'target', nama: 'Target Santri', ikon: '✓', peran: ['admin', 'sekretaris', 'super_admin'] },
    { id: 'hasil', nama: 'Hasil & Raport', ikon: '▣', peran: ['admin', 'sekretaris', 'super_admin', 'mudir'] },
    { id: 'evaluasi', nama: 'Evaluasi', ikon: '∿', peran: [] },
  ]},
];

function SoonPage({ judul }) {
  return <div className="kartu kosong"><div style={{ fontSize: 34 }}>🚧</div><h3>{judul}</h3><p>Menu ini belum dibangun. Konsepnya tersedia di halaman UHQ yang sudah ada. Gunakan sebagai acuan saat aplikasi final dibuat.</p></div>;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [halaman, setHalaman] = useState('beranda');
  const [sidebar, setSidebar] = useState(false);
  const [tema, setTema] = useState(() => localStorage.getItem('ktf-tema') || 'terang');
  const [grupBuka, setGrupBuka] = useState(['Utama']);
  const [globalCari, setGlobalCari] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-tema', tema);
    localStorage.setItem('ktf-tema', tema);
  }, [tema]);

  useEffect(() => {
    api('/auth/me').then((u) => setUser(u)).catch(() => {}).finally(() => setMemuat(false));
  }, []);
  useEffect(() => {
    const g = MENU.find((x) => x.items.some((i) => i.id === halaman))?.grup;
    if (g && !grupBuka.includes(g)) setGrupBuka((s) => [...s, g]);
  }, [halaman]);

  if (memuat) return <div className="login-wrap"><div className="kartu kosong">Memuat aplikasi…</div></div>;
  if (!user) return <Login onLogin={setUser} tema={tema} setTema={setTema} />;
  if (user.must_change_password) return <GantiSandi user={user} onSelesai={() => setUser({ ...user, must_change_password: false })} />;

  const bisa = (peran) => !peran.length || peran.some((p) => user.peran.includes(p) || (p === 'mudir' && user.peran.some((x) => x.startsWith('mudir'))));
  const menu = MENU.map((g) => ({ ...g, items: g.items.filter((i) => bisa(i.peran)) })).filter((g) => g.items.length);
  const aktif = menu.flatMap((g) => g.items).find((i) => i.id === halaman) || menu[0]?.items[0];
  const judul = aktif?.nama || 'Ketahfidhan';

  function buka(id) { setHalaman(id); setSidebar(false); }

  function cariMenu() {
    const q = globalCari.trim().toLowerCase();
    if (!q) return;
    const cocok = menu.flatMap((g) => g.items).find((i) => i.nama.toLowerCase().includes(q));
    if (cocok) { buka(cocok.id); setGlobalCari(''); }
    else toast('Menu tidak ditemukan.', 'galat');
  }

  function konten() {
    switch (halaman) {
      case 'beranda': return <Beranda user={user} buka={buka} />;
      case 'asatidz': return <OrangPage user={user} grupAwal="asatidz" />;
      case 'staf': return <OrangPage user={user} grupAwal="staf" />;
      case 'santri': return <SantriPage user={user} />;
      case 'kelompok': return <KelompokPage user={user} />;
      case 'alihkan': return <AlihanPage user={user} />;
      case 'pengaturan': return <PengaturanPage user={user} />;
      case 'akun': return <AkunSayaPage user={user} onRefresh={() => api('/auth/me').then(setUser)} />;
      case 'tahun': return <TahunAjaranPage user={user} />;
      case 'setoran': return <SetoranPage user={user} />;
      case 'roling': return <RolingPage user={user} />;
      case 'target': return <TargetRubrikPage user={user} />;
      case 'rubrik': return <RubrikMidPage user={user} />;
      case 'rekap': return <RekapBmtkPage />;
      case 'koreksi': return <KoreksiPage user={user} />;
      case 'uhq': return <UhqPage user={user} />;
      case 'uhq-nonformal': return <SoonPage judul="UHQ Non-Formal" />;
      case 'target-uhq': return <SoonPage judul="Target UHQ" />;
      case 'hasil-uhq': return <SoonPage judul="Hasil UHQ" />;
      case 'hasil': return <HasilPage user={user} />;
      case 'evaluasi': return <EvaluasiPage />;
      default: return <div className="kartu kosong">Halaman tidak ditemukan.</div>;
    }
  }

  return (
    <div className="shell">
      <aside className={`sidebar ${sidebar ? 'buka' : ''}`}>
        <div className="head">
          <div className="brand"><span className="logo-box"><Logo kecil /></span><span className="brand-teks"><strong>Sistem Ketahfidhan</strong><small>Ma'had Tahfidh Al-Qur'an</small></span></div>
        </div>
        <nav className="nav">
          {menu.map((g) => {
            const bukaGrup = grupBuka.includes(g.grup);
            return (
              <div key={g.grup} className="nav-grup">
                <button type="button" className="nav-grup-judul" onClick={() => setGrupBuka((s) => s.includes(g.grup) ? [] : [g.grup])}>
                  <span>{g.grup}</span><span className="chev">{bukaGrup ? '▾' : '▸'}</span>
                </button>
                {bukaGrup && g.items.map((i) => <a key={i.id} className={halaman === i.id ? 'aktif' : ''} title={i.nama} onClick={() => buka(i.id)}>
                  <span className="ikon">{i.ikon}</span><span className="nav-teks">{i.nama}</span>
                </a>)}
              </div>
            );
          })}
        </nav>
        <div className="kaki">
          <div className="pengguna">
            <div className="avatar">{user.nama?.[0] || '?'}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="nama" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.nama}</div>
              <div className="peran">{user.peran.join(', ')}</div>
            </div>
          </div>
        </div>
      </aside>
      <main className="utama">
        <header className="topbar">
          <button className="btn sekunder menu-btn" onClick={() => setSidebar(!sidebar)}>☰</button>
          <div className="sapa">
            <h1>Hello, {String(user.nama || '').split(' ')[0] || user.username}!</h1>
            <p>Jelajahi informasi dan aktivitas ketahfidhan Anda · <strong>{judul}</strong></p>
          </div>
          <div className="top-aksi" style={{ gap: 8 }}>
            <button className="btn sekunder kecil" onClick={() => setTema(tema === 'gelap' ? 'terang' : 'gelap')}>{tema === 'gelap' ? '☀ Terang' : '☾ Gelap'}</button>
            <button className="btn sekunder kecil" onClick={async () => { await api('/auth/logout', { method: 'POST', body: {} }); setUser(null); }}>Keluar</button>
          </div>
        </header>
        <div className="konten" key={halaman}>{konten()}</div>
      </main>
      {sidebar && <div onClick={() => setSidebar(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 50 }} />}
    </div>
  );
}
