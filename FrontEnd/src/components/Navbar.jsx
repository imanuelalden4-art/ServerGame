import { Link, useNavigate } from "react-router-dom"; //---> ini buat ngambil dua library dari "react-router-dom"
//Link: Membuat navigasi atau perpindahan halaman tanpa harus me-refresh seluruh website.
//useNavigate: Memindahkan pengguna ke halaman lain melalui kode JavaScript.

//itu library harus di lintsall yak alden, "pake ini npm install react-router-dom"

import { api } from "../api";//---> ini tuh buat ngambil api dari folder api.js 

export default function Navbar() { //---> ini tuh sebuah fungsi/function yang bisa di panggil di file lain karena ada "export"
  const navigate = useNavigate();//---> variable navigasi 
  const role = localStorage.getItem("role");//---> ini mengambil key role yang ada di localstorage
  const me = localStorage.getItem("username");//---> ini ambil key username nya
// yang di atas tuh sebuah variable yang nilainya kaga bisa berubah, kenapa? kan pakai const -_-
// ada veriable "navigate" "role" "me"


  async function logout() {//---> ilmu baru nih, sytax ini tuh function, kenapa pakai async?
  //karena async itu bisa mengambil data dari server backend

  //bagian penghubung antara react dan backend
    await api("/auth/signout", { method: "POST" });//---> post merupakan sebuah method http untuk mengirim data
    localStorage.clear();//---> hapus data login, sesuai syntax nya itu pakai clear
    navigate("/signin");//---> menavigasi kita balik ke tempat signin
  }


// perhatikan 
  return (//---> ini buat membalikan sebuah function, gampangnya ini buat nampilin html

    //sisanya kode html biasa 
    <nav className="navbar">
      <Link to="/">Home</Link> 
      {role === "admin" ? (//---> "ternary operator"
//singkat aja, dalam bahasa manusia syntax di atas berbunyi
//"jika role sama dengan admin, tampilkan menu admin, jika tidak tampilkan menu lain"

//React fragment
//yaa ini intinya sama aja kayak div kan kalau div gini "<div>" react fragment tuh gini "<>""
        <>
          <Link to="/admins">List Admin</Link>
          <Link to="/users">List User</Link>
        </>
      ) : (
        <>
          <Link to="/games">Discover Games</Link>
          <Link to="/manage">Manage Games</Link>
          <Link to={`/profile/${me}`}>User Profile</Link>
        </>
      )}
      <button onClick={logout}>Logout ({me})</button> 
    </nav>
  );
}

// "Dynamic URL dan Template Literal" 
// <Link to={`/profile/${me}`}>User Profile</Link>

// jadi singkatnya ini merubah url doang sesuai variabel
// maksudnya jika variable me adalah budi maka url nya jadi /profile/budi, kalau me nya andi /profile/andi

