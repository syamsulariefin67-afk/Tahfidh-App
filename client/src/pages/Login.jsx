import React, { useState, useEffect } from 'react';
import { api } from '../api.js';
import { Field } from '../components/ui.jsx';

export function Logo({ kecil = false }) {
  return <img src="/logo-kufi.png" className={`logo-kufi ${kecil ? 'kecil' : ''}`} alt="Logo Ketahfidhan" />;
}

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [ingat, setIngat] = useState(true);
  const [lihat, setLihat] = useState(false);
  const [info, setInfo] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);
  const tgl = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getFullYear()).slice(-2)}`;

  async function masuk(e) {
    e.preventDefault();
    setErr(''); setInfo(''); setLoading(true);
    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: { username: username.trim(), password, ingat_saya: ingat },
      });
      onLogin(data.user);
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="masuk-halaman">
      {/* ---------------- Panel kiri ---------------- */}
      <section className="masuk-samping">
        <div className="ms-login-brand">Login.</div>

        <span className="ms-pill">Ahlan Wa Sahlan</span>

        <h1>Sistem Ketahfidhan<br />Ma'had Tahfidh<br />Al-Qur'an</h1>

        <div className="ms-alamat">
          Pondok Pesantren Al-Amien Prenduan<br />
          Sumenep - Madura<br />
          <span>Tahun Ajaran : 2026/2027</span>
        </div>

        <div className="ms-kartu">
          <div className="ms-kartu-label">FOKUS HARI INI</div>
          <h3>Persentase Kelulusan Santri</h3>
          <p>Ujian Hifdz Al-Qur'an Semester I</p>
          <div className="ms-bar"><span style={{ width: '75%' }} /></div>
          <div className="ms-kartu-kaki">
            <span>Update, {tgl}</span>
            <strong>75%</strong>
          </div>
        </div>

        <div className="ms-bawah">
          <span>Beriman Sempurna, Berilmu Luas, Beramal Sejati</span>
          <span>01 / 01</span>
        </div>
      </section>

      {/* ---------------- Panel kanan ---------------- */}
      <section className="masuk-kanan">
        <div className="ms-atas">
          <span>Belum punya akun?</span>
          <button type="button" onClick={() => setInfo('Akun dibuat oleh Admin BMTK. Hubungi admin untuk mendapatkan username dan sandi awal.')}>Daftar gratis</button>
        </div>

        <div className="ms-form">
          <h2>Selamat datang kembali</h2>
          <p className="ms-sub">Masuk dan lanjutkan hal baik yang kamu mulai.</p>

          {err && <div className="ms-pesan galat">{err}</div>}
          {info && <div className="ms-pesan info">{info}</div>}

          <button type="button" className="ms-google" onClick={() => setInfo('Masuk dengan Google belum tersedia. Silakan gunakan username dan kata sandi.')}>
            <span className="g-mark">G</span>
            Lanjutkan dengan Google
          </button>

          <div className="ms-pemisah"><span>atau masuk dengan email</span></div>

          <form onSubmit={masuk}>
            <Field label="Username">
              <input
                className="ms-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username Anda"
                autoComplete="username"
                required
              />
            </Field>

            <Field label="Kata sandi">
              <div className="ms-sandi">
                <input
                  className="ms-input"
                  type={lihat ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  autoComplete="current-password"
                  required
                />
                <button type="button" aria-label={lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setLihat(!lihat)}>
                  {lihat ? '◉' : '◌'}
                </button>
              </div>
            </Field>

            <div className="ms-pilihan">
              <label className="ms-ingat">
                <input type="checkbox" checked={ingat} onChange={(e) => setIngat(e.target.checked)} />
                Ingat saya
              </label>
              <button type="button" className="ms-lupa" onClick={() => setInfo('Lupa sandi? Admin BMTK dapat meresetnya ke sandi awal password123.')}>Lupa kata sandi?</button>
            </div>

            <button className="ms-masuk" disabled={loading}>
              {loading ? 'Memeriksa…' : 'Masuk'} <span aria-hidden="true">→</span>
            </button>
          </form>

          <p className="ms-syarat">
            Dengan masuk, kamu menyetujui:<br />
            <strong>Ketentuan Layanan</strong> &amp; <strong>Kebijakan Privasi</strong>
          </p>
        </div>

        <footer className="ms-kaki">
          <span>© 2025 Ruang. Semua hak dilindungi.</span>
          <button type="button" onClick={() => setInfo('Butuh bantuan? Hubungi sekretariat BMTK.')}>Butuh bantuan?</button>
        </footer>
      </section>
    </div>
  );
}

export function GantiSandi({ onSelesai, user }) {
  const [lama, setLama] = useState('');
  const [baru, setBaru] = useState('');
  const [ulang, setUlang] = useState('');
  const [err, setErr] = useState('');

  async function simpan(e) {
    e.preventDefault();
    setErr('');
    if (baru !== ulang) return setErr('Sandi baru dan ulangan tidak sama.');
    try {
      await api('/auth/ganti-sandi', { method: 'POST', body: { sandi_lama: lama, sandi_baru: baru } });
      onSelesai();
    } catch (e) { setErr(e.message); }
  }

  return (
    <div className="login-wrap">
      <div className="login-kartu">
        <div className="brand"><Logo kecil /><div><h1>Ganti Sandi</h1><p className="sub" style={{ margin: 0 }}>Halo, {user?.nama}</p></div></div>
        <div className="pesan info">Sandi awal wajib diganti sebelum membuka menu.</div>
        {err && <div className="pesan galat">{err}</div>}
        <form onSubmit={simpan}>
          <Field label="Sandi lama"><input className="field" type="password" value={lama} onChange={(e) => setLama(e.target.value)} required /></Field>
          <div style={{ height: 12 }} />
          <Field label="Sandi baru" hint="Minimal 8 karakter, bukan password123, bukan username."><input className="field" type="password" value={baru} onChange={(e) => setBaru(e.target.value)} required /></Field>
          <div style={{ height: 12 }} />
          <Field label="Ulangi sandi baru"><input className="field" type="password" value={ulang} onChange={(e) => setUlang(e.target.value)} required /></Field>
          <div style={{ height: 20 }} />
          <button className="btn" style={{ width: '100%', justifyContent: 'center' }}>Simpan Sandi</button>
        </form>
      </div>
    </div>
  );
}
