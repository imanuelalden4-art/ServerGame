import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";

export default function ManageList() {
  const me = localStorage.getItem("username");
  const [games, setGames] = useState([]);
  const [form, setForm] = useState({ title: "", description: "" });
  const [msg, setMsg] = useState("");
  const navigate = useNavigate();

  const load = useCallback(
    () => api(`/users/${me}`).then((r) => r.ok && setGames(r.data.authoredGames)),
    [me]
  );
  useEffect(() => { load(); }, [load]);

  async function create(e) {
    e.preventDefault();
    setMsg("");
    const r = await api("/games", { method: "POST", body: form });
    if (r.ok) return navigate(`/manage/${r.data.slug}`);
    if (r.data?.violations) {
      const [f, v] = Object.entries(r.data.violations)[0];
      setMsg(`${f}: ${v.message}`);
    } else setMsg(r.data?.slug || r.data?.message || "Failed");
  }

  return (
    <div>
      <h1>Manage Games</h1>
      {msg && <div className="alert" role="alert" style={{ color: "red" }}>{msg}</div>}

      <form onSubmit={create}>
        <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <button type="submit">Create Game</button>
      </form>

      <ul>
        {games.map((g) => (
          <li key={g.slug}>
            {g.title} <Link to={`/manage/${g.slug}`}>Manage {g.title}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}