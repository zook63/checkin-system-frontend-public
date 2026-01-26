import { useEffect, useMemo, useState } from 'react';
import { useData } from '../context/DataContext.jsx';
import {
  formatDate,
  formatDuration,
  formatTime,
  minutesBetween,
  todayISO
} from '../utils/time.js';

export default function EmployerDashboard() {
  const { employees, schedules, checkins, activity } = useData();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30 * 1000);
    return () => clearInterval(id);
  }, []);

  const today = todayISO();
  const employeesByRole = employees.filter((e) => e.role === 'employee');
  const empMap = useMemo(
    () => Object.fromEntries(employees.map((e) => [e.id, e])),
    [employees]
  );

  const todaysSchedules = useMemo(() => {
    return schedules
      .filter((s) => s.start.slice(0, 10) === today)
      .sort((a, b) => new Date(a.start) - new Date(b.start));
  }, [schedules, today]);

  const todaysCheckins = useMemo(() => {
    return checkins.filter((c) => c.checkIn.slice(0, 10) === today);
  }, [checkins, today]);

  const activeNow = todaysCheckins.filter((c) => !c.checkOut);
  const attendanceRate =
    employeesByRole.length === 0
      ? 0
      : Math.round((new Set(todaysCheckins.map((c) => c.employeeId)).size /
          employeesByRole.length) *
          100);

  const scheduledMinutes = todaysSchedules.reduce(
    (acc, s) => acc + minutesBetween(s.start, s.end),
    0
  );

  // Per-employee status today
  const perEmployee = employeesByRole.map((e) => {
    const cks = todaysCheckins.filter((c) => c.employeeId === e.id);
    const open = cks.find((c) => !c.checkOut);
    const totalMins = cks.reduce(
      (acc, c) => acc + minutesBetween(c.checkIn, c.checkOut || now.toISOString()),
      0
    );
    const sessions = todaysSchedules.filter((s) => s.employeeId === e.id);
    return {
      employee: e,
      open,
      checkInCount: cks.length,
      sessions: sessions.length,
      totalMins
    };
  });

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Operations Dashboard</h1>
          <p className="muted">{formatDate(now.toISOString())}</p>
        </div>
      </header>

      <section className="grid grid-4">
        <StatCard label="Employees" value={employeesByRole.length} />
        <StatCard label="Active now" value={activeNow.length} accent="green" />
        <StatCard
          label="Attendance today"
          value={`${attendanceRate}%`}
          accent={attendanceRate >= 75 ? 'green' : attendanceRate >= 40 ? 'amber' : 'red'}
        />
        <StatCard
          label="Scheduled today"
          value={todaysSchedules.length}
          hint={formatDuration(scheduledMinutes)}
        />
      </section>

      <section className="grid grid-2">
        <div className="card">
          <div className="card-body">
            <div className="kicker">Employee status</div>
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Status</th>
                  <th>Sessions</th>
                  <th>Hours today</th>
                </tr>
              </thead>
              <tbody>
                {perEmployee.map(({ employee, open, sessions, totalMins, checkInCount }) => (
                  <tr key={employee.id}>
                    <td>
                      <div className="cell-strong">{employee.name}</div>
                      <div className="muted small">{employee.title}</div>
                    </td>
                    <td>
                      {open ? (
                        <span className="badge badge-live">
                          In since {formatTime(open.checkIn)}
                        </span>
                      ) : checkInCount > 0 ? (
                        <span className="badge badge-muted">Checked out</span>
                      ) : (
                        <span className="badge badge-warn">Not yet in</span>
                      )}
                    </td>
                    <td>{sessions}</td>
                    <td>{formatDuration(totalMins)}</td>
                  </tr>
                ))}
                {perEmployee.length === 0 && (
                  <tr>
                    <td colSpan={4} className="muted">No employees yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="kicker">Today's schedule</div>
            {todaysSchedules.length === 0 ? (
              <p className="muted">No sessions scheduled for today.</p>
            ) : (
              <ul className="session-list">
                {todaysSchedules.map((s) => (
                  <li key={s.id} className="session-item">
                    <div className="session-time">
                      <strong>{formatTime(s.start)}</strong>
                      <span className="muted small">
                        {formatDuration(minutesBetween(s.start, s.end))}
                      </span>
                    </div>
                    <div>
                      <div className="session-title">{s.title}</div>
                      <div className="muted small">
                        {empMap[s.employeeId]?.name || 'Unknown'}
                      </div>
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
          <div className="kicker">Recent activity</div>
          {activity.length === 0 ? (
            <p className="muted">No activity recorded.</p>
          ) : (
            <ul className="activity-list">
              {activity.slice(0, 12).map((a) => (
                <li key={a.id} className="activity-item">
                  <span className={`dot dot-${a.type.split('.')[0]}`} />
                  <div className="activity-message">
                    {a.employeeId && (
                      <strong>{empMap[a.employeeId]?.name || 'Unknown'}: </strong>
                    )}
                    {a.message}
                  </div>
                  <div className="muted small">
                    {formatDate(a.at)} · {formatTime(a.at)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value, hint, accent }) {
  return (
    <div className={`card stat-card${accent ? ` stat-card--${accent}` : ''}`}>
      <div className="card-body">
        <div className="kicker">{label}</div>
        <div className="stat-value">{value}</div>
        {hint && <div className="muted small">{hint}</div>}
      </div>
    </div>
  );
}
