import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';

const STATUS_BADGE = {
  active: 'badge-live',
  maintenance: 'badge-warn',
  inactive: 'badge-muted',
  unavailable: 'badge-muted'
};

const STATUS_LABEL = {
  active: 'Live',
  maintenance: 'Maintenance',
  inactive: 'Offline',
  unavailable: 'Unavailable'
};

export default function ParentDashboard() {
  const { user } = useAuth();
  const { childrenForParent, camerasForChild } = useData();

  const children = childrenForParent(user.id);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Hello, {user.name.split(' ')[0]}</h1>
          <p className="muted">
            You can view live cameras for your own {children.length === 1 ? 'child' : 'children'} only.
            All access is logged.
          </p>
        </div>
      </header>

      {children.length === 0 ? (
        <div className="card">
          <div className="card-body empty">
            <h3>No children linked to your account</h3>
            <p className="muted">
              Please contact the front desk to link your child before you can view any cameras.
            </p>
          </div>
        </div>
      ) : (
        children.map((child) => {
          const cameras = camerasForChild(child.id);
          return (
            <section className="card" key={child.id}>
              <div className="card-body">
                <div className="kicker">{child.room}</div>
                <h2 className="card-title">{child.name}</h2>

                {cameras.length === 0 ? (
                  <p className="muted">No cameras are currently mapped to this child.</p>
                ) : (
                  <div className="camera-grid">
                    {cameras.map((cam) => {
                      const online = cam.status === 'active';
                      return (
                        <Link
                          key={cam.id}
                          to={`/parent/live/${cam.id}`}
                          className="camera-tile"
                        >
                          <div className="camera-thumb">
                            <span className="ti-cam-icon" aria-hidden="true">▢</span>
                            <span className={`badge ${STATUS_BADGE[cam.status] || 'badge-muted'} camera-thumb-badge`}>
                              {STATUS_LABEL[cam.status] || cam.status}
                            </span>
                          </div>
                          <div className="camera-tile-body">
                            <div className="cell-strong">{cam.name}</div>
                            <div className="muted small">{cam.location}</div>
                            <div className="muted small">
                              {online ? 'Tap to view live video' : 'Live video unavailable'}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          );
        })
      )}

      <div className="card">
        <div className="card-body">
          <div className="kicker">Privacy</div>
          <p className="muted small">
            For your child's safety, video is private and access-controlled. You can only see
            cameras assigned to your own child, streams are temporary, and every view is recorded
            in the access log.
          </p>
        </div>
      </div>
    </div>
  );
}
