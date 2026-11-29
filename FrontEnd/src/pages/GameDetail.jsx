import { useEffect, useState } from "react";//---> liat file "Discover.jsx"
import { useParams } from "react-router-dom";//---> fitur dari React Router untuk mengambil parameter dari URL
// iangat kode dalam discover.jsx
// <Link to={`/games/${g.slug}`}> Play {g.title}</Link>
// Misalnya pengguna mengeklik game Minecraft, URL-nya menjadi /game/minecraft nah useParams bisa ngambil kata minecraft dari url nya

import { api, BASE } from "../api";//---> liat file "Navbar.jsx"

export default function GameDetail() {//---> liat di file "Navbar.jsx"
  // Variable
  const { slug } = useParams(); //---> nanti hasilnya gini  slug = "minecraft";
  const [game, setGame] = useState(null);//---> kalau lupa baca lagi file "Discover.jsx"
  const [scores, setScores] = useState([]);//---> kalau lupa baca lagi file "Discover.jsx"
  const [notFound, setNotFound] = useState(false);//---> kalau lupa baca lagi file "Discover.jsx"
  const me = localStorage.getItem("username");
  // localStorage digunakan untuk menyimpan data kecil di browser
  // getItem("username") Mengambil data dengan nama key username


  // salah satu peneraan useEffect
  useEffect(() => {
    api(`/games/${slug}`).then((r) => (r.ok ? setGame(r.data) : setNotFound(true)));
  }, [slug]); //---> mengambil data baru lah intinyta
// api(/games/$) dia Mengirim request ke API berdasarkan slug game.
// then((r) => ...) dia nunggu request dari api nanti responya itu r.ok ?
// ngerti kan alden, jangan bodoh banget

  // skor diperbarui otomatis tiap 5 detik
  // ada variable load
  // api ada mengirim request score  
  // arti r.ok && setScores(r.data.scores), jika request berhasil, simpan data score ke state scores
  useEffect(() => {
    const load = () => api(`/games/${slug}/scores`).then((r) => r.ok && setScores(r.data.scores));
    load();//---> manggil fungsi load lagi
    const id = setInterval(load, 5000); // yaa itu sesuai di atas, skor tiap 5 detik
    return () => clearInterval(id);//menghentikan pengulangan dari setInterval di atas
  }, [slug]);

  if (notFound) return <p>Game not found.</p>;
  if (!game) return <p>Loading...</p>;

  const top10 = scores.slice(0, 10);//---> mengambil sebagian isi array tanpa mengubah array aslinya
  // nanti hasilnya gini [100, 90, 80, 70, 60, 50, 40, 30, 20, 10]
  // kenapa? karena ini mengambil nilai index dari 0 - 9
  const myScore = scores.find((s) => s.username === me); //---> mencari score pengguna
  const myInTop = top10.some((s) => s.username === me); //---> menentukan apakah masuk top 10 
  // some() memeriksa apakah setidaknya ada satu data dalam array yang memenuhi kondisi.

  return (
    <div>
      <h1>{game.title}</h1>
      <p>{game.description}</p>

      {game.gamePath ? ( //---> tenary operator

        <iframe src={BASE + game.gamePath} title={game.title} width="100%" height="500" />
      ) : (
        <p>This game has no playable version yet.</p>
      )}

      <h2>Highscores</h2>
      <ol>
        {top10.map((s) => (
          //.map() digunakan untuk mengambil setiap data di dalam array dan membuat tampilan untuk masing-masing data
          // s adalah variabel yang mewakili satu data skor yang sedang diproses.


          <li key={s.username} style={{ fontWeight: s.username === me ? "bold" : "normal" }}>
            {/* key disini untuk membedakan setiap daftar username yang ada */}
            {s.username}
            {s.username === me ? " (you)" : ""}: {s.score}
          </li>
        ))}
      </ol>
      {myScore && !myInTop && (
        <p>
          <b>{me} (you): {myScore.score}</b>
        </p>
      )}
    </div>
  );
}