/** Klien API: satu pintu untuk seluruh permintaan ke server. */
export async function api(path, { method = 'GET', body, ...opsi } = {}) {
  const config = {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(opsi.headers || {}) },
    ...opsi,
  };
  if (body !== undefined) config.body = JSON.stringify(body);
  const res = await fetch(`/api${path}`, config);
  let json;
  try { json = await res.json(); }
  catch { throw new Error(`Respons server tidak valid (${res.status}).`); }
  if (!res.ok || json.ok === false) {
    const err = new Error(json.pesan || `Galat ${res.status}.`);
    err.detail = json.detail;
    err.status = res.status;
    throw err;
  }
  return json.data;
}

export function unduhCsv(nama, isi) {
  // Server sudah menambahkan BOM pada berkas CSV.
  const blob = new Blob([isi], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nama;
  a.click();
  URL.revokeObjectURL(url);
}
