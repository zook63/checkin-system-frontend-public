import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import {
  formatDate,
  formatDuration,
  formatTime,
  minutesBetween,
  todayISO
} from '../utils/time.js';

export default function EmployeeHome() {
  const { user } = useAuth();
  const { schedules, checkins, openCheckinFor, checkIn, checkOut } = useData();
  const [now, setNow] = useState(new Date());
  const [error, setError] = useState('');

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const open = openCheckinFor(user.id);
  const today = todayISO();

  const todaysSessions = useMemo(() => {
    return schedules
      .filter((s) => s.employeeId === user.id && s.start.slice(0, 10) === today)
      .sort((a, b) => new Date(a.start) - new Date(b.start));
  }, [schedules, user.id, today]);

  const recent = useMemo(() => {
    return checkins
      .filter((c) => c.employeeId === user.id)
      .sort((a, b) => new Date(b.checkIn) - new Date(a.checkIn))
      .slice(0, 5);
  }, [checkins, user.id]);

  const handleIn = () => {
    setError('');
    const r = checkIn(user.id);
    if (!r.ok) setError(r.error);
  };

  const handleOut = () => {
    setError('');
    const r = checkOut(user.id);
    if (!r.ok) setError(r.error);
  };

  const elapsed = open
    ? formatDuration(minutesBetween(open.checkIn, now.toISOString()))
    : null;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Welcome back, {user.name.split(' ')[0]}</h1>
          <p className="muted">{formatDate(now.toISOString())} · {formatTime(now.toISOString())}</p>
        </div>
      </header>

      <section className="grid grid-2">
        <div className="card card--accent">
          <div className="card-body">
            <div className="kicker">Time clock</div>
            <h2 className="card-title">
              {open ? 'You are checked in' : 'You are not checked in'}
            </h2>
            {open ? (
              <>
                <div className="big-stat">
                  <span className="big-stat-value">{elapsed}</span>
                  <span className="big-stat-label">since {formatTime(open.checkIn)}</span>
                </div>
                <button className="btn btn-danger" onClick={handleOut}>
                  Check out
                </button>
              </>
            ) : (
              <>
                <p className="muted">Tap below to start your shift.</p>
                <button className="btn btn-primary" onClick={handleIn}>
                  Check in now
                </button>
              </>
            )}
            {error && <div className="alert alert-error mt">{error}</div>}
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="kicker">Today's sessions</div>
            <h2 className="card-title">{todaysSessions.length} scheduled treatments</h2>
            {todaysSessions.length === 0 ? (
              <p className="muted">Nothing on the books for today. Enjoy the breathing room.</p>
            ) : (
              <ul className="session-list">
                {todaysSessions.map((s) => (
                  <li key={s.id} className="session-item">
                    <div className="session-time">
                      <strong>{formatTime(s.start)}</strong>
                      <span className="muted small">
                        {formatDuration(minutesBetween(s.start, s.end))}
                      </span>
                    </div>
                    <div>
                      <div className="session-title">{s.title}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-body">
          <div className="kicker">Recent check-ins</div>
          {recent.length === 0 ? (
            <p className="muted">No check-ins yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>In</th>
                  <th>Out</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((c) => (
                  <tr key={c.id}>
                    <td>{formatDate(c.checkIn)}</td>
                    <td>{formatTime(c.checkIn)}</td>
                    <td>{c.checkOut ? formatTime(c.checkOut) : <span className="badge badge-live">Active</span>}</td>
                    <td>
                      {c.checkOut
                        ? formatDuration(minutesBetween(c.checkIn, c.checkOut))
                        : formatDuration(minutesBetween(c.checkIn, now.toISOString()))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
