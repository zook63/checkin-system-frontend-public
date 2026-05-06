import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const linkClass = ({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`;

export default function Layout() {
  const { user, logout, isEmployer, isParent } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">GQ</div>
          <div>
            <div className="brand-title">Golden Qi Holdings LLC.</div>
            <div className="brand-sub">Check-in & Scheduling</div>
          </div>
        </div>

        <nav className="nav">
          {isEmployer && (
            <>
              <div className="nav-section">Employer</div>
              <NavLink to="/dashboard" className={linkClass}>Dashboard</NavLink>
              <NavLink to="/org-schedule" className={linkClass}>Org Schedule</NavLink>
              <NavLink to="/employees" className={linkClass}>Employees</NavLink>
              <NavLink to="/monitoring" className={linkClass}>Parent Monitoring</NavLink>
              <NavLink to="/reports" className={linkClass}>Reports</NavLink>
            </>
          )}
          {isParent && (
            <>
              <div className="nav-section">Parent</div>
              <NavLink to="/parent" className={linkClass} end>Live Cameras</NavLink>
              <NavLink to="/parent/recordings" className={linkClass}>Recorded Clips</NavLink>
            </>
          )}
          {!isEmployer && !isParent && (
            <>
              <div className="nav-section">Employee</div>
              <NavLink to="/checkin" className={linkClass}>Check-in</NavLink>
              <NavLink to="/schedule" className={linkClass}>My Schedule</NavLink>
              <NavLink to="/attendance" className={linkClass}>My Attendance</NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="avatar">{user?.name?.[0] ?? '?'}</div>
            <div>
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role}</div>
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <div className="topbar">
          <div className="topbar-company">
            <span className="company-dot" />
            <span className="company-name">Golden Qi Holdings LLC.</span>
          </div>
          <div className="topbar-meta muted small">
            Signed in as <strong>{user?.name}</strong> · <span className="topbar-role">{user?.role}</span>
          </div>
        </div>
        <Outlet />
        <footer className="app-footer">
          © {new Date().getFullYear()} Golden Qi Holdings LLC. All rights reserved.
        </footer>
      </main>
    </div>
  );
}
