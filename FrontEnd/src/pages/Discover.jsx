import { useEffect, useRef, useState, useCallback } from "react"; //---> memanggil 4 fitur bawaan react yang di sebut "hooks"
// hooks memungkinkan react untuk menjalankan proses, menyimpan data dan mengelola fungsi

// perhatikan
// useState= menyimpan data yang dapat berubah dan memperbaiki tampilan react jika data/nilai berubah

// useEffect= Menjalankan suatu proses ketika component ditampilkan atau ketika data tertentu berubah

// useRef= Menyimpan nilai yang bisa dipertahankan render tanpa menyebabkan component melakukan render ulang ketika nilainya berubah

// useCallback =alat untuk "mengingat" (cache) sebuah fungsi di React agar tidak dibuat ulang setiap kali komponen render ulang, selama nilai dependency-nya tidak berubah.

import { Link } from "react-router-dom"; //---> liat di file "Navbar.jsx" ada pennjelasannya
import { api, BASE } from "../api"; //---> liat di file "Navbar.jsx" ada pennjelasannya


//Variabel
const SIZE = 10;//---> variabel nilai SIZE 10

export default function Discover() {//---> liat di file "Navbar.jsx"
  const [games, setGames] = useState([]);//---> Daftar Game
  const [page, setPage] = useState(0);//---> Halaman
  const [total, setTotal] = useState(null);//---> Total game
  const [sortBy, setSortBy] = useState("title");//---> Pengurutan
  const [sortDir, setSortDir] = useState("asc");//---> Menentukan arah urutan apakah dari A atau Z
  const request = `/games?page=${page}&size=${SIZE}&sortBy=${sortBy}&sortDir=${sortDir}`;//---> Mengirim permintaan ke backend
  const [completedRequest, setCompletedRequest] = useState(null);//---> menyimpan alamat request yang sudah selesai
  const loading = completedRequest !== request;//---> menandari apakah request sudah selesai

  const hasMore = total === null || games.length < total;//---> mengetahui apakah masih ada game lain yang bisa ditampilkan.

  useEffect(() => { //---> menajalankan proses mengambil dtaa game dari api
//pahamin den jangan bodoh 
    let cancelled = false;//---> sebuah variable dengan nilai awal false
    api(request).then((r) => {//---> ini jalanin request ke api yang ada di variable request di atas
      if (cancelled) return; //---> jika ke cancel nlai nya true, berhenti
      if (r.ok) { //---> periksa respon dari api yang di panggil

        // masukin data game 
        setGames((prev) => (page === 0 ? r.data.content : [...prev, ...r.data.content]));//---> memperbarui nilai game
        setTotal(r.data.totalElements);
      }
      setCompletedRequest(request);//---> menyimpan request yang sudah selesai
    });
    return () => { cancelled = true; }; //---> membersihkan useEffect
  }, [page, request]);

// fungsi di bawah hanya untuk mengatur urutan/pengurutan 
  function changeSort(by, dir) {
    setGames([]);//---> kosongin daftar game
    setTotal(null);//---> mengahpus info game sebelumnya
    setPage(0);//---> balik ke halaman pertama
    setSortBy(by);//---> mengubah urutan
    setSortDir(dir);//---> arah urutan
  }

  const observer = useRef();//---> fungsi useRef kan untuk menyimpan nilai tanpa membuat render ulang, nah disini nilai observer digunakan untuk menyimpan objek IntersectionObserver.
  const lastRef = useCallback( //---> last rev disini tuh nilai variable, dan useCallback di pakai supaya fungsi kaga di buat ulang setiap render
    (node) => {
      if (loading) return;//---> jika data sedang loading hentikan fungsi lastref
      observer.current?.disconnect();//---> kalau observer sebelumnya ada, hentikan pengamatannya

// infinite scroll
// Ketika kartu game terakhir mulai terlihat di layar, JavaScript bisa mendeteksinya menggunakan IntersectionObserver
      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) setPage((p) => p + 1);
      });
      if (node) observer.current.observe(node);
    },
    [loading, hasMore]//---> menentukan kapan fungsi last ref dapat di buat ulang
  );


// halaman html biasa 
  return (
    <div>
      <h1>Discover Games</h1>

      <label>
        Sort by{" "}
        <select value={sortBy} onChange={(e) => changeSort(e.target.value, sortDir)}>
          <option value="title">Title</option> 
          <option value="popular">Popularity</option>
          <option value="uploaddate">Recently updated</option>
        </select>
      </label>{" "}
      <label>
        Order{" "}
        <select value={sortDir} onChange={(e) => changeSort(sortBy, e.target.value)}>
          <option value="asc">Ascending</option>
          <option value="desc">Descending</option>
        </select>
      </label>

      <div className="game-list">
        {games.map((g, i) => (
          <div className="game-card" key={g.slug} ref={i === games.length - 1 ? lastRef : null}>
            {g.thumbnail ? (
              <img src={BASE + g.thumbnail} alt="" width="120" height="120" />
            ) : (
              <div className="thumb-default" style={{ width: 120, height: 120, background: "#ccc" }}>
                No image
              </div>
            )}
            <h3>{g.title}</h3>
            <p>{g.description}</p>
            <p>Score count: {g.scoreCount}</p>
            <Link to={`/games/${g.slug}`}>Play {g.title}</Link>
          </div>
        ))}
      </div>

      {loading && <p>Loading...</p>}
      {!loading && !hasMore && games.length > 0 && <p>No more games.</p>}
    </div>
  );
}