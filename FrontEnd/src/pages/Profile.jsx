import { useEffect, useState } from "react";//---> useEffect untuk jalankan kode saat halaman tampil, useState untuk simpan data.
import { Link, useParams } from "react-router-dom";//---> Link = pengganti <a> di React Router. Pindah halaman tanpa reload seluruh web.
import { api, BASE } from "../api";//---> api = fungsi panggil backend, BASE = alamat dasar server (dipakai untuk gambar).

export default function Profile() {
  const { username } = useParams();//---> ambil username dari URL, misal /profile/budi -> username = "budi".
  const [profile, setProfile] = useState(null);//---> menyimpan data profil (user, daftar game, status notFound).
  const currentProfile = profile?.username === username ? profile : null;
  //---> ini trik penting: cek apakah data di state itu memang milik username yang sedang dibuka di URL.
  //---> Contoh: tadi buka profil "budi", lalu klik ke profil "andi". State masih berisi data budi.
  //---> Tanpa pengecekan ini, data budi akan sempat tampil di halaman andi.
  //---> Kalau tidak cocok -> null -> nanti tampil "Loading...".
  //---> ?. = optional chaining, aman kalau profile masih null.

  useEffect(() => {
    let cancelled = false;//---> bendera penanda "request ini sudah dibatalkan/basi atau belum".
    api(`/users/${username}`).then(async (r) => {//---> minta data user ke server. async karena di dalamnya ada await.
      if (cancelled) return;//---> kalau sudah basi (user keburu pindah halaman), abaikan hasilnya.
      if (!r.ok) {//---> user tidak ditemukan / error dari server.
        setProfile({ username, notFound: true });//---> simpan status notFound supaya nanti tampil "User not found."
        return;
      }
      setProfile({ username, user: r.data, games: [], notFound: false });
      //---> tahap 1: tampilkan dulu data user (nama + highscores), games dikosongkan sementara.
      //---> jadi halaman tidak menunggu semua data game selesai diambil.

      // ambil thumbnail dan score count tiap game (urutan dari API dipertahankan)
      const details = await Promise.all(
        r.data.authoredGames.map((g) => api(`/games/${g.slug}`).then((x) => (x.ok ? x.data : g)))
      );
      //---> authoredGames dari /users cuma berisi info singkat. Detail (thumbnail, scoreCount) harus minta per game.
      //---> .map -> bikin satu request untuk tiap game, hasilnya array of Promise.
      //---> Promise.all -> jalankan semua request BERSAMAAN (paralel, lebih cepat daripada satu-satu),
      //---> lalu tunggu semuanya selesai. Urutan hasil sama dengan urutan awal.
      //---> (x.ok ? x.data : g) -> kalau request detail berhasil pakai datanya, kalau gagal pakai data singkat g sebagai cadangan.
      if (!cancelled) setProfile({ username, user: r.data, games: details, notFound: false });
      //---> tahap 2: cek lagi belum basi, lalu isi games dengan data lengkap.
    });
    return () => { cancelled = true; };
    //---> cleanup function: dijalankan React saat username berubah atau komponen ditutup.
    //---> Dia menandai request lama sebagai basi, supaya hasilnya tidak menimpa data profil yang baru.
    //---> Ini mencegah bug "race condition" (request lama selesai belakangan dan menimpa yang baru).
  }, [username]);//---> efek jalan ulang setiap username di URL berubah.

  if (!currentProfile) return <p>Loading...</p>;//---> data belum ada / belum cocok dengan URL -> tampilkan loading.
  if (currentProfile.notFound) return <p>User not found.</p>;//---> server bilang user tidak ada.
  const { user, games } = currentProfile;//---> destructuring: ambil user dan games supaya di bawah tinggal tulis user / games.

  return (
    <div>
      <h1>{user.username}</h1>

      {games.length > 0 && (//---> tampilkan section ini hanya kalau user punya game. Kalau 0, tidak muncul sama sekali.
        <section>
          <h2>Authored Games</h2>
          <div className="game-list">
            {games.map((g) => (//---> .map = ubah tiap game jadi satu kartu JSX.
              <div className="game-card" key={g.slug}>
                {/*---> key wajib unik untuk tiap item di list, supaya React tahu item mana yang berubah. slug cocok karena unik */}
                {g.thumbnail ? (
                  <img src={BASE + g.thumbnail} alt="" width="120" height="120" />
                  //---> thumbnail dari API cuma path, jadi digabung dengan BASE jadi URL lengkap.
                  //---> alt="" artinya gambar dekoratif (screen reader akan melewatinya).
                ) : (
                  <div style={{ width: 120, height: 120, background: "#ccc" }}>No image</div>
                  //---> kalau tidak ada thumbnail, tampilkan kotak abu-abu pengganti dengan ukuran sama.
                  //---> style={{ ... }} kurung kurawal dua kali: luar = JS dalam JSX, dalam = objek style.
                )}
                <h3>{g.title}</h3>
                <p>{g.description}</p>
                <p>Score count: {g.scoreCount ?? 0}</p>
                {/*---> ?? (nullish coalescing) = kalau scoreCount null/undefined, pakai 0.
                ---> Beda dengan ||: kalau scoreCount memang 0, tetap 0 (tidak dianggap kosong) */}
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2>Highscores</h2>
        {user.highscores.length === 0 ? (//---> ternary: kalau belum ada skor...
          <p>No scores yet.</p>//---> ...tampilkan pesan ini.
        ) : (
          <ul>
            {user.highscores.map((h) => (
              <li key={h.game.slug}>
                <Link to={`/games/${h.game.slug}`}>{h.game.title}</Link>: {h.score}
                {/*---> judul game jadi link ke halaman game tersebut, lalu skornya di sampingnya */}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}