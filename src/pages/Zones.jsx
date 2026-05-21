import { useEffect, useState } from 'react';
import { createZone, getZones, updateZone } from '../api/agent';
import { asList } from '../api/lists';

const EMPTY_ZONE = { name: '', cities: '', districts: '', is_active: true };

function formatApiError(err, fallback) {
  const data = err?.response?.data;
  if (!data) return fallback;
  if (typeof data === 'string') return data.slice(0, 180);
  return Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | ');
}

export default function Zones() {
  const [zones, setZones] = useState([]);
  const [form, setForm] = useState(EMPTY_ZONE);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => { loadZones(); }, []);

  async function loadZones() {
    try {
      setLoading(true);
      const response = await getZones();
      setZones(asList(response.data));
    } catch (err) {
      console.error(err);
      setError(formatApiError(err, 'Error cargando zonas'));
    } finally {
      setLoading(false);
    }
  }

  function startCreate() {
    setEditingId(null);
    setForm(EMPTY_ZONE);
    setShowForm(true);
    setError(null);
  }

  function startEdit(zone) {
    setEditingId(zone.id);
    setForm({
      name: zone.name || '',
      cities: zone.cities || '',
      districts: zone.districts || '',
      is_active: Boolean(zone.is_active),
    });
    setShowForm(true);
    setError(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    const payload = {
      name: form.name.trim(),
      cities: form.cities.trim(),
      districts: form.districts.trim(),
      is_active: form.is_active,
    };
    try {
      setSaving(true);
      if (editingId) {
        const response = await updateZone(editingId, payload);
        setZones(prev => asList(prev).map(z => (z.id === editingId ? response.data : z)));
      } else {
        const newZone = await createZone(payload);
        setZones(prev => [newZone, ...asList(prev)]);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_ZONE);
    } catch (err) {
      console.error(err);
      setError(formatApiError(err, 'Error guardando zona'));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(zone) {
    try {
      const response = await updateZone(zone.id, { is_active: !zone.is_active });
      setZones(prev => asList(prev).map(z => (z.id === zone.id ? response.data : z)));
    } catch (err) {
      console.error(err);
      setError(formatApiError(err, 'Error actualizando zona'));
    }
  }

  if (loading) return (
    <>
      <div className="topbar"><span className="topbar-title">Zonas</span></div>
      <div className="page-body"><div className="loading-center"><div className="spinner" /></div></div>
    </>
  );

  return (
    <>
      <div className="topbar">
        <span className="topbar-title">Zonas de cobertura</span>
        <button className="btn btn-success" onClick={startCreate}>+ Nueva zona</button>
      </div>
      <div className="page-body">
        {error && <div className="alert alert-error" style={{ marginBottom: 20 }}>{error}</div>}

        {showForm && (
          <div className="card form-card" style={{ marginBottom: 24 }}>
            <div className="card-body">
              <div className="form-heading">
                <div>
                  <h3>{editingId ? 'Editar zona' : 'Crear zona'}</h3>
                  <p>Define las ciudades y referencias donde el servicio tiene cobertura.</p>
                </div>
                <span className="form-pill">{form.is_active ? 'Activa' : 'Inactiva'}</span>
              </div>
              <form className="form-shell" onSubmit={handleSubmit}>
                <div className="form-grid">
                  <label className="form-field">Nombre
                    <input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                  </label>
                  <label className="form-field">Ciudad(es)
                    <input className="input" required value={form.cities} onChange={e => setForm({ ...form, cities: e.target.value })} />
                  </label>
                </div>
                <label className="form-field" style={{ marginTop: 16 }}>Distritos / referencia
                  <input className="input" value={form.districts} onChange={e => setForm({ ...form, districts: e.target.value })} />
                </label>
                <label className="toggle-field" style={{ marginTop: 16 }}>
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  Activa
                </label>
                <div className="form-actions">
                  <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancelar</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Zona</th><th>Ciudades</th><th>Distritos</th><th>Sectores</th><th>Estado</th><th>Acciones</th></tr>
              </thead>
              <tbody>
                {asList(zones).map(zone => (
                  <tr key={zone.id}>
                    <td><strong>{zone.name}</strong></td>
                    <td>{zone.cities}</td>
                    <td>{zone.districts || '-'}</td>
                    <td>{asList(zone.sectors).length}</td>
                    <td><span className={`badge ${zone.is_active ? 'badge-green' : 'badge-red'}`}>{zone.is_active ? 'Activa' : 'Inactiva'}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-outline btn-sm" onClick={() => startEdit(zone)}>Editar</button>
                        <button className="btn btn-outline btn-sm" onClick={() => toggleActive(zone)}>{zone.is_active ? 'Inactivar' : 'Activar'}</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {asList(zones).length === 0 && <tr><td colSpan={6} className="empty-state">Sin zonas</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
