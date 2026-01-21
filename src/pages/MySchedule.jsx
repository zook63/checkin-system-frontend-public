import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import {
  formatDate,
  formatDuration,
  formatTime,
  minutesBetween,
  todayISO
} from '../utils/time.js';

const blankForm = () => ({
  title: '',
  notes: '',
  date: todayISO(),
  startTime: '09:00',
  endTime: '10:00'
});

export default function MySchedule() {
  const { user } = useAuth();
  const { schedules, addSchedule, updateSchedule, removeSchedule } = useData();
  const [form, setForm] = useState(blankForm());
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('upcoming');

  const mine = useMemo(() => {
    const now = Date.now();
    const all = schedules
      .filter((s) => s.employeeId === user.id)
      .sort((a, b) => new Date(a.start) - new Date(b.start));
    if (filter === 'upcoming') return all.filter((s) => new Date(s.end).getTime() >= now);
    if (filter === 'past') return all.filter((s) => new Date(s.end).getTime() < now).reverse();
    return all;
  }, [schedules, user.id, filter]);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const s of mine) {
      const key = s.start.slice(0, 10);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(s);
    }
    return Array.from(map.entries());
  }, [mine]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const resetForm = () => {
    setForm(blankForm());
    setEditingId(null);
    setError('');
  };

  const submit = (e) => {
    e.preventDefault();
    setError('');
    if (editingId) {
      const startISO = new Date(`${form.date}T${form.startTime}`).toISOString();
      const endISO = new Date(`${form.date}T${form.endTime}`).toISOString();
      const r = updateSchedule(editingId, {
        title: form.title,
        notes: form.notes,
        start: startISO,
        end: endISO
      });
      if (!r.ok) {
        setError(r.error);
        return;
      }
    } else {
      const r = addSchedule({ ...form, employeeId: user.id });
      if (!r.ok) {
        setError(r.error);
        return;
      }
    }
    resetForm();
  };

  const startEdit = (s) => {
    const d = new Date(s.start);
    const e = new Date(s.end);
    const pad = (n) => String(n).padStart(2, '0');
    setEditingId(s.id);
    setForm({
      title: s.title,
      notes: s.notes,
      date: s.start.slice(0, 10),
      startTime: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
      endTime: `${pad(e.getHours())}:${pad(e.getMinutes())}`
    });
    setError('');
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>My Schedule</h1>
          <p className="muted">Plan your treatment sessions and avoid conflicts.</p>
        </div>
        <div className="filter-tabs">
          {['upcoming', 'past', 'all'].map((f) => (
            <button
              key={f}
              className={`tab${filter === f ? ' tab--active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-2 grid-2--reverse">
        <section className="card">
          <div className="card-body">
            <div className="kicker">{editingId ? 'Edit session' : 'New session'}</div>
            <form onSubmit={submit} className="form">
              <label className="field">
                <span>Title</span>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Physical Therapy"
                  required
                />
              </label>
              <label className="field">
                <span>Date</span>
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  required
                />
              </label>
              <div className="field-row">
                <label className="field">
                  <span>Start</span>
                  <input
                    type="time"
                    name="startTime"
                    value={form.startTime}
                    onChange={handleChange}
                    required
                  />
                </label>
                <label className="field">
                  <span>End</span>
                  <input
                    type="time"
                    name="endTime"
                    value={form.endTime}
                    onChange={handleChange}
                    required
                  />
                </label>
              </div>
              <label className="field">
                <span>Notes</span>
                <textarea
                  name="notes"
                  rows="3"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Optional"
                />
              </label>

              {error && <div className="alert alert-error">{error}</div>}

              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Save changes' : 'Add session'}
                </button>
                {editingId && (
                  <button type="button" className="btn btn-ghost" onClick={resetForm}>
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </section>

        <section>
          {grouped.length === 0 ? (
            <div className="card">
              <div className="card-body empty">
                <h3>Nothing scheduled</h3>
                <p className="muted">
                  {filter === 'past'
                    ? 'No past sessions.'
                    : 'Use the form to add your first session.'}
                </p>
              </div>
            </div>
          ) : (
            grouped.map(([day, items]) => (
              <div key={day} className="card">
                <div className="card-body">
                  <div className="day-header">
                    <h3>{formatDate(day)}</h3>
                    <span className="muted small">{items.length} session{items.length === 1 ? '' : 's'}</span>
                  </div>
                  <ul className="session-list">
                    {items.map((s) => (
                      <li key={s.id} className="session-item">
                        <div className="session-time">
                          <strong>{formatTime(s.start)}</strong>
                          <span className="muted small">
                            {formatDuration(minutesBetween(s.start, s.end))}
                          </span>
                        </div>
                        <div className="session-body">
                          <div className="session-title">{s.title}</div>
                          {s.notes && <div className="small">{s.notes}</div>}
                        </div>
                        <div className="session-actions">
                          <button className="btn btn-ghost btn-sm" onClick={() => startEdit(s)}>
                            Edit
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => {
                              if (confirm('Remove this session?')) removeSchedule(s.id);
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
