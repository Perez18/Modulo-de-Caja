/**
 * dashboard.js — Dashboard principal con KPIs y gráficos
 */
const Dashboard = (() => {

  /** Obtener pagos del día de hoy */
  const getPagosHoy = () => {
    const hoy = new Date().toISOString().split('T')[0];
    return Storage.getPagos().filter(p => p.fecha === hoy);
  };

  /** Obtener pagos de la sesión actual (desde apertura) */
  const getPagosSesion = () => {
    const sesion = Storage.getSesion();
    if (!sesion) return [];
    return Storage.getPagos().filter(p => p.fecha === sesion.fecha && p.cajeroId === sesion.cajeroId);
  };

  /** Actualizar tarjetas KPI */
  const actualizarKPIs = () => {
    const sesion = Storage.getSesion();
    const pagos  = sesion ? getPagosSesion() : [];
    const activos  = pagos.filter(p => p.estado === 'Pagado');
    const anulados = pagos.filter(p => p.estado === 'Anulado');

    const totalCobrado = activos.reduce((a, p) => a + p.total, 0);
    const totalAnulado = anulados.reduce((a, p) => a + p.total, 0);
    const clientesUnicos = [...new Set(activos.map(p => p.clienteId))].length;
    const saldoDisponible = sesion ? (sesion.saldoInicial + totalCobrado) : 0;

    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };

    set('kpi-total-cobrado', UI.fmt(totalCobrado));
    set('kpi-recibos', activos.length);
    set('kpi-anulados', anulados.length);
    set('kpi-anulados-monto', UI.fmt(totalAnulado));
    set('kpi-clientes', clientesUnicos);
    set('kpi-saldo', UI.fmt(saldoDisponible));

    if (sesion) {
      set('kpi-caja-estado', 'ABIERTA');
      set('kpi-caja-cajero', sesion.cajeroNombre.split(' ')[0]);
      const iconEl = document.getElementById('kpi-caja-icon');
      if (iconEl) iconEl.style.background = '#def7ec';
    } else {
      set('kpi-caja-estado', 'CERRADA');
      set('kpi-caja-cajero', '—');
    }

    // Fecha en encabezado
    const dateEl = document.getElementById('dashboard-date-label');
    if (dateEl) dateEl.textContent = `Hoy — ${new Date().toLocaleDateString('es-PA', { weekday:'long', day:'numeric', month:'long' })}`;
  };

  /** Gráfico de cobros por hora */
  const renderChartHoras = () => {
    const sesion = Storage.getSesion();
    const pagos = sesion ? getPagosSesion().filter(p => p.estado === 'Pagado') : [];
    const horas = {};
    for (let h = 8; h <= 17; h++) horas[h] = 0;
    pagos.forEach(p => {
      const h = parseInt((p.hora || '08:00').split(':')[0]);
      if (h >= 8 && h <= 17) horas[h] = (horas[h] || 0) + p.total;
    });
    const labels = Object.keys(horas).map(h => `${h}:00`);
    const values = Object.values(horas);
    Charts.drawLine('chart-cobros-hora', { labels, values }, { color: '#1a56db' });
  };

  /** Gráfico de formas de pago */
  const renderChartFormas = () => {
    const sesion = Storage.getSesion();
    const pagos = sesion ? getPagosSesion().filter(p => p.estado === 'Pagado') : [];
    const formas = {};
    pagos.forEach(p => { formas[p.formaPago] = (formas[p.formaPago] || 0) + p.total; });
    const labels = Object.keys(formas);
    const values = Object.values(formas);
    if (!labels.length) {
      Charts.drawPie('chart-formas-pago', { labels: ['Sin datos'], values: [1] }, { donut: true });
    } else {
      Charts.drawPie('chart-formas-pago', { labels, values }, { donut: true });
    }
  };

  /** Gráfico de cobros por ramo */
  const renderChartRamos = () => {
    const sesion = Storage.getSesion();
    const pagos = sesion ? getPagosSesion().filter(p => p.estado === 'Pagado') : Storage.getPagos().filter(p => p.estado === 'Pagado').slice(0, 50);
    const ramos = {};
    pagos.forEach(p => { ramos[p.ramo] = (ramos[p.ramo] || 0) + p.total; });
    const sorted = Object.entries(ramos).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const labels = sorted.map(x => x[0]);
    const values = sorted.map(x => x[1]);
    Charts.drawBar('chart-ramos', { labels, values }, { color: '#10b981' });
  };

  /** Tabla de últimas transacciones */
  const renderRecientes = () => {
    const sesion = Storage.getSesion();
    const pagos = sesion ? getPagosSesion().slice(0, 8) : Storage.getPagos().slice(0, 8);
    const tbody = document.getElementById('dashboard-recent-tbody');
    if (!tbody) return;

    if (!pagos.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">No hay transacciones en la sesión actual</td></tr>';
      return;
    }

    tbody.innerHTML = pagos.map(p => `
      <tr>
        <td><strong>REC-${p.numeroRecibo}</strong></td>
        <td>${p.clienteNombre}</td>
        <td>${p.polizaId}</td>
        <td>${p.concepto}</td>
        <td>${UI.badgeForma(p.formaPago)}</td>
        <td class="font-bold">${UI.fmt(p.total)}</td>
        <td>${UI.badgeEstado(p.estado)}</td>
        <td>${p.hora || '—'}</td>
      </tr>
    `).join('');
  };

  /** Renderizar todo el dashboard */
  const render = () => {
    actualizarKPIs();
    renderChartHoras();
    renderChartFormas();
    renderChartRamos();
    renderRecientes();
  };

  const init = () => {};

  const onEnter = () => { render(); };

  return { init, onEnter, actualizarKPIs, render };
})();
