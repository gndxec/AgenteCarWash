import { useEffect, useState } from 'react';
import { createSector, getSectors, getZones, updateSector } from '../api/agent';
import { asList } from '../api/lists';

const EMPTY_SECTOR = { zone: '', name: '', is_active: true };

function formatApiError(err, fallback) {
  const data = err?.response?.data;
  if (!data) return fallback;
  if (typeof data === 'string') return data.slice(0, 180);
  return Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | ');
}

export default function Sectors() {
  const [sectors, setSectors] = useState([]);
  const [zones, setZones] = useState([]);
  const [form, setForm] = useState(EMPTY_SECTOR);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [sectorResponse, zoneResponse] = await Promise.all([getSectors(), getZones()]);
      setSectors(asList(sectorResponse.data));
      setZones(asList(zoneResponse.data));
    } catch (err) {
      console.error(err);
      setError(formatApiError(err, 'Error cargando sectores'));
    } finally {
      setLoading(false);
    }
  }

  function startCreate() {
    setEditingId(null);
    setForm({ ...EMPTY_SECTOR, zone: asList(zones)[0]?.id || '' });
    setShowForm(true);
    setError(null);
  }

  function startEdit(sector) {
    setEditingId(sector.id);
    setForm({
      zone: sector.zone || '',
      name: sector.name || '',
      is_active: Boolean(sector.is_active),
    });
    setShowForm(true);
    setError(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    const payload = {
      zone: Number(form.zone),
      name: form.name.trim(),
      is_active: form.is_active,
    };
    try {
      setSaving(true);
      if (editingId) {
        const response = await updateSector(editingId, payload);
        setSectors(prev => asList(prev).map(s => (s.id === editingId ? response.data : s)));
      } else {
        const response = await createSector(payload);
        setSectors(prev => [response.data, ...asList(prev)]);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_SECTOR);
    } catch (err) {
      console.error(err);
      setError(formatApiError(err, 'Error guardando sector'));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(sector) {
    try {
      const response = await updateSector(sector.id, { is_active: !sector.is_active });
      setSectors(prev => asList(prev).map(s => (s.id === sector.id ? response.data : s)));
    } catch (err) {
      console.error(err);
      setError(formatApiError(err, 'Error actualizando sector'));
    }
  }

  if (loading) return (
    <>
      <div className="topbar"><span className="topbar-title">Sectores</span></div>
      <div className="page-body"><div className="loading-center"><div className="spinner" /></div></div>
    </>
  );

  return (
    <>
      <div className="topbar">
        <span className="topbar-title">Sectores</span>
        <button className="btn btn-success" onClick={startCreate} disabled={asList(zones).length === 0}>+ Nuevo sector</button>
      </div>
      <div className="page-body">
        {error && <div className="alert alert-error" style={{ marginBottom: 20 }}>{error}</div>}

        {showForm && (
          <div className="card form-card" style={{ marginBottom: 24 }}>
            <div className="card-body">
              <div className="form-heading">
                <div>
                  <h3>{editingId ? 'Editar sector' : 'Crear sector'}</h3>
                  <p>Asocia sectores o barrios a una zona de cobertura.</p>
                </div>
                <span className="form-pill">{form.is_active ? 'Activo' : 'Inactivo'}</span>
              </div>
              <form className="form-shell" onSubmit={handleSubmit}>
                <div className="form-grid">
                  <label className="form-field">Zona
                    <select className="input" required value={form.zone} onChange={e => setForm({ ...form, zone: e.target.value })}>
                      <option value="">Selecciona una zona</option>
                      {asList(zones).map(zone => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
                    </select>
                  </label>
                  <label className="form-field">Nombre del sector
                    <input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                  </label>
                </div>
                <label className="toggle-field" style={{ marginTop: 16 }}>
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  Activo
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
                <tr><th>Sector</th><th>Zona asociada</th><th>Estado</th><th>Acciones</th></tr>
              </thead>
              <tbody>
                {asList(sectors).map(sector => (
                  <tr key={sector.id}>
                    <td><strong>{sector.name}</strong></td>
                    <td>{sector.zone_name}</td>
                    <td><span className={`badge ${sector.is_active ? 'badge-green' : 'badge-red'}`}>{sector.is_active ? 'Activo' : 'Inactivo'}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-outline btn-sm" onClick={() => startEdit(sector)}>Editar</button>
                        <button className="btn btn-outline btn-sm" onClick={() => toggleActive(sector)}>{sector.is_active ? 'Inactivar' : 'Activar'}</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {asList(sectors).length === 0 && <tr><td colSpan={4} className="empty-state">Sin sectores</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
