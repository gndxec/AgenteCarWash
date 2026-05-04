const STATE_CONFIG = {
  initial:         { label: 'Inicial',          cls: 'badge-gray'   },
  waiting_address: { label: 'Esperando dirección', cls: 'badge-yellow' },
  catalog_sent:    { label: 'Catálogo enviado',  cls: 'badge-blue'   },
  order_building:  { label: 'Armando pedido',   cls: 'badge-blue'   },
  order_confirmed: { label: 'Pedido confirmado',cls: 'badge-green'  },
  schedule_sent:   { label: 'Horarios enviados',cls: 'badge-yellow' },
  slot_reserved:   { label: 'Cita reservada',   cls: 'badge-green'  },
  payment_pending: { label: 'Pago pendiente',   cls: 'badge-yellow' },
  completed:       { label: 'Completado',        cls: 'badge-green'  },
  no_coverage:     { label: 'Sin cobertura',     cls: 'badge-red'    },
  no_interest:     { label: 'Sin interés',       cls: 'badge-gray'   },
};

export default function StateBadge({ state }) {
  const cfg = STATE_CONFIG[state] || { label: state, cls: 'badge-gray' };
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
}
