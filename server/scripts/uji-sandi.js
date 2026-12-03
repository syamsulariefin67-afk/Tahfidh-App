const B = 'http://localhost:3001/api';
let c = '';
async function r(p, m = 'GET', b) {
  const x = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json', ...(c ? { Cookie: c } : {}) }, body: b ? JSON.stringify(b) : undefined });
  const sc = x.headers.get('set-cookie');
  if (sc) c = sc.split(';')[0];
  const j = await x.json();
  return { status: x.status, ...j };
}
(async () => {
  console.log('login:', (await r('/auth/login', 'POST', { username: 'mahfudz', password: 'password123' })).status);
  console.log('me:', (await r('/auth/me')).status);
  console.log('santri (harus 403):', (await r('/santri')).status);
  console.log('ganti sandi:', (await r('/auth/ganti-sandi', 'POST', { sandi_lama: 'password123', sandi_baru: 'rahasia123' })).status);
  console.log('santri setelah ganti:', (await r('/santri')).status);
})();
