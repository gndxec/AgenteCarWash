import { useEffect, useMemo, useState } from 'react';
import {
  createProduct,
  getProducts,
  patchProduct,
  updateProduct,
} from '../api/agent';
import { asList } from '../api/lists';

const EMPTY_FORM = {
  name: '',
  service_id: '',
  description: '',
  unit: 'vehículo',
  price: '',
  price_s: '',
  price_m: '',
  price_l: '',
  price_xl: '',
  is_additional: false,
  is_active: true,
};

function formatApiError(err, fallback = 'Error procesando la solicitud') {
  const data = err?.response?.data;
  if (!data) return fallback;
  if (typeof data === 'string') return data.slice(0, 180);
  return Object.entries(data)
    .map(([field, messages]) => {
      const text = Array.isArray(messages) ? messages.join(', ') : String(messages);
      return `${field}: ${text}`;
    })
    .join(' | ');
}

export default function Catalog() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    try {
      setLoading(true);
      const response = await getProducts();
      setProducts(asList(response.data));
    } catch (err) {
      console.error(err);
      setError(formatApiError(err, 'Error cargando servicios'));
    } finally {
      setLoading(false);
    }
  }

  function startCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError(null);
  }

  function startEdit(product) {
    setEditingId(product.id);
    setForm({
      name: product.name || '',
      service_id: product.service_id || '',
      description: product.description || '',
      unit: product.unit || 'vehículo',
      price: product.price || '',
      price_s: product.price_s || '',
      price_m: product.price_m || '',
      price_l: product.price_l || '',
      price_xl: product.price_xl || '',
      is_additional: Boolean(product.is_additional),
      is_active: Boolean(product.is_active),
    });
    setShowForm(true);
    setError(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    const payload = {
      name: form.name.trim(),
      service_id: form.service_id.trim(),
      description: form.description.trim(),
      unit: form.unit.trim() || 'vehículo',
      price: form.price,
      price_s: form.price_s || null,
      price_m: form.price_m || null,
      price_l: form.price_l || null,
      price_xl: form.price_xl || null,
      is_additional: form.is_additional,
      is_active: form.is_active,
    };

    try {
      setSaving(true);
      if (editingId) {
        const response = await updateProduct(editingId, payload);
        setProducts(prev => asList(prev).map(p => (p.id === editingId ? response.data : p)));
      } else {
        const response = await createProduct(payload);
        setProducts(prev => [response.data, ...asList(prev)]);
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      setShowForm(false);
    } catch (err) {
      console.error(err);
      setError(formatApiError(err, 'Error guardando servicio'));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(product) {
    try {
      const response = await patchProduct(product.id, { is_active: !product.is_active });
      setProducts(prev => asList(prev).map(p => (p.id === product.id ? response.data : p)));
    } catch (err) {
      console.error(err);
      setError(formatApiError(err, 'Error actualizando estado'));
    }
  }

  const productList = asList(products);
  const base = useMemo(() => productList.filter(p => !p.is_additional), [productList]);
  const addl = useMemo(() => productList.filter(p => p.is_additional), [productList]);

  if (loading) {
    return (
      <>
        <div className="topbar"><span className="topbar-title">Catálogo</span></div>
        <div className="page-body"><div className="loading-center"><div className="spinner" /></div></div>
      </>
    );
  }

  return (
    <>
      <div className="topbar">
        <span className="topbar-title">Catálogo de servicios</span>
        <button className="btn btn-success" onClick={startCreate}>+ Nuevo servicio</button>
      </div>

      <div className="page-body">
        {error && <div className="alert alert-error" style={{ marginBottom: 20 }}>{error}</div>}

        {showForm && (
          <div className="card form-card" style={{ marginBottom: 24 }}>
            <div className="card-body">
              <div className="form-heading">
                <div>
                  <h3>{editingId ? 'Editar servicio' : 'Crear servicio'}</h3>
                  <p>Configura el catálogo, precios por tamaño y la conexión con GPLux.</p>
                </div>
                <span className="form-pill">{form.is_additional ? 'Servicio adicional' : 'Servicio principal'}</span>
              </div>
              <form className="form-shell" onSubmit={handleSubmit}>
                <div className="form-grid">
                  <label className="form-field">Nombre
                    <input className="input" required placeholder="Ej. GP-EXPRESS" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                  </label>
                  <label className="form-field">Unidad
                    <input className="input" placeholder="Ej. vehículo" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} />
                  </label>
                  <label className="form-field">Service ID GPLux
                    <input className="input" placeholder="ID del servicio externo" value={form.service_id} onChange={e => setForm({ ...form, service_id: e.target.value })} />
                  </label>
                  <label className="form-field">Tipo
                    <select className="input" value={String(form.is_additional)} onChange={e => setForm({ ...form, is_additional: e.target.value === 'true' })}>
                      <option value="false">Servicio principal</option>
                      <option value="true">Servicio adicional</option>
                    </select>
                  </label>
                </div>

                <div className="form-section" style={{ marginTop: 18 }}>
                  <div className="form-section-title">Precios</div>
                  <div className="form-grid">
                    <label className="form-field">Precio base
                    <input className="input" type="number" step="0.01" required value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
                    </label>
                    <label className="form-field">Precio S
                      <input className="input" type="number" step="0.01" value={form.price_s} onChange={e => setForm({ ...form, price_s: e.target.value })} />
                    </label>
                    <label className="form-field">Precio M
                      <input className="input" type="number" step="0.01" value={form.price_m} onChange={e => setForm({ ...form, price_m: e.target.value })} />
                    </label>
                    <label className="form-field">Precio L
                      <input className="input" type="number" step="0.01" value={form.price_l} onChange={e => setForm({ ...form, price_l: e.target.value })} />
                    </label>
                    <label className="form-field">Precio XL
                      <input className="input" type="number" step="0.01" value={form.price_xl} onChange={e => setForm({ ...form, price_xl: e.target.value })} />
                    </label>
                  </div>
                </div>

                <label className="form-field" style={{ marginTop: 18 }}>Descripción
                  <textarea className="input" rows={5} required placeholder="Describe qué incluye el servicio" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                </label>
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

        <ServiceSection title={`Servicios principales (${base.length})`} products={base} onEdit={startEdit} onToggle={toggleActive} />
        <ServiceSection title={`Servicios adicionales (${addl.length})`} products={addl} onEdit={startEdit} onToggle={toggleActive} accent />
      </div>
    </>
  );
}

function ServiceSection({ title, products, onEdit, onToggle, accent }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <h3 style={{ marginBottom: 12 }}>{title}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
        {products.map(product => (
          <div key={product.id} className="card" style={{ borderLeft: `4px solid ${accent ? 'var(--success)' : 'var(--primary)'}` }}>
            <div className="card-body" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{product.name}</div>
                  <div style={{ fontSize: '.75rem', color: 'var(--gray-500)' }}>
                    ID #{product.id} · GPLux {product.service_id || 'sin service_id'} · {product.unit}
                  </div>
                </div>
                <strong>${Number(product.price || 0).toFixed(2)}</strong>
              </div>
              <div style={{ fontSize: '.76rem', color: 'var(--gray-500)', marginTop: 8 }}>
                S ${Number(product.price_s || product.price || 0).toFixed(2)} ·
                M ${Number(product.price_m || product.price || 0).toFixed(2)} ·
                L ${Number(product.price_l || product.price || 0).toFixed(2)} ·
                XL ${Number(product.price_xl || product.price || 0).toFixed(2)}
              </div>
              <p style={{ fontSize: '.82rem', color: 'var(--gray-600)', marginTop: 10 }}>{product.description}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 14 }}>
                <span className={`badge ${product.is_active ? 'badge-green' : 'badge-red'}`}>
                  {product.is_active ? 'Activo' : 'Inactivo'}
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-outline btn-sm" onClick={() => onEdit(product)}>Editar</button>
                  <button className="btn btn-outline btn-sm" onClick={() => onToggle(product)}>
                    {product.is_active ? 'Inactivar' : 'Activar'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
