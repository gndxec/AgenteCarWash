import { useEffect, useState } from 'react';
import { getSystemConfig, updateSystemConfig } from '../api/agent';

function formatApiError(err, fallback = 'Error procesando la solicitud') {
  const data = err?.response?.data;
  if (!data) return fallback;
  if (data.detail) return String(data.detail);
  return Object.entries(data)
    .map(([field, messages]) => {
      const text = Array.isArray(messages) ? messages.join(', ') : String(messages);
      return `${field}: ${text}`;
    })
    .join(' | ');
}

export default function SystemConfig() {
  const [config, setConfig] = useState(null);
  const [minutes, setMinutes] = useState(5);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getSystemConfig()
      .then(response => {
        setConfig(response.data);
        setMinutes(response.data.conversation_reminder_minutes || 5);
      })
      .catch(err => setError(formatApiError(err, 'Error cargando parámetros')))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    try {
      setSaving(true);
      const response = await updateSystemConfig({
        conversation_reminder_minutes: Number(minutes),
      });
      setConfig(response.data);
      setNotice('Parámetros actualizados correctamente.');
    } catch (err) {
      setError(formatApiError(err, 'Error guardando parámetros'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <>
        <div className="topbar"><span className="topbar-title">Parámetros</span></div>
        <div className="page-body"><div className="loading-center"><div className="spinner" /></div></div>
      </>
    );
  }

  return (
    <>
      <div className="topbar"><span className="topbar-title">Parámetros del sistema</span></div>
      <div className="page-body">
        {notice && <div className="alert alert-success" style={{ marginBottom: 20 }}>{notice}</div>}
        {error && <div className="alert alert-error" style={{ marginBottom: 20 }}>{error}</div>}

        <div className="card form-card">
          <div className="card-body">
            <div className="form-heading">
              <div>
                <h3>Recordatorios automáticos</h3>
                <p>Define cada cuántos minutos se recuerda al cliente una gestión pendiente.</p>
              </div>
              <span className="form-pill">{minutes} min</span>
            </div>
            <form className="form-shell" onSubmit={handleSubmit}>
              <div className="form-grid">
                <label className="form-field">Minutos para recordatorio
                  <input
                    className="input"
                    type="number"
                    min="1"
                    max="1440"
                    required
                    value={minutes}
                    onChange={event => setMinutes(event.target.value)}
                  />
                </label>
                <div className="form-section">
                  <div style={{ fontSize: '.75rem', color: 'var(--gray-500)', marginBottom: 6 }}>Última actualización</div>
                  <div style={{ fontWeight: 700 }}>
                    {config?.updated_at ? new Date(config.updated_at).toLocaleString('es-EC') : '-'}
                  </div>
                </div>
              </div>
              <div className="form-actions">
                <button className="btn btn-primary" disabled={saving}>{saving ? 'Guardando...' : 'Guardar parámetros'}</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
