export default function Home() {
  return (
    <div>
      <h1>Home</h1>
      <p>Username: <b>{localStorage.getItem("username")}</b></p>
      <p>Role: <b>{localStorage.getItem("role")}</b></p>
    </div>
  );
}

// ini serius masih harus di jelasin??? apa nya yang perlu coba?? ini cuma html biasa sama js biasa
// ngerti lah alden, jangan bodoh bodoh amat