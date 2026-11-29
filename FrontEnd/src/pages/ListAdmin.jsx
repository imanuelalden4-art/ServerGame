import { useEffect, useState } from "react"; //---> liat file "Discover.jsx"
import { api } from "../api";//---> liat di file "Navbar.jsx" ada pennjelasannya
import { fmt } from "../date";//---> ngambil fmt dari file date.js

export default function ListAdmin() {//---> liat di file "Navbar.jsx"
  const [rows, setRows] = useState([]);
  // nanti rows bisa berisi

  //[
  //{ username: "Alden" },
  //{ username: "Budi" },
  //{ username: "Andi" }
  //]
  
  // rows digunakan untuk menyimpan baris-baris data yang akan ditampilkan dalam tabel
  useEffect(() => { api("/admins").then((r) => r.ok && setRows(r.data.content)); }, []);
  // useEffect menjalankan kode setelah komponen ditampilkan.

  return (
    <div>
      <h1>List Admin</h1>
      <table>
        <thead><tr><th>Username</th><th>Created</th><th>Last Login</th></tr></thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.username}>
              <td>{a.username}</td><td>{fmt(a.created_at)}</td><td>{fmt(a.last_login_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}