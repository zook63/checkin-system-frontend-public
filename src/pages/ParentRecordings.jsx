import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import { formatDateTime, formatDuration } from '../utils/time.js';

export default function ParentRecordings() {
  const { user } = useAuth();
  const { childrenForParent, recordingsForParent, getChildById, getCameraById, logVideoAccess } =
    useData();

  const children = childrenForParent(user.id);
  const [childFilter, setChildFilter] = useState('all');
  // Map of recordingId -> the temporary signed link we "generated".
  const [links, setLinks] = useState({});

  const recordings = recordingsForParent(
    user.id,
    childFilter === 'all' ? null : childFilter
  );

  const requestClip = (rec) => {
    logVideoAccess({
      parentId: user.id,
      cameraId: rec.cameraId,
      childId: rec.childId,
      action: 'recording.request',
      result: 'granted'
    });
    // A real backend returns a signed, expiring S3 URL. We fake one.
    const token = Math.random().toString(36).slice(2, 10);
    setLinks((prev) => ({
      ...prev,
      [rec.id]: {
        url: `https://recordings.example.s3/${rec.id}?sig=${token}`,
        expiresAt: new Date(Date.now() + 5 * 60000)
      }
    }));
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Recorded clips</h1>
          <p className="muted">
            Playback of past clips for your own children. Links are temporary and expire.
          </p>
        </div>
        <div className="header-actions">
          <label className="field field--inline">
            <span>Child</span>
            <select value={childFilter} onChange={(e) => setChildFilter(e.target.value)}>
              <option value="all">All my children</option>
              {children.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <section className="card">
        <div className="card-body">
          {recordings.length === 0 ? (
            <div className="empty">
              <h3>No recordings available</h3>
              <p className="muted">There are no recorded clips for the selected child yet.</p>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Child</th>
                  <th>Camera</th>
                  <th>Recorded</th>
                  <th>Length</th>
                  <th>Size</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {recordings.map((rec) => {
                  const child = getChildById(rec.childId);
                  const camera = getCameraById(rec.cameraId);
                  const link = links[rec.id];
                  return (
                    <tr key={rec.id}>
                      <td className="cell-strong">{child?.name ?? '—'}</td>
                      <td>{camera?.name ?? '—'}</td>
                      <td>{formatDateTime(rec.start)}</td>
                      <td>{formatDuration(rec.durationMin)}</td>
                      <td>{rec.sizeMb} MB</td>
                      <td className="row-actions">
                        {link ? (
                          <span className="badge badge-live" title={link.url}>
                            Link ready · expires{' '}
                            {link.expiresAt.toLocaleTimeString(undefined, {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        ) : (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => requestClip(rec)}
                          >
                            Request clip
                          </button>
                        )}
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
