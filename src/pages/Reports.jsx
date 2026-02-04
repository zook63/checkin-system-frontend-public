import { useMemo, useState } from 'react';
import { useData } from '../context/DataContext.jsx';
import { formatDate, formatDuration, minutesBetween, todayISO } from '../utils/time.js';

const RANGES = [
  { id: '7', label: 'Last 7 days', days: 7 },
  { id: '30', label: 'Last 30 days', days: 30 },
  { id: '90', label: 'Last 90 days', days: 90 }
];

export default function Reports() {
  const { employees, schedules, checkins } = useData();
  const [rangeId, setRangeId] = useState('7');
  const range = RANGES.find((r) => r.id === rangeId);

  const startDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - range.days + 1);
    return d;
  }, [range.days]);

  const days = useMemo(() => {
    const out = [];
    for (let i = 0; i < range.days; i += 1) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      out.push(todayISO(d));
    }
    return out;
  }, [startDate, range.days]);

  const employeesByRole = employees.filter((e) => e.role === 'employee');

  const perDay = useMemo(() => {
    return days.map((day) => {
      const cks = checkins.filter((c) => c.checkIn.slice(0, 10) === day);
      const sessions = schedules.filter((s) => s.start.slice(0, 10) === day);
      const uniquePresent = new Set(cks.map((c) => c.employeeId)).size;
      const totalMins = cks.reduce(
        (acc, c) => acc + (c.checkOut ? minutesBetween(c.checkIn, c.checkOut) : 0),
        0
      );
      const sessionMins = sessions.reduce(
        (acc, s) => acc + minutesBetween(s.start, s.end),
        0
      );
      return {
        day,
        checkins: cks.length,
        present: uniquePresent,
        sessions: sessions.length,
        utilization:
          totalMins === 0 ? 0 : Math.min(100, Math.round((sessionMins / totalMins) * 100)),
        totalMins,
        sessionMins,
        attendanceRate:
          employeesByRole.length === 0
            ? 0
            : Math.round((uniquePresent / employeesByRole.length) * 100)
      };
    });
  }, [days, checkins, schedules, employeesByRole.length]);

  const summary = useMemo(() => {
    const totalCheckins = perDay.reduce((a, d) => a + d.checkins, 0);
    const totalSessions = perDay.reduce((a, d) => a + d.sessions, 0);
    const totalMins = perDay.reduce((a, d) => a + d.totalMins, 0);
    const avgAttendance = perDay.length
      ? Math.round(perDay.reduce((a, d) => a + d.attendanceRate, 0) / perDay.length)
      : 0;
    return { totalCheckins, totalSessions, totalMins, avgAttendance };
  }, [perDay]);

  const perEmployee = useMemo(() => {
    return employeesByRole.map((emp) => {
      const cks = checkins.filter(
        (c) =>
          c.employeeId === emp.id &&
          new Date(c.checkIn) >= startDate
      );
      const sessions = schedules.filter(
        (s) =>
          s.employeeId === emp.id &&
          new Date(s.start) >= startDate
      );
      const totalMins = cks.reduce(
        (acc, c) => acc + (c.checkOut ? minutesBetween(c.checkIn, c.checkOut) : 0),
        0
      );
      return {
        employee: emp,
        checkins: cks.length,
        sessions: sessions.length,
        hours: (totalMins / 60).toFixed(1)
      };
    });
  }, [employeesByRole, checkins, schedules, startDate]);

  const maxBar = Math.max(1, ...perDay.map((d) => Math.max(d.checkins, d.sessions)));

  const exportCSV = () => {
    const lines = [
      'date,checkins,attendance_rate,sessions,scheduled_minutes,worked_minutes',
      ...perDay.map((d) =>
        [d.day, d.checkins, d.attendanceRate, d.sessions, d.sessionMins, d.totalMins].join(',')
      )
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report-${range.id}-days.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Reports</h1>
          <p className="muted">Daily and historical scheduling and attendance analytics.</p>
        </div>
        <div className="filter-row">
          <div className="filter-tabs">
            {RANGES.map((r) => (
              <button
                key={r.id}
                className={`tab${rangeId === r.id ? ' tab--active' : ''}`}
                onClick={() => setRangeId(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button className="btn btn-secondary" onClick={exportCSV}>
            Export CSV
          </button>
        </div>
      </header>

      <section className="grid grid-4">
        <StatCard label="Check-ins" value={summary.totalCheckins} />
        <StatCard label="Sessions held" value={summary.totalSessions} />
        <StatCard label="Total worked" value={formatDuration(summary.totalMins)} />
        <StatCard label="Avg attendance" value={`${summary.avgAttendance}%`} />
      </section>

      <section className="card">
        <div className="card-body">
          <div className="kicker">Daily breakdown</div>
          <div className="chart">
            {perDay.map((d) => (
              <div key={d.day} className="chart-col" title={`${formatDate(d.day)}: ${d.checkins} check-ins, ${d.sessions} sessions`}>
                <div className="bar-stack">
                  <div
                    className="bar bar-checkins"
                    style={{ height: `${(d.checkins / maxBar) * 100}%` }}
                  />
                  <div
                    className="bar bar-sessions"
                    style={{ height: `${(d.sessions / maxBar) * 100}%` }}
                  />
                </div>
                <div className="chart-label">
                  {new Date(d.day).toLocaleDateString(undefined, {
                    month: 'numeric',
                    day: 'numeric'
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="legend">
            <span><i className="dot dot-checkin" /> Check-ins</span>
            <span><i className="dot dot-schedule" /> Sessions</span>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-body">
          <div className="kicker">Per-employee summary</div>
          <table className="table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Check-ins</th>
                <th>Sessions</th>
                <th>Hours</th>
              </tr>
            </thead>
            <tbody>
              {perEmployee.map(({ employee, checkins, sessions, hours }) => (
                <tr key={employee.id}>
                  <td className="cell-strong">{employee.name}</td>
                  <td>{employee.department || '—'}</td>
                  <td>{checkins}</td>
                  <td>{sessions}</td>
                  <td>{hours}</td>
                </tr>
              ))}
              {perEmployee.length === 0 && (
                <tr>
                  <td colSpan={5} className="muted">No employees to report on.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="card">
      <div className="card-body">
        <div className="kicker">{label}</div>
        <div className="stat-value">{value}</div>
      </div>
    </div>
  );
}
