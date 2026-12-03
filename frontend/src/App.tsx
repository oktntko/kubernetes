import { FormEvent, useEffect, useState } from "react";

interface Task {
  id: number;
  title: string;
  completed: boolean;
  created_at: string;
}

interface PodInfo {
  pod: string;
  nodeEnv: string;
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [podInfo, setPodInfo] = useState<PodInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    try {
      setError(null);
      const [tasksRes, infoRes] = await Promise.all([
        fetch("/api/tasks"),
        fetch("/api/info"),
      ]);
      if (!tasksRes.ok) throw new Error("タスクの取得に失敗しました");
      const tasksData: Task[] = await tasksRes.json();
      setTasks(tasksData);
      if (infoRes.ok) {
        setPodInfo(await infoRes.json());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "通信エラー");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    try {
      setError(null);
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
      if (!res.ok) throw new Error("作成に失敗しました");
      const created: Task = await res.json();
      setTasks((prev) => [created, ...prev]);
      setTitle("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "作成エラー");
    }
  }

  async function handleToggle(task: Task) {
    try {
      setError(null);
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !task.completed }),
      });
      if (!res.ok) throw new Error("更新に失敗しました");
      const updated: Task = await res.json();
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "更新エラー");
    }
  }

  async function handleDelete(id: number) {
    try {
      setError(null);
      const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("削除に失敗しました");
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "削除エラー");
    }
  }

  return (
    <main className="container">
      <header className="header">
        <div>
          <h1>K8s Task Manager</h1>
          <p className="subtitle">React + Node.js (TypeScript) + PostgreSQL on Kubernetes</p>
        </div>
        {podInfo && (
          <div className="pod-badge" title="応答したバックエンド Pod 名">
            Pod: <code>{podInfo.pod}</code>
          </div>
        )}
      </header>

      <form className="form" onSubmit={handleAdd}>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="新しいタスクを入力..."
          aria-label="新しいタスク"
        />
        <button type="submit">追加</button>
      </form>

      {error && <p className="error">{error}</p>}

      {loading ? (
        <p className="empty">読み込み中...</p>
      ) : tasks.length === 0 ? (
        <p className="empty">タスクはまだありません</p>
      ) : (
        <ul className="list">
          {tasks.map((task) => (
            <li key={task.id} className={task.completed ? "item done" : "item"}>
              <label>
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => handleToggle(task)}
                />
                <span>{task.title}</span>
              </label>
              <button
                type="button"
                className="delete"
                onClick={() => handleDelete(task.id)}
              >
                削除
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
