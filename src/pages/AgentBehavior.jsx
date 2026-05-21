import { useEffect, useState } from 'react';
import { getActiveBehavior, updateActiveBehavior } from '../api/agent';

function formatApiError(err, fallback) {
  const data = err?.response?.data;
  if (!data) return fallback;
  if (typeof data === 'string') return data.slice(0, 180);
  return Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | ');
}

export default function AgentBehavior() {
  const [behavior, setBehavior] = useState(null);
  const [instructions, setInstructions] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getActiveBehavior()
      .then(response => {
        setBehavior(response.data);
        setInstructions(response.data.instructions || '');
      })
      .catch(err => setError(formatApiError(err, 'Error cargando comportamiento')))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    try {
      setSaving(true);
      const response = await updateActiveBehavior({ instructions, is_active: true });
      setBehavior(response.data);
      setNotice('Comportamiento actualizado');
    } catch (err) {
      console.error(err);
      setError(formatApiError(err, 'Error guardando comportamiento'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return (
    <>
      <div className="topbar"><span className="topbar-title">Agente</span></div>
      <div className="page-body"><div className="loading-center"><div className="spinner" /></div></div>
    </>
  );

  return (
    <>
      <div className="topbar"><span className="topbar-title">Comportamiento del agente</span></div>
      <div className="page-body">
        {notice && <div className="alert alert-success" style={{ marginBottom: 20 }}>{notice}</div>}
        {error && <div className="alert alert-error" style={{ marginBottom: 20 }}>{error}</div>}
        <div className="card form-card">
          <div className="card-body">
            <div className="form-heading">
              <div>
                <h3>Instrucciones del agente</h3>
                <p>Ajusta el tono, reglas y comportamiento del asistente comercial.</p>
              </div>
              <span className="form-pill">Activo</span>
            </div>
            <form className="form-shell" onSubmit={handleSubmit}>
              <label className="form-field">Instrucciones
                <textarea
                  className="input"
                  rows={16}
                  required
                  value={instructions}
                  onChange={e => setInstructions(e.target.value)}
                  style={{ fontFamily: 'monospace' }}
                />
              </label>
              <div className="form-actions" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--gray-500)', fontSize: '.8rem' }}>
                  Última actualización: {behavior?.updated_at ? new Date(behavior.updated_at).toLocaleString('es-EC') : '-'}
                </span>
                <button className="btn btn-primary" disabled={saving}>{saving ? 'Guardando...' : 'Guardar comportamiento'}</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
