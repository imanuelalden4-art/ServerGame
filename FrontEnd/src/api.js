export const BASE = import.meta.env.VITE_API_URL; //---> menentukan alamat utama api, dalam kasis ini alamt api ada di file ".env"

export async function api(path, { method = 'GET', body } = {}) {//---> membuat fungsi api
  const headers = { Accept: 'application/json' };//---> headers adalah informasi tambahan yang dikirim bersama request ke server Di sini kita meminta server memberikan respons dalam format JSON.

  const token = localStorage.getItem('token');
  if (token) headers.Authorization = `Bearer ${token}`;
  // localStorage.getItem('token') mengambil token yang tersimpan di browser.
  // if (token) memeriksa apakah token tersedia.
  // Jika tersedia, token dimasukkan ke dalam headers.Authorization.

  if (body) headers['Content-Type'] = 'application/json';
  //Artinya, jika ada data yang dikirim melalui body, beri tahu server bahwa format datanya adalah JSON.

  const res = await fetch(`${BASE}/api/v1${path}`, {//---> fetch() merupakan fungsi JavaScript untuk melakukan komunikasi HTTP dengan server.
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  //mengambil respon dari server


  return { ok: res.ok, status: res.status, data };//---> Fungsi api() mengembalikan sebuah object yang memiliki tiga properti:
}

// bodoh si den kalau ini kaga tau -_-, malu sama diri sendiri 