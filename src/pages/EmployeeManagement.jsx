import { useState } from 'react';
import { useData } from '../context/DataContext.jsx';
import { formatDate } from '../utils/time.js';

const blank = () => ({
  name: '',
  username: '',
  password: 'password',
  role: 'employee',
  department: '',
  title: ''
});

export default function EmployeeManagement() {
  const { employees, addEmployee, updateEmployee, removeEmployee } = useData();
  // Parent accounts are managed by the camera-monitoring feature, not here.
  const staff = employees.filter((e) => e.role !== 'parent');
  const [form, setForm] = useState(blank());
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const reset = () => {
    setForm(blank());
    setEditingId(null);
    setError('');
  };

  const submit = (e) => {
    e.preventDefault();
    setError('');
    const usernameLower = form.username.trim().toLowerCase();
    if (!usernameLower) return setError('Username is required.');
    if (!/^[a-z0-9._-]+$/.test(usernameLower)) {
      return setError('Username can only contain letters, numbers, dot, underscore, or dash.');
    }
    const dupe = employees.find(
      (x) => (x.username || '').toLowerCase() === usernameLower && x.id !== editingId
    );
    if (dupe) return setError('An account with this username already exists.');

    if (editingId) {
      updateEmployee(editingId, { ...form, username: usernameLower });
    } else {
      addEmployee({ ...form, username: usernameLower });
    }
    reset();
  };

  const startEdit = (emp) => {
    setEditingId(emp.id);
    setForm({
      name: emp.name,
      username: emp.username || '',
      password: emp.password,
      role: emp.role,
      department: emp.department || '',
      title: emp.title || ''
    });
    setError('');
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Employee Management</h1>
          <p className="muted">Add, update, or remove team members and their roles.</p>
        </div>
      </header>

      <div className="grid grid-2 grid-2--reverse">
        <section className="card">
          <div className="card-body">
            <div className="kicker">{editingId ? 'Edit account' : 'New account'}</div>
            <form onSubmit={submit} className="form">
              <label className="field">
                <span>Full name</span>
                <input name="name" value={form.name} onChange={handleChange} required />
              </label>
              <label className="field">
                <span>Username</span>
                <input
                  name="username"
                  type="text"
                  autoCapitalize="none"
                  spellCheck="false"
                  value={form.username}
                  onChange={handleChange}
                  required
                />
              </label>
              <label className="field">
                <span>Password</span>
                <input name="password" value={form.password} onChange={handleChange} required />
              </label>
              <div className="field-row">
                <label className="field">
                  <span>Role</span>
                  <select name="role" value={form.role} onChange={handleChange}>
                    <option value="employee">Employee</option>
                    <option value="employer">Employer</option>
                  </select>
                </label>
                <label className="field">
                  <span>Department</span>
                  <input name="department" value={form.department} onChange={handleChange} />
                </label>
              </div>
              <label className="field">
                <span>Title</span>
                <input name="title" value={form.title} onChange={handleChange} />
              </label>

              {error && <div className="alert alert-error">{error}</div>}

              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Save changes' : 'Add employee'}
                </button>
                {editingId && (
                  <button type="button" className="btn btn-ghost" onClick={reset}>
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </section>

        <section className="card">
          <div className="card-body">
            <div className="kicker">{staff.length} accounts</div>
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Joined</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {staff.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <div className="cell-strong">{e.name}</div>
                      <div className="muted small">@{e.username}</div>
                    </td>
                    <td>
                      <span className={`badge badge-${e.role === 'employer' ? 'admin' : 'muted'}`}>
                        {e.role}
                      </span>
                    </td>
                    <td>
                      {e.department || '—'}
                      {e.title && <div className="muted small">{e.title}</div>}
                    </td>
                    <td>{formatDate(e.createdAt)}</td>
                    <td className="row-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => startEdit(e)}>
                        Edit
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          if (confirm(`Remove ${e.name}? This deletes their schedules and check-ins.`))
                            removeEmployee(e.id);
                        }}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
