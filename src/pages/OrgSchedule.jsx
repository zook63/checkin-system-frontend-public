import { useMemo, useState } from 'react';
import { useData } from '../context/DataContext.jsx';
import {
  formatDate,
  formatDuration,
  formatTime,
  minutesBetween,
  todayISO
} from '../utils/time.js';

export default function OrgSchedule() {
  const { employees, schedules } = useData();
  const [date, setDate] = useState(todayISO());
  const [employeeId, setEmployeeId] = useState('all');

  const empMap = useMemo(
    () => Object.fromEntries(employees.map((e) => [e.id, e])),
    [employees]
  );

  const items = useMemo(() => {
    return schedules
      .filter((s) => s.start.slice(0, 10) === date)
      .filter((s) => employeeId === 'all' || s.employeeId === employeeId)
      .sort((a, b) => new Date(a.start) - new Date(b.start));
  }, [schedules, date, employeeId]);

  const totalMins = items.reduce((acc, s) => acc + minutesBetween(s.start, s.end), 0);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Organization Schedule</h1>
          <p className="muted">{formatDate(date)} · {items.length} session{items.length === 1 ? '' : 's'} · {formatDuration(totalMins)}</p>
        </div>
        <div className="filter-row">
          <label className="field field--inline">
            <span>Date</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="field field--inline">
            <span>Employee</span>
            <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
              <option value="all">All employees</option>
              {employees.filter((e) => e.role === 'employee').map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <section className="card">
        <div className="card-body">
          {items.length === 0 ? (
            <p className="muted">No sessions match the current filters.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Employee</th>
                  <th>Title</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                {items.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{formatTime(s.start)}</strong>
                      <span className="muted small"> – {formatTime(s.end)}</span>
                    </td>
                    <td>{empMap[s.employeeId]?.name || 'Unknown'}</td>
                    <td>{s.title}</td>
                    <td>{formatDuration(minutesBetween(s.start, s.end))}</td>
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
