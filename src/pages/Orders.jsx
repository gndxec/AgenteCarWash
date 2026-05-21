import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getOrders } from '../api/agent';
import { API_BASE_URL } from '../api/client';
import { asList } from '../api/lists';

const STATUS_LABELS = {
  pending:   { label: 'Pendiente',  cls: 'badge-yellow' },
  confirmed: { label: 'Confirmado', cls: 'badge-green'  },
  paid:      { label: 'Pagado',     cls: 'badge-green'  },
  in_process: { label: 'En proceso', cls: 'badge-blue'  },
  cancelled: { label: 'Cancelado',  cls: 'badge-red'    },
  completed: { label: 'Completado', cls: 'badge-green'  },
};

function mediaUrl(path) {
  if (!path) return '';
  return `${API_BASE_URL}${path}`;
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    getOrders()
      .then(r => setOrders(asList(r.data)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <>
      <div className="topbar"><span className="topbar-title">Pedidos</span></div>
      <div className="page-body"><div className="loading-center"><div className="spinner" /></div></div>
    </>
  );

  const orderList = asList(orders);
  const stats = {
    total: orderList.length,
    confirmed: orderList.filter(o => o.status === 'confirmed').length,
    pending: orderList.filter(o => o.status === 'pending').length,
    revenue: orderList.filter(o => o.status === 'confirmed').reduce((a, o) => a + parseFloat(o.total || 0), 0).toFixed(2),
  };

  return (
    <>
      <div className="topbar"><span className="topbar-title">Pedidos</span></div>
      <div className="page-body">
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div className="stat-card"><div className="stat-icon blue">🧾</div><div><div className="stat-value">{stats.total}</div><div className="stat-label">Total pedidos</div></div></div>
          <div className="stat-card"><div className="stat-icon green">✅</div><div><div className="stat-value">{stats.confirmed}</div><div className="stat-label">Confirmados</div></div></div>
          <div className="stat-card"><div className="stat-icon yellow">⏳</div><div><div className="stat-value">{stats.pending}</div><div className="stat-label">Pendientes</div></div></div>
          <div className="stat-card"><div className="stat-icon green">💵</div><div><div className="stat-value">${stats.revenue}</div><div className="stat-label">Ingresos confirmados</div></div></div>
        </div>

        <div style={{ display: 'flex', gap: 16 }}>
          <div className="card" style={{ flex: 1 }}>
            <div className="card-header"><h3>Listado de pedidos</h3></div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>#</th><th>Conv.</th><th>Estado</th><th>Total</th><th>Cita</th><th>Voucher</th></tr>
                </thead>
                <tbody>
                  {orderList.length === 0 && (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--gray-400)' }}>Sin pedidos</td></tr>
                  )}
                  {orderList.map(o => {
                    const cfg = STATUS_LABELS[o.status] || { label: o.status, cls: 'badge-gray' };
                    const slot = o.assigned_slot_detail;
                    return (
                      <tr
                        key={o.id}
                        className="clickable-row"
                        style={{ background: selected?.id === o.id ? 'var(--primary-light)' : '' }}
                        onClick={() => setSelected(o)}
                      >
                        <td><strong>#{o.id}</strong></td>
                        <td>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={e => { e.stopPropagation(); navigate(`/chat/${o.conversation}`); }}
                          >
                            Conv. #{o.conversation}
                          </button>
                        </td>
                        <td><span className={`badge ${cfg.cls}`}>{cfg.label}</span></td>
                        <td><strong>${parseFloat(o.total || 0).toFixed(2)}</strong></td>
                        <td style={{ fontSize: '.8rem' }}>
                          {slot ? `${slot.date} ${slot.start_time?.slice(0,5)}–${slot.end_time?.slice(0,5)}` : '—'}
                        </td>
                        <td>
                          {o.payment_voucher
                            ? <a href={mediaUrl(o.payment_voucher)} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">Ver</a>
                            : <span style={{ color: 'var(--gray-400)', fontSize: '.8rem' }}>—</span>
                          }
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Detail side panel */}
          {selected && (
            <div className="detail-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ fontWeight: 700 }}>Pedido #{selected.id}</h4>
                <button style={{ border: 'none', background: 'none', fontSize: '1.2rem', cursor: 'pointer', color: 'var(--gray-400)' }} onClick={() => setSelected(null)}>×</button>
              </div>

              <hr className="divider" />

              <div className="detail-section">
                <h5>Estado</h5>
                <div className="detail-row">
                  <span className="detail-key">Estado</span>
                  <span className="detail-val">
                    <span className={`badge ${(STATUS_LABELS[selected.status] || {}).cls || 'badge-gray'}`}>
                      {(STATUS_LABELS[selected.status] || {}).label || selected.status}
                    </span>
                  </span>
                </div>
                <div className="detail-row"><span className="detail-key">Total</span><span className="detail-val">${parseFloat(selected.total || 0).toFixed(2)}</span></div>
              </div>

              <hr className="divider" />

              <div className="detail-section">
                <h5>Servicios</h5>
                {selected.items?.map(item => (
                  <div key={item.id} className="order-item-row">
                    <span>{item.product_name}</span>
                    <span style={{ fontWeight: 600 }}>${parseFloat(item.subtotal).toFixed(2)}</span>
                  </div>
                ))}
                <div className="order-total">Total: ${parseFloat(selected.total || 0).toFixed(2)}</div>
              </div>

              {selected.assigned_slot_detail && (
                <>
                  <hr className="divider" />
                  <div className="detail-section">
                    <h5>Cita agendada</h5>
                    <div className="detail-row"><span className="detail-key">Fecha</span><span className="detail-val">{selected.assigned_slot_detail.date}</span></div>
                    <div className="detail-row">
                      <span className="detail-key">Horario</span>
                      <span className="detail-val">
                        {selected.assigned_slot_detail.start_time?.slice(0,5)} – {selected.assigned_slot_detail.end_time?.slice(0,5)}
                      </span>
                    </div>
                  </div>
                </>
              )}

              {selected.notes && (
                <>
                  <hr className="divider" />
                  <div className="detail-section">
                    <h5>Notas</h5>
                    <p style={{ fontSize: '.85rem', color: 'var(--gray-700)' }}>{selected.notes}</p>
                  </div>
                </>
              )}

              {selected.payment_voucher && (
                <>
                  <hr className="divider" />
                  <div className="detail-section">
                    <h5>Comprobante</h5>
                    <img
                      src={mediaUrl(selected.payment_voucher)}
                      alt="Comprobante"
                      style={{ width: '100%', borderRadius: 8, border: '1px solid var(--gray-200)' }}
                    />
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
