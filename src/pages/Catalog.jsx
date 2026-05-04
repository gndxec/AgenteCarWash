import { useEffect, useState } from 'react';
import { getProducts, getZones } from '../api/agent';

export default function Catalog() {
  const [products, setProducts] = useState([]);
  const [zones, setZones]       = useState([]);
  const [tab, setTab]           = useState('products');
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([getProducts(), getZones()])
      .then(([p, z]) => {
        setProducts(p.data.results ?? p.data);
        setZones(z.data.results ?? z.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <>
      <div className="topbar"><span className="topbar-title">Catálogo</span></div>
      <div className="page-body"><div className="loading-center"><div className="spinner" /></div></div>
    </>
  );

  const base = products.filter(p => !p.is_additional);
  const addl = products.filter(p => p.is_additional);

  return (
    <>
      <div className="topbar"><span className="topbar-title">Catálogo</span></div>
      <div className="page-body">
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {['products', 'zones'].map(t => (
            <button key={t} className={`btn ${tab === t ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab(t)}>
              {t === 'products' ? '🚗 Servicios' : '📍 Zonas de cobertura'}
            </button>
          ))}
        </div>

        {tab === 'products' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <h3 style={{ marginBottom: 12, fontWeight: 600 }}>Servicios base ({base.length})</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
                {base.map(p => <ProductCard key={p.id} product={p} />)}
              </div>
            </div>
            <div>
              <h3 style={{ marginBottom: 12, fontWeight: 600 }}>Servicios adicionales ({addl.length})</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
                {addl.map(p => <ProductCard key={p.id} product={p} accent />)}
              </div>
            </div>
          </div>
        )}

        {tab === 'zones' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
            {zones.map(z => (
              <div key={z.id} className="card card-body" style={{ padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <h4 style={{ fontWeight: 700 }}>📍 {z.name}</h4>
                  <span className={`badge ${z.is_active ? 'badge-green' : 'badge-red'}`}>
                    {z.is_active ? 'Activa' : 'Inactiva'}
                  </span>
                </div>
                <div style={{ fontSize: '.85rem', color: 'var(--gray-700)', marginBottom: 8 }}>
                  <strong>Ciudad:</strong> {z.cities}
                </div>
                <div style={{ fontSize: '.82rem', color: 'var(--gray-600)', lineHeight: 1.6 }}>
                  <strong>Sectores:</strong><br />{z.districts}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function ProductCard({ product: p, accent }) {
  return (
    <div className="card" style={{ borderLeft: `4px solid ${accent ? 'var(--success)' : 'var(--primary)'}` }}>
      <div className="card-body" style={{ padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 6 }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: '.95rem' }}>{p.name}</div>
            <div style={{ fontSize: '.75rem', color: 'var(--gray-500)', marginTop: 2 }}>
              ID #{p.id} · {p.unit}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: accent ? 'var(--success)' : 'var(--primary)', whiteSpace: 'nowrap' }}>
              ${parseFloat(p.price).toFixed(2)}
            </div>
          </div>
        </div>
        <p style={{ fontSize: '.82rem', color: 'var(--gray-600)', lineHeight: 1.5 }}>{p.description}</p>
        <div style={{ marginTop: 10 }}>
          <span className={`badge ${p.is_active ? 'badge-green' : 'badge-red'}`}>{p.is_active ? 'Activo' : 'Inactivo'}</span>
          {accent && <span className="badge badge-blue" style={{ marginLeft: 6 }}>Adicional</span>}
        </div>
      </div>
    </div>
  );
}
