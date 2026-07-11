/**
 * reportes.js — Módulo de Reportes con 5 tipos de reporte
 */
const Reportes = (() => {
  let _tabActual = 'diario';

  const cargarFiltros = () => {
    const today = new Date().toISOString().split('T')[0];
    const mesActual = today.slice(0, 7);

    const rfFecha = document.getElementById('rf-fecha');
    const rfMes   = document.getElementById('rf-mes');
    if (rfFecha) rfFecha.value = today;
    if (rfMes)   rfMes.value = mesActual;

    // Cajeros en select
    const cajeros = Storage.getCajeros();
    const rfCajero = document.getElementById('rf-cajero');
    if (rfCajero) {
      rfCajero.innerHTML = '<option value="">Todos</option>' +
        cajeros.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
    }
  };

  const mostrarFiltros = (tab) => {
    const groups = {
      diario:     ['rf-fecha-group'],
      mensual:    ['rf-mes-group'],
      cajero:     ['rf-fecha-group','rf-cajero-group'],
      cliente:    ['rf-fecha-group','rf-cliente-group'],
      'forma-pago': ['rf-fecha-group'],
    };
    const toShow = groups[tab] || ['rf-fecha-group'];
    ['rf-fecha-group','rf-mes-group','rf-cajero-group','rf-cliente-group'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = toShow.includes(id) ? 'flex' : 'none';
    });
  };

  const generar = () => {
    const tab = _tabActual;
    switch (tab) {
      case 'diario':     generarDiario(); break;
      case 'mensual':    generarMensual(); break;
      case 'cajero':     generarCajero(); break;
      case 'cliente':    generarCliente(); break;
      case 'forma-pago': generarFormaPago(); break;
    }
  };

  const setPeriodoLabel = (text) => {
    const el = document.getElementById('reporte-periodo-print');
    if (el) el.textContent = text;
    const el2 = document.getElementById('reporte-titulo-print');
    if (el2) {
      const titles = { diario:'Reporte Diario', mensual:'Reporte Mensual', cajero:'Reporte por Cajero', cliente:'Reporte por Cliente', 'forma-pago':'Reporte por Forma de Pago' };
      el2.textContent = titles[_tabActual] || 'Reporte';
    }
    const hdr = document.getElementById('reporte-header-print');
    if (hdr) hdr.style.display = 'block';
  };

  const renderKPIs = (items) => {
    const activos  = items.filter(p => p.estado === 'Pagado');
    const anulados = items.filter(p => p.estado === 'Anulado');
    const total    = activos.reduce((a, p) => a + p.total, 0);

    const el = document.getElementById('reporte-kpis');
    if (!el) return;
    el.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-icon kpi-blue">&#128203;</div>
        <div class="kpi-content">
          <span class="kpi-label">Transacciones</span>
          <span class="kpi-value">${activos.length}</span>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon kpi-green">$</div>
        <div class="kpi-content">
          <span class="kpi-label">Total Cobrado</span>
          <span class="kpi-value">${UI.fmt(total)}</span>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon kpi-red">&#128683;</div>
        <div class="kpi-content">
          <span class="kpi-label">Anulaciones</span>
          <span class="kpi-value">${anulados.length}</span>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon kpi-purple">&#128100;</div>
        <div class="kpi-content">
          <span class="kpi-label">Clientes</span>
          <span class="kpi-value">${[...new Set(activos.map(p => p.clienteId))].length}</span>
        </div>
      </div>
    `;
  };

  const renderTabla = (headers, rows, footer = '') => {
    const thead = document.getElementById('reporte-thead');
    const tbody = document.getElementById('reporte-tbody');
    const tfoot = document.getElementById('reporte-tfoot');
    if (thead) thead.innerHTML = `<tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>`;
    if (tbody) tbody.innerHTML = rows.length ? rows : '<tr><td colspan="10" class="text-center text-muted">Sin datos para el período seleccionado</td></tr>';
    if (tfoot) tfoot.innerHTML = footer;
  };

  const generarDiario = () => {
    const fecha = document.getElementById('rf-fecha')?.value;
    if (!fecha) { UI.toast('Seleccione una fecha.', 'warning'); return; }

    const pagos = Storage.getPagos().filter(p => p.fecha === fecha);
    setPeriodoLabel(`Fecha: ${UI.fmtDate(fecha)}`);
    renderKPIs(pagos);

    // Gráfico por hora
    const horas = {};
    for (let h = 8; h <= 17; h++) horas[h] = 0;
    pagos.filter(p => p.estado === 'Pagado').forEach(p => {
      const h = parseInt((p.hora || '08:00').split(':')[0]);
      if (h >= 8 && h <= 17) horas[h] = (horas[h] || 0) + p.total;
    });
    const canv = document.getElementById('chart-reporte');
    if (canv) { canv.style.display = 'block'; Charts.drawLine('chart-reporte', { labels: Object.keys(horas).map(h=>`${h}h`), values: Object.values(horas) }, { color: '#1a56db' }); }

    const total = pagos.filter(p => p.estado === 'Pagado').reduce((a, p) => a + p.total, 0);
    const rows  = pagos.map(p => `
      <tr>
        <td>REC-${p.numeroRecibo}</td>
        <td>${p.hora || '—'}</td>
        <td>${p.clienteNombre}</td>
        <td>${p.polizaId}</td>
        <td>${p.concepto}</td>
        <td>${p.formaPago}</td>
        <td>${UI.fmt(p.total)}</td>
        <td>${UI.badgeEstado(p.estado)}</td>
      </tr>
    `).join('');
    renderTabla(
      ['Recibo','Hora','Cliente','Póliza','Concepto','Forma Pago','Total','Estado'],
      rows,
      `<tr><td colspan="6"><strong>TOTAL DEL DÍA:</strong></td><td><strong>${UI.fmt(total)}</strong></td><td></td></tr>`
    );
  };

  const generarMensual = () => {
    const mes = document.getElementById('rf-mes')?.value;
    if (!mes) { UI.toast('Seleccione un mes.', 'warning'); return; }

    const pagos = Storage.getPagos().filter(p => p.fecha && p.fecha.startsWith(mes));
    setPeriodoLabel(`Mes: ${mes}`);
    renderKPIs(pagos);

    // Agrupar por día
    const dias = {};
    pagos.filter(p => p.estado === 'Pagado').forEach(p => {
      dias[p.fecha] = (dias[p.fecha] || 0) + p.total;
    });
    const diasOrdenados = Object.entries(dias).sort((a, b) => a[0].localeCompare(b[0]));

    const canv = document.getElementById('chart-reporte');
    if (canv && diasOrdenados.length) {
      canv.style.display = 'block';
      Charts.drawBar('chart-reporte', { labels: diasOrdenados.map(([d]) => d.split('-')[2]), values: diasOrdenados.map(([,v]) => v) }, { color: '#10b981' });
    }

    const total = pagos.filter(p => p.estado === 'Pagado').reduce((a, p) => a + p.total, 0);
    const rows  = diasOrdenados.map(([d, t]) => {
      const cnt = pagos.filter(p => p.fecha === d && p.estado === 'Pagado').length;
      return `<tr><td>${UI.fmtDate(d)}</td><td>${cnt}</td><td>${UI.fmt(t)}</td></tr>`;
    }).join('');
    renderTabla(['Fecha','Transacciones','Total'], rows,
      `<tr><td><strong>TOTAL:</strong></td><td><strong>${pagos.filter(p=>p.estado==='Pagado').length}</strong></td><td><strong>${UI.fmt(total)}</strong></td></tr>`
    );
  };

  const generarCajero = () => {
    const fecha    = document.getElementById('rf-fecha')?.value;
    const cajeroId = document.getElementById('rf-cajero')?.value;
    if (!fecha) { UI.toast('Seleccione una fecha.', 'warning'); return; }

    const pagos = Storage.getPagos().filter(p => p.fecha === fecha && (!cajeroId || p.cajeroId === cajeroId));
    setPeriodoLabel(`Por Cajero — ${UI.fmtDate(fecha)}`);
    renderKPIs(pagos);

    const canv = document.getElementById('chart-reporte');
    if (canv) canv.style.display = 'none';

    const cajeros = {};
    pagos.filter(p => p.estado === 'Pagado').forEach(p => {
      if (!cajeros[p.cajeroNombre]) cajeros[p.cajeroNombre] = { cnt: 0, total: 0 };
      cajeros[p.cajeroNombre].cnt++;
      cajeros[p.cajeroNombre].total += p.total;
    });

    const total = Object.values(cajeros).reduce((a, c) => a + c.total, 0);
    const rows  = Object.entries(cajeros).map(([nombre, d]) =>
      `<tr><td>${nombre}</td><td>${d.cnt}</td><td>${UI.fmt(d.total)}</td></tr>`
    ).join('');
    renderTabla(['Cajero','Transacciones','Total'], rows,
      `<tr><td><strong>TOTAL:</strong></td><td></td><td><strong>${UI.fmt(total)}</strong></td></tr>`
    );
  };

  const generarCliente = () => {
    const fecha = document.getElementById('rf-fecha')?.value;
    const q     = (document.getElementById('rf-cliente-search')?.value || '').toLowerCase().trim();
    if (!fecha) { UI.toast('Seleccione una fecha.', 'warning'); return; }

    const pagos = Storage.getPagos().filter(p =>
      p.fecha === fecha && p.estado === 'Pagado' &&
      (!q || p.clienteNombre.toLowerCase().includes(q) || p.clienteCedula?.includes(q))
    );
    setPeriodoLabel(`Por Cliente — ${UI.fmtDate(fecha)}`);
    renderKPIs(pagos);

    const canv = document.getElementById('chart-reporte');
    if (canv) canv.style.display = 'none';

    const total = pagos.reduce((a, p) => a + p.total, 0);
    const rows  = pagos.map(p => `
      <tr>
        <td>REC-${p.numeroRecibo}</td>
        <td>${p.clienteNombre}</td>
        <td>${p.clienteCedula || '—'}</td>
        <td>${p.polizaId}</td>
        <td>${p.ramo}</td>
        <td>${UI.fmt(p.total)}</td>
      </tr>
    `).join('');
    renderTabla(['Recibo','Cliente','Cédula','Póliza','Ramo','Total'], rows,
      `<tr><td colspan="5"><strong>TOTAL:</strong></td><td><strong>${UI.fmt(total)}</strong></td></tr>`
    );
  };

  const generarFormaPago = () => {
    const fecha = document.getElementById('rf-fecha')?.value;
    if (!fecha) { UI.toast('Seleccione una fecha.', 'warning'); return; }

    const pagos = Storage.getPagos().filter(p => p.fecha === fecha && p.estado === 'Pagado');
    setPeriodoLabel(`Por Forma de Pago — ${UI.fmtDate(fecha)}`);
    renderKPIs(pagos);

    const formas = {};
    pagos.forEach(p => {
      if (!formas[p.formaPago]) formas[p.formaPago] = { cnt: 0, total: 0 };
      formas[p.formaPago].cnt++;
      formas[p.formaPago].total += p.total;
    });

    const canv = document.getElementById('chart-reporte');
    if (canv && Object.keys(formas).length) {
      canv.style.display = 'block';
      Charts.drawPie('chart-reporte', { labels: Object.keys(formas), values: Object.values(formas).map(f => f.total) });
    }

    const total = Object.values(formas).reduce((a, f) => a + f.total, 0);
    const rows  = Object.entries(formas).map(([forma, d]) =>
      `<tr><td>${forma}</td><td>${d.cnt}</td><td>${UI.fmt(d.total)}</td><td>${total > 0 ? ((d.total/total)*100).toFixed(1) : 0}%</td></tr>`
    ).join('');
    renderTabla(['Forma de Pago','Transacciones','Total','% del Total'], rows,
      `<tr><td><strong>TOTAL:</strong></td><td></td><td><strong>${UI.fmt(total)}</strong></td><td>100%</td></tr>`
    );
  };

  const init = () => {
    document.getElementById('btn-generar-reporte')?.addEventListener('click', generar);
    document.getElementById('btn-imprimir-reporte')?.addEventListener('click', () => window.print());

    document.querySelectorAll('.reportes-tabs .tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.reportes-tabs .tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        _tabActual = btn.dataset.tab;
        mostrarFiltros(_tabActual);

        // Ocultar canvas al cambiar tab
        const canv = document.getElementById('chart-reporte');
        if (canv) canv.style.display = 'none';
        const kpis = document.getElementById('reporte-kpis');
        if (kpis) kpis.innerHTML = '';
        const tbody = document.getElementById('reporte-tbody');
        if (tbody) tbody.innerHTML = '<tr><td class="text-center text-muted">Genere el reporte para ver resultados</td></tr>';
      });
    });
  };

  const onEnter = () => {
    cargarFiltros();
    mostrarFiltros(_tabActual);
  };

  return { init, onEnter };
})();
