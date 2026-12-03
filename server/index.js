import express from 'express';
import cookieParser from 'cookie-parser';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { migrasi } from './db/index.js';
import { seed } from './db/seed.js';
import { authRouter } from './routes/auth.js';
import { orangRouter } from './routes/orang.js';
import { santriRouter } from './routes/santri.js';
import { masterRouter } from './routes/master.js';
import { periodeRouter } from './routes/periode.js';
import { operasionalRouter } from './routes/operasional.js';
import { hasilRouter } from './routes/hasil.js';
import { uhqRouter } from './routes/uhq.js';
import { wajibLogin } from './middleware/auth.js';
import { gagal } from './lib/http.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;

migrasi();
if (process.env.SEED === '1') seed();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());

app.get('/api/kesehatan', (req, res) => res.json({ ok: true, aplikasi: 'Ketahfidhan', waktu: new Date().toISOString() }));
app.use('/api/auth', authRouter);

app.use('/api', wajibLogin);
app.use('/api/orang', orangRouter);
app.use('/api/santri', santriRouter);
app.use('/api/master', masterRouter);
app.use('/api/periode', periodeRouter);
app.use('/api/operasional', operasionalRouter);
app.use('/api/hasil', hasilRouter);
app.use('/api/uhq', uhqRouter);

app.use('/api', (req, res) => gagal(res, 404, 'Endpoint tidak ditemukan.'));

// Frontend hasil build (npm run build). Saat dev, Vite melayani port 5173.
const clientDist = join(__dirname, '..', 'client', 'dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => res.sendFile(join(clientDist, 'index.html')));
}

app.use((err, req, res, next) => {
  console.error('[ERROR]', err);
  if (res.headersSent) return next(err);
  if (err.errno === 1452 || err.errno === 1451 || String(err.code || '').startsWith('SQLITE_CONSTRAINT_FOREIGNKEY')) {
    return gagal(res, 400, 'Data terkait tidak ditemukan. Periksa pilihan kelompok, tahun ajaran, atau mursyid, lalu simpan lagi.');
  }
  return gagal(res, err.status || 500, err.message || 'Terjadi kesalahan pada server.');
});

app.listen(PORT, () => {
  console.log(`API Ketahfidhan berjalan di http://localhost:${PORT}`);
});
