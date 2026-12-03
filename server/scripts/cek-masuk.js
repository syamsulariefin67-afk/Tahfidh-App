const r = await fetch('http://localhost:3001/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'admin', password: 'password123' }),
});
const j = await r.json();
console.log('status:', r.status);
console.log('pesan:', j.pesan);
console.log('must_change_password:', j.data?.user?.must_change_password);
