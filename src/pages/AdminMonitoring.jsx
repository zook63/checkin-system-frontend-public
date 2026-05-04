import { useState } from 'react';
import { useData } from '../context/DataContext.jsx';

const STATUS_OPTIONS = ['active', 'maintenance', 'inactive'];

export default function AdminMonitoring() {
  const [tab, setTab] = useState('parents');

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Parent Monitoring</h1>
          <p className="muted">
            Manage parent accounts, children, cameras, and who is allowed to see what.
          </p>
        </div>
      </header>

      <div className="tabs">
        <button className={`tab${tab === 'parents' ? ' tab--active' : ''}`} onClick={() => setTab('parents')}>
          Parents
        </button>
        <button className={`tab${tab === 'children' ? ' tab--active' : ''}`} onClick={() => setTab('children')}>
          Children
        </button>
        <button className={`tab${tab === 'cameras' ? ' tab--active' : ''}`} onClick={() => setTab('cameras')}>
          Cameras
        </button>
      </div>

      {tab === 'parents' && <ParentsTab />}
      {tab === 'children' && <ChildrenTab />}
      {tab === 'cameras' && <CamerasTab />}
    </div>
  );
}

/* ---------------- Parents ---------------- */
function ParentsTab() {
  const {
    employees,
    children,
    parentChild,
    addParent,
    removeParent,
    linkParentChild,
    unlinkParentChild,
    getChildById
  } = useData();

  const parents = employees.filter((e) => e.role === 'parent');
  const [form, setForm] = useState({ name: '', username: '' });
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    setError('');
    const username = form.username.trim().toLowerCase();
    if (!form.name.trim()) return setError('Name is required.');
    if (!/^[a-z0-9._-]+$/.test(username)) {
      return setError('Username can only contain letters, numbers, dot, underscore, or dash.');
    }
    if (employees.some((x) => (x.username || '').toLowerCase() === username)) {
      return setError('An account with this username already exists.');
    }
    addParent({ name: form.name.trim(), username });
    setForm({ name: '', username: '' });
  };

  const childrenOf = (parentId) =>
    parentChild.filter((l) => l.parentId === parentId).map((l) => getChildById(l.childId)).filter(Boolean);

  return (
    <div className="grid grid-2 grid-2--reverse">
      <section className="card">
        <div className="card-body">
          <div className="kicker">New parent account</div>
          <form onSubmit={submit} className="form">
            <label className="field">
              <span>Full name</span>
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </label>
            <label className="field">
              <span>Username</span>
              <input
                value={form.username}
                autoCapitalize="none"
                spellCheck="false"
                onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                required
              />
            </label>
            <p className="muted small">Default password is <code>password</code>.</p>
            {error && <div className="alert alert-error">{error}</div>}
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">Add parent</button>
            </div>
          </form>
        </div>
      </section>

      <section className="card">
        <div className="card-body">
          <div className="kicker">{parents.length} parent accounts</div>
          {parents.length === 0 ? (
            <p className="muted">No parent accounts yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Parent</th>
                  <th>Linked children</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {parents.map((p) => {
                  const linked = childrenOf(p.id);
                  const linkedIds = linked.map((c) => c.id);
                  const available = children.filter((c) => !linkedIds.includes(c.id));
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="cell-strong">{p.name}</div>
                        <div className="muted small">@{p.username}</div>
                      </td>
                      <td>
                        <div className="chip-row">
                          {linked.length === 0 && <span className="muted small">None</span>}
                          {linked.map((c) => (
                            <span className="chip" key={c.id}>
                              {c.name}
                              <button
                                className="chip-remove"
                                aria-label={`Unlink ${c.name}`}
                                onClick={() => unlinkParentChild(p.id, c.id)}
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                        {available.length > 0 && (
                          <select
                            className="link-select"
                            value=""
                            onChange={(e) => e.target.value && linkParentChild(p.id, e.target.value, 'Guardian')}
                          >
                            <option value="">+ Link a child…</option>
                            {available.map((c) => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="row-actions">
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            if (confirm(`Remove parent ${p.name}? This also removes their child links.`))
                              removeParent(p.id);
                          }}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}

/* ---------------- Children ---------------- */
function ChildrenTab() {
  const { children, addChild, updateChild, removeChild } = useData();
  const [form, setForm] = useState({ name: '', room: '', status: 'active' });
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Name is required.');
    addChild({ name: form.name.trim(), room: form.room.trim(), status: form.status });
    setForm({ name: '', room: '', status: 'active' });
  };

  return (
    <div className="grid grid-2 grid-2--reverse">
      <section className="card">
        <div className="card-body">
          <div className="kicker">New child record</div>
          <form onSubmit={submit} className="form">
            <label className="field">
              <span>Name</span>
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </label>
            <label className="field">
              <span>Room / group</span>
              <input
                value={form.room}
                onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))}
              />
            </label>
            <label className="field">
              <span>Status</span>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              >
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            {error && <div className="alert alert-error">{error}</div>}
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">Add child</button>
            </div>
          </form>
        </div>
      </section>

      <section className="card">
        <div className="card-body">
          <div className="kicker">{children.length} children</div>
          {children.length === 0 ? (
            <p className="muted">No child records yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Room / group</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {children.map((c) => (
                  <tr key={c.id}>
                    <td className="cell-strong">{c.name}</td>
                    <td>{c.room || '—'}</td>
                    <td>
                      <select
                        className="link-select"
                        value={c.status}
                        onChange={(e) => updateChild(c.id, { status: e.target.value })}
                      >
                        {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="row-actions">
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          if (confirm(`Remove ${c.name}? This also removes their parent and camera links.`))
                            removeChild(c.id);
                        }}
                      >
                        Remove
                      </button>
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

/* ---------------- Cameras ---------------- */
function CamerasTab() {
  const {
    cameras,
    children,
    cameraChild,
    addCamera,
    updateCamera,
    removeCamera,
    linkCameraChild,
    unlinkCameraChild,
    getChildById
  } = useData();

  const [form, setForm] = useState({ name: '', location: '', status: 'active', streamSource: '' });
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Camera name is required.');
    addCamera({
      name: form.name.trim(),
      location: form.location.trim(),
      status: form.status,
      streamSource: form.streamSource.trim()
    });
    setForm({ name: '', location: '', status: 'active', streamSource: '' });
  };

  const childrenOn = (cameraId) =>
    cameraChild.filter((l) => l.cameraId === cameraId).map((l) => getChildById(l.childId)).filter(Boolean);

  return (
    <div className="grid grid-2 grid-2--reverse">
      <section className="card">
        <div className="card-body">
          <div className="kicker">Register camera</div>
          <form onSubmit={submit} className="form">
            <label className="field">
              <span>Camera name</span>
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </label>
            <label className="field">
              <span>Location</span>
              <input
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              />
            </label>
            <div className="field-row">
              <label className="field">
                <span>Status</span>
                <select
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                >
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Stream source</span>
                <input
                  value={form.streamSource}
                  placeholder="local-nvr-05"
                  onChange={(e) => setForm((f) => ({ ...f, streamSource: e.target.value }))}
                />
              </label>
            </div>
            {error && <div className="alert alert-error">{error}</div>}
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">Add camera</button>
            </div>
          </form>
        </div>
      </section>

      <section className="card">
        <div className="card-body">
          <div className="kicker">{cameras.length} cameras</div>
          {cameras.length === 0 ? (
            <p className="muted">No cameras registered yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Camera</th>
                  <th>Status</th>
                  <th>Covers children</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {cameras.map((cam) => {
                  const covered = childrenOn(cam.id);
                  const coveredIds = covered.map((c) => c.id);
                  const available = children.filter((c) => !coveredIds.includes(c.id));
                  return (
                    <tr key={cam.id}>
                      <td>
                        <div className="cell-strong">{cam.name}</div>
                        <div className="muted small">{cam.location || '—'}</div>
                      </td>
                      <td>
                        <select
                          className="link-select"
                          value={cam.status}
                          onChange={(e) => updateCamera(cam.id, { status: e.target.value })}
                        >
                          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>
                        <div className="chip-row">
                          {covered.length === 0 && <span className="muted small">None</span>}
                          {covered.map((c) => (
                            <span className="chip" key={c.id}>
                              {c.name}
                              <button
                                className="chip-remove"
                                aria-label={`Unmap ${c.name}`}
                                onClick={() => unlinkCameraChild(cam.id, c.id)}
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                        {available.length > 0 && (
                          <select
                            className="link-select"
                            value=""
                            onChange={(e) => e.target.value && linkCameraChild(cam.id, e.target.value)}
                          >
                            <option value="">+ Map a child…</option>
                            {available.map((c) => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="row-actions">
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            if (confirm(`Remove camera ${cam.name}? This also removes its child mappings.`))
                              removeCamera(cam.id);
                          }}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
