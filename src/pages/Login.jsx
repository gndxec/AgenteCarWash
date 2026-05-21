import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { login } from '../api/agent';
import { isAuthenticated, setAuthTokens } from '../api/client';

function formatLoginError(err) {
  const detail = err?.response?.data?.detail;
  if (detail) return String(detail);
  return 'No se pudo iniciar sesión. Revisa usuario y contraseña.';
}

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  if (isAuthenticated()) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);

    try {
      setSaving(true);
      const response = await login({ username: username.trim(), password });
      setAuthTokens(response.data);
      onLogin?.();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      console.error(err);
      setError(formatLoginError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-panel">
        <div className="login-brand">
          <div className="login-mark">JC</div>
          <div>
            <h1>Agente JC</h1>
            <p>Acceso administrativo</p>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="login-form">
          <label className="form-field">Usuario
            <input
              className="input"
              autoComplete="username"
              required
              value={username}
              onChange={event => setUsername(event.target.value)}
              placeholder="admin"
            />
          </label>
          <label className="form-field">Contraseña
            <input
              className="input"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={event => setPassword(event.target.value)}
              placeholder="Tu contraseña"
            />
          </label>
          <button className="btn btn-primary login-button" disabled={saving}>
            {saving ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
      </div>
    </div>
  );
}
