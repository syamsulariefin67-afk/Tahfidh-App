const B = 'http://localhost:3001';
let c = '';
async function r(p, m = 'GET', b) {
  const x = await fetch(B + '/api' + p, {
    method: m,
    headers: { 'Content-Type': 'application/json', ...(c ? { Cookie: c } : {}) },
    body: b ? JSON.stringify(b) : undefined,
  });
  const sc = x.headers.get('set-cookie');
  if (sc) c = sc.split(';')[0];
  const j = await x.json();
  return { status: x.status, ...j };
}
(async () => {
  const login = await r('/auth/login', 'POST', { username: 'admin', password: 'password123', ingat_saya: true });
  console.log('login:', login.status, '| must_change:', login.data?.user?.must_change_password, '| peran:', login.data?.user?.peran?.join(','));
  console.log('cookie:', c.slice(0, 24) + '…');
  console.log('santri:', (await r('/santri')).data?.length);
  console.log('orang:', (await r('/orang')).data?.length);
  console.log('kelompok:', (await r('/master/kelompok')).data?.length);
  console.log('periode:', (await r('/periode')).data?.length);
  console.log('hasil:', (await r('/hasil')).data?.length);
  const logo = await fetch(B + '/logo-kufi.png');
  console.log('logo:', logo.status, logo.headers.get('content-type'), logo.headers.get('content-length'));
})();
