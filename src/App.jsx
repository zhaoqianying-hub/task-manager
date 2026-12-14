import { useEffect, useMemo, useState } from 'react';

const PRIORITIES = ['高', '中', '低'];
const FILTERS = ['全部', '高', '中', '低'];

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error((data && (data.error || data.detail)) || `请求失败（${res.status}）`);
  }
  return data;
}

function formatTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('全部');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('中');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadTasks = async (currentFilter = filter) => {
    try {
      setLoading(true);
      setError('');
      const query = currentFilter === '全部' ? '' : `?priority=${encodeURIComponent(currentFilter)}`;
      const data = await request(`/api/tasks${query}`);
      setTasks(data || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const handleAdd = async (e) => {
    e.preventDefault();
    const value = title.trim();
    if (!value) {
      setError('请先输入任务标题');
      return;
    }
    try {
      setSubmitting(true);
      setError('');
      await request('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({ title: value, priority }),
      });
      setTitle('');
      setPriority('中');
      await loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (task) => {
    try {
      setBusyId(task.id);
      setError('');
      await request(`/api/tasks/${task.id}/toggle`, { method: 'POST' });
      if (filter === '全部') {
        setTasks((prev) =>
          prev.map((t) => (t.id === task.id ? { ...t, completed: !t.completed } : t))
        );
      } else {
        await loadTasks();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (task) => {
    if (!window.confirm(`确定删除任务「${task.title}」吗？`)) return;
    try {
      setBusyId(task.id);
      setError('');
      await request(`/api/tasks/${task.id}`, { method: 'DELETE' });
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.completed).length;
    const highLeft = tasks.filter((t) => !t.completed && t.priority === '高').length;
    return { total, done, highLeft };
  }, [tasks]);

  return (
    <div className="page">
      <div className="card">
        <header className="head">
          <div>
            <h1>智能任务管理系统</h1>
            <p className="subtitle">Node.js + React + Supabase · 数据云端保存</p>
          </div>
          <div className="stats">
            <span>
              共 <b>{stats.total}</b> 条
            </span>
            <span>
              已完成 <b>{stats.done}</b> 条
            </span>
            <span>
              高优先级待办 <b className="hot">{stats.highLeft}</b> 条
            </span>
          </div>
        </header>

        <form className="add-row" onSubmit={handleAdd}>
          <input
            className="input"
            type="text"
            placeholder="今天要做什么？输入任务标题…"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select
            className="select"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}优先级
              </option>
            ))}
          </select>
          <button className="btn primary" type="submit" disabled={submitting}>
            {submitting ? '添加中…' : '添加'}
          </button>
        </form>

        <div className="filters">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className={`chip ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>

        {error && (
          <div className="alert">
            <span>{error}</span>
            <button type="button" className="alert-close" onClick={() => setError('')}>
              ×
            </button>
          </div>
        )}

        <ul className="list">
          {loading && <li className="empty">加载中…</li>}

          {!loading && tasks.length === 0 && (
            <li className="empty">
              {filter === '全部' ? '还没有任务，先添加第一条吧 ✍️' : `没有「${filter}」优先级的任务`}
            </li>
          )}

          {!loading &&
            tasks.map((task) => (
              <li key={task.id} className={`item ${task.completed ? 'done' : ''}`}>
                <button
                  type="button"
                  className={`check ${task.completed ? 'checked' : ''}`}
                  onClick={() => handleToggle(task)}
                  disabled={busyId === task.id}
                  title={task.completed ? '标记为未完成' : '标记为已完成'}
                  aria-label={task.completed ? '标记为未完成' : '标记为已完成'}
                >
                  {task.completed ? '✓' : ''}
                </button>

                <div className="content">
                  <p className="title">{task.title}</p>
                  <div className="meta">
                    <span className={`badge ${task.priority}`}>{task.priority}</span>
                    <span className={`status ${task.completed ? 'ok' : ''}`}>
                      {task.completed ? '已完成' : '未完成'}
                    </span>
                    <span className="time">{formatTime(task.created_at)}</span>
                  </div>
                </div>

                <div className="actions">
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => handleToggle(task)}
                    disabled={busyId === task.id}
                  >
                    {task.completed ? '撤销完成' : '完成'}
                  </button>
                  <button
                    type="button"
                    className="btn danger"
                    onClick={() => handleDelete(task)}
                    disabled={busyId === task.id}
                  >
                    删除
                  </button>
                </div>
              </li>
            ))}
        </ul>
      </div>

      <footer className="foot">数据实时保存至 Supabase PostgreSQL 云端数据库</footer>
    </div>
  );
}
