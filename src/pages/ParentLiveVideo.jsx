import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import { formatTime } from '../utils/time.js';

export default function ParentLiveVideo() {
  const { cameraId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    getCameraById,
    childrenForParent,
    camerasForChild,
    isParentAuthorizedForCamera,
    logVideoAccess
  } = useData();

  const camera = getCameraById(cameraId);
  const authorized = isParentAuthorizedForCamera(user.id, cameraId);

  // Which of the parent's children is this camera for?
  const child = useMemo(() => {
    return (
      childrenForParent(user.id).find((c) =>
        camerasForChild(c.id).some((cam) => cam.id === cameraId)
      ) || null
    );
  }, [user.id, cameraId, childrenForParent, camerasForChild]);

  // Resolve the initial UI state.
  const initialState = !camera
    ? 'notfound'
    : !authorized
    ? 'denied'
    : camera.status !== 'active'
    ? 'unavailable'
    : 'connecting';

  const [state, setState] = useState(initialState);
  const [now, setNow] = useState(new Date());
  const logged = useRef(false);

  // Write a single access-log entry for this view attempt.
  useEffect(() => {
    if (logged.current) return;
    logged.current = true;
    const result =
      initialState === 'denied'
        ? 'denied'
        : initialState === 'unavailable'
        ? 'unavailable'
        : initialState === 'notfound'
        ? 'not_found'
        : 'granted';
    logVideoAccess({
      parentId: user.id,
      cameraId,
      childId: child?.id,
      action: 'live.view',
      result
    });
  }, [initialState, user.id, cameraId, child, logVideoAccess]);

  // Simulate the secure stream connecting, then going live.
  useEffect(() => {
    if (state !== 'connecting') return undefined;
    const t = setTimeout(() => setState('live'), 1600);
    return () => clearTimeout(t);
  }, [state]);

  // Ticking clock for the live overlay.
  useEffect(() => {
    if (state !== 'live') return undefined;
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [state]);

  if (state === 'notfound') {
    return (
      <div className="page">
        <BackLink />
        <div className="card">
          <div className="card-body empty">
            <h3>Camera not found</h3>
            <p className="muted">This camera no longer exists or has been removed.</p>
          </div>
        </div>
      </div>
    );
  }

  if (state === 'denied') {
    return (
      <div className="page">
        <BackLink />
        <div className="card">
          <div className="card-body empty">
            <div className="lock-mark" aria-hidden="true">🔒</div>
            <h3>Access denied</h3>
            <p className="muted">
              You are not authorized to view this camera. Parents may only view cameras assigned to
              their own child. This attempt has been logged.
            </p>
            <button className="btn btn-primary mt" onClick={() => navigate('/parent')}>
              Back to my cameras
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <BackLink />
      <header className="page-header">
        <div>
          <h1>{camera.name}</h1>
          <p className="muted">
            {child ? `${child.name} · ` : ''}{camera.location}
          </p>
        </div>
      </header>

      <section className="card">
        <div className="card-body">
          <div className={`video-stage video-stage--${state}`}>
            {state === 'connecting' && (
              <div className="video-overlay">
                <div className="spinner" aria-hidden="true" />
                <div className="video-overlay-text">Connecting securely…</div>
                <div className="muted small">Authorizing your access to this stream</div>
              </div>
            )}

            {state === 'unavailable' && (
              <div className="video-overlay">
                <div className="video-overlay-icon" aria-hidden="true">⚠</div>
                <div className="video-overlay-text">Camera unavailable</div>
                <div className="muted small">
                  This camera is currently {camera.status}. Please try again later.
                </div>
              </div>
            )}

            {state === 'live' && (
              <>
                <div className="video-scanlines" aria-hidden="true" />
                <div className="video-badge-live">
                  <span className="live-dot" /> LIVE
                </div>
                <div className="video-timestamp">{formatTime(now.toISOString())}</div>
                <div className="video-source muted small">
                  source: {camera.streamSource} · WebRTC
                </div>
              </>
            )}
          </div>

          <div className="video-meta">
            <span className="badge badge-muted">Stream is private &amp; temporary</span>
            <span className="muted small">Access logged · signed token expires in 5 min</span>
          </div>
        </div>
      </section>
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/parent" className="btn btn-ghost btn-sm back-link">
      ← Back to my cameras
    </Link>
  );
}
