import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import {
  formatDate,
  formatDuration,
  formatTime,
  minutesBetween
} from '../utils/time.js';

export default function MyAttendance() {
  const { user } = useAuth();
  const { checkins } = useData();

  const mine = useMemo(() => {
    return checkins
      .filter((c) => c.employeeId === user.id)
      .sort((a, b) => new Date(b.checkIn) - new Date(a.checkIn));
  }, [checkins, user.id]);

  const stats = useMemo(() => {
    const last7 = new Date();
    last7.setDate(last7.getDate() - 7);
    const recent = mine.filter((c) => new Date(c.checkIn) >= last7);
    const totalMins = recent.reduce((acc, c) => {
      if (!c.checkOut) return acc;
      return acc + minutesBetween(c.checkIn, c.checkOut);
    }, 0);
    return {
      sessions: mine.length,
      last7Sessions: recent.length,
      last7Hours: (totalMins / 60).toFixed(1)
    };
  }, [mine]);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>My Attendance</h1>
          <p className="muted">A log of your check-ins and shift durations.</p>
        </div>
      </header>

      <section className="grid grid-3">
        <StatCard label="Total check-ins" value={stats.sessions} />
        <StatCard label="Last 7 days" value={stats.last7Sessions} />
        <StatCard label="Hours (last 7d)" value={stats.last7Hours} suffix="h" />
      </section>

      <section className="card">
        <div className="card-body">
          <div className="kicker">History</div>
          {mine.length === 0 ? (
            <p className="muted">No check-ins yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                {mine.map((c) => (
                  <tr key={c.id}>
                    <td>{formatDate(c.checkIn)}</td>
                    <td>{formatTime(c.checkIn)}</td>
                    <td>
                      {c.checkOut ? formatTime(c.checkOut) : <span className="badge badge-live">Active</span>}
                    </td>
                    <td>
                      {c.checkOut ? formatDuration(minutesBetween(c.checkIn, c.checkOut)) : '—'}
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

function StatCard({ label, value, suffix }) {
  return (
    <div className="card">
      <div className="card-body">
        <div className="kicker">{label}</div>
        <div className="stat-value">
          {value}
          {suffix && <span className="stat-suffix">{suffix}</span>}
        </div>
      </div>
    </div>
  );
}
