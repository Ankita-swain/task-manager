import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:5000/api/tasks";
const STATUSES = ["todo", "in-progress", "done"];

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState({ title: "", description: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState({});

  const loadTasks = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(filter ? `${API}?status=${filter}` : API);
      if (!res.ok) throw new Error("Failed to load tasks");
      setTasks(await res.json());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [filter]);

  const request = async (url, options) => {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Something went wrong");
    return data;
  };

  const addTask = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("Title is required");
    try {
      setError("");
      await request(API, { method: "POST", body: JSON.stringify(form) });
      setForm({ title: "", description: "" });
      loadTasks();
    } catch (e) {
      setError(e.message);
    }
  };

  const updateTask = async (id, changes) => {
    try {
      await request(`${API}/${id}`, {
        method: "PUT",
        body: JSON.stringify(changes),
      });
      loadTasks();
    } catch (e) {
      setError(e.message);
    }
  };

  const deleteTask = async (id) => {
    try {
      await request(`${API}/${id}`, { method: "DELETE" });
      loadTasks();
    } catch (e) {
      setError(e.message);
    }
  };

  const editTitle = (task) => {
    const title = window.prompt("Edit title", task.title);
    if (title && title.trim()) updateTask(task._id, { title });
  };

  const suggest = async (task) => {
    try {
      const data = await request(`${API}/suggest`, {
        method: "POST",
        body: JSON.stringify({ title: task.title }),
      });
      setSuggestions((s) => ({ ...s, [task._id]: data.subtasks }));
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="container">
      <h1>Task Manager</h1>

      {error && <p className="error">{error}</p>}

      <form onSubmit={addTask} className="form">
        <input
          placeholder="Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <input
          placeholder="Description (optional)"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <button type="submit">Add task</button>
      </form>

      <select value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="">All statuses</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      {loading && <p>Loading...</p>}
      {!loading && tasks.length === 0 && <p>No tasks yet. Add one above.</p>}

      <ul className="list">
        {tasks.map((task) => (
          <li key={task._id} className="card">
            <strong>{task.title}</strong>
            {task.description && <p>{task.description}</p>}

            <div className="actions">
              <select
                value={task.status}
                onChange={(e) => updateTask(task._id, { status: e.target.value })}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <button onClick={() => editTitle(task)}>Edit</button>
              <button onClick={() => suggest(task)}>Suggest subtasks</button>
              <button onClick={() => deleteTask(task._id)}>Delete</button>
            </div>

            {suggestions[task._id] && (
              <ul className="subtasks">
                {suggestions[task._id].map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
