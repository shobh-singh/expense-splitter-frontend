import { useEffect, useState } from "react";
import "./index.css";
const API = "http://localhost:8080/api";

export default function App() {
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activeGroupId, setActiveGroupId] = useState(null);
  const [summary, setSummary] = useState({ expenses: [], settlements: [] });
  const [error, setError] = useState("");

  const [userName, setUserName] = useState("");
  const [groupName, setGroupName] = useState("");
  const [memberId, setMemberId] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [paidById, setPaidById] = useState("");

  async function loadBase() {
    try {
      setError("");
      const [uRes, gRes] = await Promise.all([
        fetch(`${API}/users`),
        fetch(`${API}/groups`),
      ]);
      if (!uRes.ok || !gRes.ok) throw new Error("Backend API load nahi ho pa rahi");
      const uData = await uRes.json();
      const gData = await gRes.json();
      setUsers(uData);
      setGroups(gData);
      if (!activeGroupId && gData.length > 0) setActiveGroupId(gData[0].id);
      if (!paidById && uData.length > 0) setPaidById(uData[0].id);
    } catch (err) {
      setError(err.message || "Network error");
    }
  }

  async function loadSummary(gId) {
    if (!gId) return;
    try {
      const res = await fetch(`${API}/groups/${gId}/summary`);
      if (!res.ok) throw new Error("Summary load nahi ho pa rahi");
      setSummary(await res.json());
    } catch (err) {
      setError(err.message || "Summary error");
    }
  }

  useEffect(() => {
    loadBase();
  }, []);

  useEffect(() => {
    loadSummary(activeGroupId);
  }, [activeGroupId]);

  const nameOf = (id) => users.find((u) => u.id === Number(id))?.name || "User";
  const activeGroup = groups.find((g) => g.id === activeGroupId);

  async function addUser(e) {
    e.preventDefault();
    if (!userName.trim()) return;
    await fetch(`${API}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: userName.trim() }),
    });
    setUserName("");
    loadBase();
  }

  async function addGroup(e) {
    e.preventDefault();
    if (!groupName.trim()) return;
    const res = await fetch(`${API}/groups`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: groupName.trim() }),
    });
    const created = await res.json();
    setGroupName("");
    await loadBase();
    setActiveGroupId(created.id);
  }

  async function addMember(e) {
    e.preventDefault();
    if (!activeGroupId || !memberId) return;
    await fetch(`${API}/groups/${activeGroupId}/members/${memberId}`, {
      method: "POST",
    });
    setMemberId("");
    await loadBase();
    loadSummary(activeGroupId);
  }

  async function addExpense(e) {
    e.preventDefault();
    if (!activeGroupId || !title.trim() || !amount || !paidById) return;
    await fetch(`${API}/groups/${activeGroupId}/expenses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title.trim(),
        amount: Number(amount),
        paidById: Number(paidById),
      }),
    });
    setTitle("");
    setAmount("");
    loadSummary(activeGroupId);
  }

  return (
    <div className="wrap">
      <div className="top">
        <div>
          <h1>Expense Splitter</h1>
          <p>React + Spring Boot + MySQL</p>
        </div>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: 16, borderColor: "#ef4444" }}>
          <strong>Error:</strong> {error} (Check karo ki Spring Boot 8080 pe chal raha hai)
        </div>
      )}

      <div className="grid-2">
        <section className="card">
          <h2>1. Users</h2>
          <form className="row" onSubmit={addUser}>
            <input
              placeholder="User name"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
            />
            <button>Add</button>
          </form>
          <ul className="list">
            {users.map((u) => (
              <li className="item" key={u.id}>
                <span>{u.name}</span>
                <span className="muted">ID: {u.id}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2>2. Groups & Members</h2>
          <form className="row" onSubmit={addGroup}>
            <input
              placeholder="Group name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
            />
            <button>Create</button>
          </form>

          <div className="chips">
            {groups.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`chip ${g.id === activeGroupId ? "active" : ""}`}
                onClick={() => setActiveGroupId(g.id)}
              >
                {g.name}
              </button>
            ))}
          </div>

          {activeGroup && (
            <>
              <form className="row" onSubmit={addMember}>
                <select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                  <option value="">Member chuno</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
                <button>Add Member</button>
              </form>
              <div className="muted">
                Members:{" "}
                {(activeGroup.memberIds || []).map(nameOf).join(", ") || "Koi nahi"}
              </div>
            </>
          )}
        </section>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <h2>3. Kharcha & Kaun Kisko Dega ({activeGroup?.name || "—"})</h2>
        <form className="row" onSubmit={addExpense}>
          <input
            placeholder="Title (e.g. Dinner)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            type="number"
            min="1"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <select value={paidById} onChange={(e) => setPaidById(e.target.value)}>
            <option value="">Paid by</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
          <button>Add Expense</button>
        </form>

        <div className="grid-2">
          <div>
            <p className="muted">Settlements</p>
            <ul className="list">
              {summary.settlements?.length ? (
                summary.settlements.map((s, i) => (
                  <li className="item settle" key={i}>
                    {s}
                  </li>
                ))
              ) : (
                <li className="item muted">Koi settlement pending nahi hai.</li>
              )}
            </ul>
          </div>

          <div>
            <p className="muted">Expenses</p>
            <ul className="list">
              {(summary.expenses || []).map((ex) => (
                <li className="item" key={ex.id}>
                  <span>
                    {ex.title} <span className="muted">({nameOf(ex.paidById)})</span>
                  </span>
                  <strong>Rs.{ex.amount}</strong>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}