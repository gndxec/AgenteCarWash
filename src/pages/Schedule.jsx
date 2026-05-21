import { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { getAvailableSlots, getProducts } from '../api/agent';
import { asList } from '../api/lists';

function todayKey() {
  return format(new Date(), 'yyyy-MM-dd');
}

function formatApiError(err, fallback = 'Error procesando la solicitud') {
  const data = err?.response?.data;
  if (!data) return fallback;
  if (typeof data === 'string') return data.slice(0, 180);
  if (data.detail) return String(data.detail);
  return Object.entries(data)
    .map(([field, messages]) => {
      const text = Array.isArray(messages) ? messages.join(', ') : String(messages);
      return `${field}: ${text}`;
    })
    .join(' | ');
}

export default function Schedule() {
  const [products, setProducts] = useState([]);
  const [serviceId, setServiceId] = useState('');
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [availability, setAvailability] = useState(null);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadProducts() {
      try {
        setLoadingProducts(true);
        const response = await getProducts();
        const list = asList(response.data).filter(product => product.is_active && product.service_id);
        setProducts(list);
        if (list.length) setServiceId(list[0].service_id);
      } catch (err) {
        console.error(err);
        setError(formatApiError(err, 'Error cargando servicios'));
      } finally {
        setLoadingProducts(false);
      }
    }

    loadProducts();
  }, []);

  useEffect(() => {
    if (!serviceId || !selectedDate) return;
    loadAvailability();
  }, [serviceId, selectedDate]);

  async function loadAvailability() {
    try {
      setLoadingSlots(true);
      setError(null);
      const response = await getAvailableSlots({
        date: selectedDate,
        service_id: serviceId,
      });
      setAvailability(response.data);
    } catch (err) {
      console.error(err);
      setAvailability(null);
      setError(formatApiError(err, 'Error consultando disponibilidad GPLux'));
    } finally {
      setLoadingSlots(false);
    }
  }

  const selectedProduct = useMemo(
    () => products.find(product => product.service_id === serviceId),
    [products, serviceId],
  );
  const allSlots = availability?.all_slots || [];
  const availableSlots = allSlots.filter(slot => slot.available);
  const selectedDateLabel = format(new Date(`${selectedDate}T00:00:00`), 'EEEE d MMMM yyyy', { locale: es });

  if (loadingProducts) {
    return (
      <>
        <div className="topbar"><span className="topbar-title">Horario</span></div>
        <div className="page-body"><div className="loading-center"><div className="spinner" /></div></div>
      </>
    );
  }

  return (
    <>
      <div className="topbar">
        <span className="topbar-title">Horarios GPLux</span>
        <button className="btn btn-outline btn-sm" onClick={loadAvailability} disabled={!serviceId || loadingSlots}>
          {loadingSlots ? 'Consultando...' : 'Actualizar'}
        </button>
      </div>

      <div className="page-body">
        {error && <div className="alert alert-error" style={{ marginBottom: 20 }}>{error}</div>}

        <div className="card form-card" style={{ marginBottom: 24 }}>
          <div className="card-body">
            <div className="form-heading">
              <div>
                <h3>Consulta de disponibilidad</h3>
                <p>Elige servicio y fecha para traer slots disponibles desde GPLux.</p>
              </div>
              <span className="form-pill">{serviceId || 'Sin servicio'}</span>
            </div>
            <div className="form-shell">
              <div className="form-grid">
              <label className="form-field">Servicio
                <select className="input" value={serviceId} onChange={event => setServiceId(event.target.value)}>
                  {products.length === 0 && <option value="">Sin servicios con service_id</option>}
                  {products.map(product => (
                    <option key={product.id} value={product.service_id}>
                      {product.name} · {product.service_id}
                    </option>
                  ))}
                </select>
              </label>
              <label className="form-field">Fecha
                <input className="input" type="date" value={selectedDate} onChange={event => setSelectedDate(event.target.value)} />
              </label>
              <div className="form-section">
                <div style={{ fontSize: '.75rem', color: 'var(--gray-500)', marginBottom: 6 }}>Consulta actual</div>
                <div style={{ fontWeight: 700 }}>{selectedProduct?.name || 'Selecciona un servicio'}</div>
                <div style={{ fontSize: '.82rem', color: 'var(--gray-500)' }}>{selectedDateLabel}</div>
              </div>
              </div>
            </div>
          </div>
        </div>

        {availability && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 24 }}>
              <Metric label="Fecha" value={availability.date} />
              <Metric label="Duración" value={`${availability.service_duration_minutes || 0} min`} />
              <Metric label="Personal trabajando" value={availability.working_employees_count || 0} />
              <Metric label="Horarios disponibles" value={availableSlots.length} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12, marginBottom: 24 }}>
              {allSlots.map(slot => (
                <div key={slot.time} className={`slot-card ${slot.available ? 'available' : 'full'}`}>
                  <div className="slot-time">{slot.time}</div>
                  <div className="slot-counts">
                    {slot.available ? `${slot.available_employee_count || 0} personal disponible` : 'No disponible'}
                  </div>
                </div>
              ))}
            </div>

            <div className="card">
              <div className="card-header"><h3>Slots GPLux ({allSlots.length})</h3></div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Hora</th><th>Personal disponible</th><th>Estado</th></tr>
                  </thead>
                  <tbody>
                    {allSlots.map(slot => (
                      <tr key={slot.time}>
                        <td>{slot.time}</td>
                        <td>{slot.available_employee_count || 0}</td>
                        <td>
                          <span className={`badge ${slot.available ? 'badge-green' : 'badge-red'}`}>
                            {slot.available ? 'Disponible' : 'No disponible'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function Metric({ label, value }) {
  return (
    <div className="card">
      <div className="card-body" style={{ padding: 16 }}>
        <div style={{ fontSize: '.75rem', color: 'var(--gray-500)', marginBottom: 6 }}>{label}</div>
        <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{value}</div>
      </div>
    </div>
  );
}
