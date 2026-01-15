import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { user, login, getRememberedCredentials } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const remembered = getRememberedCredentials();
    if (remembered) {
      setUsername(remembered.username);
      setPassword(remembered.password);
      setRemember(true);
    }
  }, [getRememberedCredentials]);

  useEffect(() => {
    if (user) navigate('/', { replace: true });
  }, [user, navigate]);

  const submit = (e) => {
    e.preventDefault();
    setError('');
    const result = login(username, password, remember);
    if (!result.ok) setError(result.error);
    else navigate('/', { replace: true });
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-mark brand-mark--lg">GQ</div>
          <div>
            <h1>Golden Qi CheckIn Suite</h1>
            <p className="muted">Employee check-in & treatment scheduling</p>
          </div>
        </div>

        <form onSubmit={submit} className="form">
          <label className="field">
            <span>Username</span>
            <input
              type="text"
              value={username}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck="false"
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              autoComplete="current-password"
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span>Remember me on this device</span>
          </label>

          {error && <div className="alert alert-error">{error}</div>}

          <button type="submit" className="btn btn-primary btn-block">
            Sign in
          </button>
        </form>

        <div className="login-footer muted small">
          © {new Date().getFullYear()} Golden Qi Holdings LLC.
        </div>
      </div>
    </div>
  );
}
