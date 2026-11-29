import { useState } from "react";  //---> liat file "Discover.jsx"
import { useNavigate } from "react-router-dom";  //---> liat file "Navbar.jsx"
import { api } from "../api";//---> really? kaga tau?? taulah yaa alden, ini gunanya buat apa

export default function Login() {//---> ini jugaa pasti tau dong alden, masa kaga
  const [mode, setMode] = useState("home");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // rata rata semuanya pakai useState, di atas merupakan sedikit dari banyaknya penggunaan useStates
  //  useState() digunakan untuk menyimpan data yang bisa berubah dan memengaruhi tampilan React.
  // jadi syntax di atas tuh untuk memanipulasi nilai data dan useState di gunakan untuk menyimpan data yang sudah berubah trsebut


  function goTo(m) {
    setError("");
    setUsername("");
    setPassword("");
    setMode(m);
  }

  // ini juga dong bisa kan??
  // syntax di atas itu adalah fungsi, yang mengatur bebrapa variable dengan nilai kosong
  // nilai yang kosong itu bisa berubah seiring waktu 


  async function submit(path) {//---> path: parameter yang menentukan endpoint API tujuan.
    // why path?? yaa sesimple karena endpoint nya beda, pas kirim request
    setError("");//---> ini dia kalau error nampilin sesuatu
    setLoading(true);//---> mengaktifkan loading  dan mengubah setLoading ke true
    // nah kode di bawah ini itu untuk mengirim data ke laravelnya
    // ada juga penerapan api
    const r = await api(path, { method: "POST", body: { username, password } });
    setLoading(false);//---> menghentikan rain

    if (r.ok) {//---> kayak biasa, ini meriksa apakah login berhasil atau kaga

      // menyimpan role di local
      localStorage.setItem("token", r.data.token);
      localStorage.setItem("role", r.data.role || "user");
      localStorage.setItem("username", username);
      navigate("/");
    } else if (r.data?.violations) {//---> Kalau login gagal, coba periksa apakah server memberikan daftar kesalahan pada username atau password.
      const [f, v] = Object.entries(r.data.violations)[0];//---> Ambil kesalahan pertama dari daftar kesalahan yang diberikan server. Pisahkan nama bagian yang bermasalah dan pesan kesalahannya
      setError(`${f}: ${v.message}`);//---> Simpan pesan kesalahan tadi supaya bisa ditampilkan kepada pengguna
      
    } else {
      setError(r.data?.reason || r.data?.message || "Failed");
      // Kalau ternyata bukan kesalahan validasi, tampilkan alasan kegagalan dari server. Kalau alasannya tidak tersedia, coba tampilkan pesan umum. Kalau keduanya tidak ada, tampilkan tulisan Failed

    }
  }

  return (
    // hanya html biasa yang kita pelajari
    <div className="login-container">
      {mode === "home" && (
        <div className="login-box">
          <h1>Welcome Back!</h1>
          <p className="subtitle">Choose how you want to continue</p>
          <div className="auth-buttons">
            <button className="login-btn" onClick={() => goTo("login")}>Login</button>
            <button className="signup-btn" onClick={() => goTo("signup")}>Sign Up</button>
          </div>
        </div>
      )}
      {mode !== "home" && (
        <div className="login-box">
          <h1>{mode === "login" ? "Login" : "Sign Up"}</h1>
          {error && <div className="alert" role="alert" style={{ color: "red" }}>{error}</div>}
          <input className="username" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
          <input className="password" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="back-btn" onClick={() => goTo("home")}>Back</button>
          <button className="login-click" disabled={loading} onClick={() => submit(mode === "login" ? "/auth/signin" : "/auth/signup")}>
            {loading ? "Loading..." : mode === "login" ? "Login" : "Sign Up"}
          </button>
        </div>
      )}
    </div>
  );
}