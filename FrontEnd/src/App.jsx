import { HashRouter, Routes, Route, Navigate } from "react-router-dom";//---?> mengambil 4 komponen/fungsi dari library
// HashRouter	Mengaktifkan sistem navigasi berbasis URL dengan tanda #
// Routes	Wadah untuk kumpulan route
// Route	Menentukan halaman untuk URL tertentu
// Navigate	Mengarahkan pengguna ke halaman lain

import "./App.css";//---> mengambil sesuatu// menghubungkan file App.css
import Login from "./pages/Login";;//---> mengambil login dari folder pages
import Navbar from "./components/Navbar"; ;//---> mengambil component dari folder Navbar
import Home from "./pages/Home";;//---> mengambil pages dari folder home
import ListAdmin from "./pages/ListAdmin"; //---> sama aja kayak di atas
import ListUser from "./pages/ListUser";//---> sama aja kayak di atas
import Discover from "./pages/Discover";//---> sama aja kayak di atas
import GameDetail from "./pages/GameDetail";//---> sama aja kayak di atas
import Profile from "./pages/Profile";//---> sama aja kayak di atas
import ManageList from "./pages/ManageList";//---> sama aja kayak di atas
import ManageGame from "./pages/ManageGame";//---> sama aja kayak di atas

function Protected({ children, role }) {
  // function Protected: membuat fungsi/komponen React bernama Protected.
  // { children, role }: mengambil dua nilai dari props menggunakan destructuring

  if (!localStorage.getItem("token")) return <Navigate to="/signin" />;//---> pengkondisian untuk mengecek apakah user sudah login 
  if (role && localStorage.getItem("role") !== role) return <Navigate to="/" />;//---> mengatur batasan role
  return (
    <>
      <Navbar />
      <main>{children}</main>
    </>
  );
}// menampilkan halaman mana saja yang dilindungi 


// Routing Configuration
// disinilah semua pengaturan halaman url berada
export default function App() { //---> harusnya sudah tau lah ya alden kenpaa ada syntax ini
  return (
  // HashRouter mengaktifkan sistem navigasi.
  // Routes menampung seluruh daftar halaman.
  // Route menentukan URL dan komponen yang ditampilkan.
  
    <HashRouter>
      <Routes>
        <Route path="/signin" element={<Login />} />
        <Route
          path="/"
          element={
            <Protected>
              <Home />
            </Protected>
          }
        />
        <Route
          path="/admins"
          element={
            <Protected role="admin">
              <ListAdmin />
            </Protected>
          }
        />
        <Route
          path="/users"
          element={
            <Protected role="admin">
              <ListUser />
            </Protected>
          }
        />
        <Route
          path="/games"
          element={
            <Protected>
              <Discover />
            </Protected>
          }
        />
        <Route
          path="/games/:slug"
          element={
            <Protected>
              <GameDetail />
            </Protected>
          }
        />
        <Route
          path="/profile/:username"
          element={
            <Protected>
              <Profile />
            </Protected>
          }
        />
        <Route
          path="/manage"
          element={
            <Protected role="user">
              <ManageList />
            </Protected>
          }
        />
        <Route
          path="/manage/:slug"
          element={
            <Protected role="user">
              <ManageGame />
            </Protected>
          }
        />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </HashRouter>
  );
}
