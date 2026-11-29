import { useCallback, useEffect, useState } from "react";//---> ini harusnya tau lah ya, jadi  dia manggil sesuatu dari react
import { useNavigate, useParams } from "react-router-dom";//---> sama aja tapi ini mengambil fungsi dari library react-router-dom.
// useParams	React Router	Mengambil parameter URL
// misal `/game/123` useParams akan ambil 123 itu sebagai parameter
import { api, BASE } from "../api";//---> liat di file "Navbar.jsx" ada pennjelasannya

export default function ManageGame() {//---> harusnya udah tau kenapa pakai export
  const { slug } = useParams();//---> variabel slug menggunakan useParams unutk mengambil parameter
  const navigate = useNavigate();//---> navigasi/ pindah tempat
  const me = localStorage.getItem("username");//---> mengambil username dari local storage
  // bedakan
  // setItem()	Menyimpan data
  // getItem()	Mengambil data
  // removeItem()	Menghapus data

  const [game, setGame] = useState(null);//---> menyimpan data game
  const [form, setForm] = useState({ title: "", description: "" });//---> menyimpan data formulir yaitu berupa title dan deskripsi
  const [file, setFile] = useState(null);//---> menyimpan data game dan description untuk nanti di kirimkan
  const [msg, setMsg] = useState("");//---> menyimpan pesan yang ingin ditampilkan kepada pengguna.

  const load = useCallback(//---> variable load menggunakan useCallbacek agar saat ada render tidak berubah selama dependensi tidak berubah
    () =>//---> arrow function
      api(`/games/${slug}`).then((r) => {//---> memanggil fungsi api untuk meminta data game.
        if (!r.ok) return navigate("/games");//---> mengecek respon api
        if (r.data.author !== me) return navigate(`/games/${slug}`);//---> memeriksa pemilik game
        setGame(r.data);//---> data nya di simpan
        setForm({ title: r.data.title, description: r.data.description });
      }),//---> menyimpan perubahan data
    [me, navigate, slug]//---> Dependency Array
  );

    useEffect(() => { load(); }, [load]);
  //---> useEffect = jalankan sesuatu setelah komponen tampil di layar.
  //---> Di sini: panggil load() untuk ambil data game pas halaman dibuka.
  //---> [load] = dependency array. Kalau load berubah (misal slug berubah), efeknya jalan lagi.
  //---> Makanya load tadi dibungkus useCallback, supaya tidak berubah-ubah terus dan bikin loop.

  async function save(e) {//---> fungsi untuk menyimpan perubahan title & description. async karena nunggu respon server.
    e.preventDefault();//---> mencegah form reload halaman (perilaku bawaan HTML form saat submit).
    setMsg("");//---> kosongkan pesan lama dulu sebelum proses baru.
    const r = await api(`/games/${slug}`, { method: "PUT", body: form });//---> kirim data form ke server.
    //---> PUT = method untuk update data yang sudah ada. await = tunggu sampai server balas.
    if (r.ok) { setMsg("Saved."); load(); }//---> kalau berhasil: tampilkan "Saved." lalu load() ulang supaya data di layar sinkron dengan server.
    else if (r.data?.violations) {//---> kalau gagal karena validasi (misal title kosong / kepanjangan).
    //---> tanda ?. (optional chaining) = aman, kalau r.data tidak ada tidak error, hasilnya undefined.
      const [f, v] = Object.entries(r.data.violations)[0];
      //---> Object.entries ubah objek jadi array pasangan [key, value].
      //---> [0] ambil pasangan pertama saja. f = nama field (misal "title"), v = detail error-nya.
      //---> Ini destructuring: langsung pecah array jadi dua variabel.
      setMsg(`${f}: ${v.message}`);//---> tampilkan error, contoh: "title: must not be empty".
    } else setMsg(r.data?.message || "Failed");//---> error lain: pakai pesan dari server, kalau tidak ada tampilkan "Failed".
  }

  async function upload() {//---> fungsi untuk upload file ZIP versi baru game.
    if (!file) return setMsg("Choose a ZIP file first.");//---> kalau belum pilih file, kasih pesan lalu berhenti (return).
    const body = new FormData();//---> FormData = wadah data untuk kirim file (tidak bisa pakai JSON biasa).
    body.append("zipfile", file);//---> masukkan file dengan nama field "zipfile" (harus sama dengan yang diminta backend).
    body.append("token", localStorage.getItem("token"));//---> sertakan token login, sebagai bukti kamu berhak upload.
    // error upload berupa teks biasa, jadi baca dengan text()
    const res = await fetch(`${BASE}/api/v1/games/${slug}/upload`, { method: "POST", body });
    //---> kenapa pakai fetch langsung, bukan fungsi api()? Karena api() kemungkinan mengirim JSON,
    //---> sedangkan upload file butuh FormData.
    //---> POST = method untuk mengirim/membuat data baru.
    if (res.ok) { setMsg("Upload success."); setFile(null); load(); }//---> sukses: tampilkan pesan, reset file yang dipilih, refresh data (supaya gamePath terbaru muncul).
    else setMsg(await res.text());//---> gagal: error-nya teks biasa (bukan JSON), jadi dibaca pakai text() bukan json().
  }

  async function remove() {//---> fungsi hapus game.
    if (!window.confirm("Delete this game? This cannot be undone.")) return;
    //---> window.confirm munculkan popup OK/Cancel. Kalau Cancel (false), langsung berhenti.
    //---> tanda ! artinya "bukan", jadi: kalau user TIDAK konfirmasi -> return.
    const r = await api(`/games/${slug}`, { method: "DELETE" });//---> DELETE = method untuk menghapus data.
    if (r.ok) navigate("/manage");//---> sukses: pindah ke halaman /manage (game-nya sudah tidak ada, jadi tidak boleh tetap di sini).
    else setMsg(r.data?.message || "Failed");//---> gagal: tampilkan pesan error.
  }

  if (!game) return <p>Loading...</p>;
  //---> selama data game belum datang dari server (masih null), tampilkan "Loading...".
  //---> ini mencegah error karena game.title dst belum ada saat render pertama.

  return (//---> bagian tampilan (JSX), yaitu HTML yang dikembalikan komponen.
    <div>
      <h1>Manage {game.title}</h1>{/*---> kurung kurawal {} = menyisipkan variabel JS ke dalam JSX */}
      {msg && <div className="alert" role="alert">{msg}</div>}
      {/*---> && = tampilkan div hanya kalau msg tidak kosong. role="alert" supaya screen reader membacakan pesannya */}

      <form onSubmit={save}>{/*---> saat form disubmit (klik Save / tekan Enter), jalankan fungsi save */}
        <h2>Update details</h2>
        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        {/*---> controlled input: isi input diambil dari state (value=form.title).
        ---> onChange: tiap user ngetik, update state.
        ---> ...form = spread operator, salin semua isi form lama, lalu title ditimpa nilai baru.
        ---> e.target.value = teks yang sedang diketik user */}
        <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        {/*---> sama seperti di atas, tapi untuk description */}
        <button type="submit">Save</button>{/*---> type="submit" memicu onSubmit pada form */}
      </form>

      <h2>Upload new version</h2>
      <input type="file" accept=".zip" onChange={(e) => setFile(e.target.files[0])} />
      {/*---> accept=".zip" membatasi pilihan file hanya ZIP.
      ---> e.target.files itu daftar file yang dipilih, [0] ambil file pertama lalu simpan ke state file */}
      <button onClick={upload}>Upload</button>{/*---> klik tombol -> jalankan fungsi upload */}
      <p>{game.gamePath ? `Current version path: ${game.gamePath}` : "No version uploaded yet."}</p>
      {/*---> ternary: kondisi ? kalau_benar : kalau_salah.
      ---> kalau sudah ada gamePath tampilkan path-nya, kalau belum tampilkan "No version uploaded yet." */}

      <h2>Delete game</h2>
      <button onClick={remove}>Delete game</button>{/*---> klik -> jalankan remove (ada konfirmasi dulu) */}
    </div>
  );
}