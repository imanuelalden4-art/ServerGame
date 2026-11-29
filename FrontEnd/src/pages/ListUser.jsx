import { useEffect, useState } from "react";//---> liat file "Discover.jsx"
import { Link } from "react-router-dom";  //---> liat di file "Navbar.jsx" ada pennjelasannya
import { api } from "../api"; //---> liat di file "Navbar.jsx" ada pennjelasannya
import { fmt } from "../date"; //---> liat file "ListAdmin.jsx"

export default function ListUser() {//---> liat di file "Navbar.jsx" ada pennjelasannya
  // variable
  const [rows, setRows] = useState([]); //---> liat file "ListAdmin.jsx"
  const [form, setForm] = useState({ username: "", password: "" });//---> useState kali ini kaga pakai array kosng [] tapi pakai object{}
  // objeck yang di pakai adalah username dan password, kduanya nilainya sama sama 0

  const [msg, setMsg] = useState("");
  // msg untuk menyimpan teks pesan
  // setmsg untuk mengubah pesan
  // useState nilainya berupa teks kosong

  const load = () => api("/users").then((r) => r.ok && setRows(r.data.content));
  // fungsi load yang mengambil data user dari api/backend
  // menjalankan load menggunakan useEffect, ketika halaman ListUser dibuka, React akan otomatis mengambil daftar user dari backend.
  useEffect(() => { load(); }, []);

  function show(r) {//---> fungsi show, r adalah respon dari api
    if (r.ok) setMsg(""); //---> Jika r.ok bernilai true, jalankan setMsg("")
    else if (r.data?.violations) {
      // tanda ?. merupakan optional chaining, berguna untuk akses properti dengan aman
      // Jika r.data tersedia, periksa violations
      // Jika r.data bernilai null atau undefined, hasilnya undefined
      // violations kemungkinan berisi informasi kesalahan validasi dari backend Misalnya username terlalu pendek atau password tidak memenuhi ketentuan

      const [f, v] = Object.entries(r.data.violations)[0];
      // Object.entries() mengubah proper objek ke kumpulan passangan array
      setMsg(`${f}: ${v.message}`); //---> username: Username is too short
    } else setMsg(r.data?.message || "Failed");
    // Jika r.data?.message tersedia dan bernilai truthy, gunakan pesan tersebut
    // Jika tidak tersedia atau kosong, gunakan "Failed"
  }

  async function create(e) { //---> fungsi create dengan e sebagai parameter penerima informasi
    e.preventDefault();//---> mencegah perilaku bawaan browser Contohnya, ketika form HTML dikirim, browser biasanya melakukan reload halaman Dengan preventDefault(), pengiriman form tidak menyebabkan reload halaman secara otomatis.
    const r = await api("/users", { method: "POST", body: form });//---> mengirim dtaa ke backend 
    show(r);//---> memeriksa hasil 
    if (r.ok) { setForm({ username: "", password: "" }); load(); }
    // jika pembuatan user / r berhasil maka:
    // setForm(...) → mengosongkan input username dan password.
    // load() → mengambil ulang daftar user agar tabel menampilkan data terbaru.
  }

  async function edit(u) {//---> fungsi edit, dengan u sebagai objek yang di edit
    const username = prompt("New username", u.username); //---> meminta input di kotak dialog browser
    if (!username) return;//---> jika username kosong atau pengguna membatalkan prompt, fungsi langsung berhenti.
    const password = prompt("New password (5-20 chars)");//---> sama juga, buat meminta input password
    if (!password) return;//---> jika username kosong atau pengguna membatalkan prompt, fungsi langsung berhenti.
    show(await api(`/users/${u.id}`, { method: "PUT", body: { username, password } }));//---> mengirim perubahan ke backend 
   //PUT	Meminta backend memperbarui data
   //body	Mengirim username dan password baru
   //await	Menunggu respons API
   //show()	Menampilkan hasil respons
    load(); //---> mengambil ulang data 
  }

  async function remove(u) {
    if (!window.confirm(`Delete ${u.username}?`)) return;//--->confirm() meminta pengguna mengonfirmasi suatu tindakan.
    await api(`/users/${u.id}`, { method: "DELETE" });//---> Mengirim permintaan pemblokiran beserta alasannya.
    load();//---> Setelah proses block atau unblock, daftar user diambil ulang.
  }

  async function toggleBlock(u) { //---> fungsi toogleBlock
    if (u.blocked) await api(`/users/${u.id}/unblock`, { method: "PUT" });//---> memeriksa status data. apakah akun terblokir atau tidak
    else {
      const reason = prompt("Block reason", "You have been blocked by an administrator");
      if (reason === null) return;
      await api(`/users/${u.id}/block`, { method: "PUT", body: { reason } });
    }//---> jika user belum di blokir
    load(); //---> Setelah proses block atau unblock selesai, fungsi load() dipanggil
  }

  return (
    <div>
      <h1>List User</h1>
      {msg && <div className="alert" role="alert" style={{ color: "red" }}>{msg}</div>} {/* jika msg memiliki isi maka tampilkan isinya dengan warna merah*/}

      <form onSubmit={create}> {/* membuat sebuah form/formulir, ketika form dikirim maka fungsi create di atas akan di jalankan  */}
        <input placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
        <input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button type="submit">Create User</button>
       {/* di atas hanya syntax untuk memasukan username dan password dan memperbaiki state yang kosong */}
  
      </form>

      <table>
        <thead><tr><th>Username</th><th>Registered</th><th>Last Login</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          {rows.map((u) => (//---> rows.map() mengambil setiap data user dan membuat satu baris tabel.
            <tr key={u.id}>{/* key={u.id} memberikan identitas unik untuk setiap baris. */}
              <td><Link to={`/profile/${u.username}`}>{u.username}</Link></td>
              <td>{fmt(u.created_at)}</td>
              <td>{fmt(u.last_login_at)}</td>
              <td>{u.blocked ? `Blocked (${u.delete_reason})` : "Active"}</td>
              <td>
                <button onClick={() => edit(u)}>Update</button>
                <button onClick={() => toggleBlock(u)}>{u.blocked ? "Unblock" : "Block"}</button>
                <button onClick={() => remove(u)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}