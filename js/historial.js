/**
 * historial.js — Historial de Pagos con filtros, búsqueda y paginación
 */
const Historial = (() => {
  let _datos = [];
  let _filtrados = [];
  let _pagina = 1;
  let _sortCol = 'fecha';
  let _sortDir = 'desc';
  const PAGE_SIZE = 20;

  const filtrar = () => {
    const q      = (document.getElementById('hist-search')?.value || '').toLowerCase().trim();
    const desde  = document.getElementById('hist-fecha-desde')?.value || '';
    const hasta  = document.getElementById('hist-fecha-hasta')?.value || '';
    const estado = document.getElementById('hist-filter-estado')?.value || '';
    const forma  = document.getElementById('hist-filter-forma')?.value || '';

    _filtrados = _datos.filter(p => {
      const matchQ = !q ||
        String(p.numeroRecibo).includes(q) ||
        p.clienteNombre.toLowerCase().includes(q) ||
        (p.polizaId || '').toLowerCase().includes(q) ||
        (p.concepto || '').toLowerCase().includes(q);
      const matchDesde  = !desde || p.fecha >= desde;
      const matchHasta  = !hasta || p.fecha <= hasta;
      const matchEstado = !estado || p.estado === estado;
      const matchForma  = !forma  || p.formaPago === forma;
      return matchQ && matchDesde && matchHasta && matchEstado && matchForma;
    });

    // Ordenar
    _filtrados.sort((a, b) => {
      let va = a[_sortCol], vb = b[_sortCol];
      if (_sortCol === 'total' || _sortCol === 'recibo') { va = parseFloat(va)||0; vb = parseFloat(vb)||0; }
      else { va = String(va||'').toLowerCase(); vb = String(vb||'').toLowerCase(); }
      const r = typeof va === 'number' ? va - vb : va.localeCompare(vb);
      return _sortDir === 'asc' ? r : -r;
    });

    _pagina = 1;
    renderTabla();
  };

  const renderTabla = () => {
    const tbody = document.getElementById('historial-tbody');
    const countEl = document.getElementById('hist-count-label');
    if (!tbody) return;

    const { data, page, pages, total } = UI.paginate(_filtrados, _pagina, PAGE_SIZE);
    _pagina = page;
    if (countEl) countEl.textContent = `${total} registros encontrados`;

    if (!data.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="text-center text-muted">No se encontraron registros</td></tr>';
      UI.renderPagination('historial-pagination', { page, pages, total }, (p) => { _pagina = p; renderTabla(); });
      return;
    }

    tbody.innerHTML = data.map(p => `
      <tr>
        <td><strong>REC-${p.numeroRecibo}</strong></td>
        <td>${UI.fmtDate(p.fecha)}</td>
        <td>${p.clienteNombre}</td>
        <td>${p.polizaId}</td>
        <td>${p.concepto}</td>
        <td>${UI.badgeForma(p.formaPago)}</td>
        <td class="font-bold">${UI.fmt(p.total)}</td>
        <td>${UI.badgeEstado(p.estado)}</td>
        <td>
          <button class="btn btn-sm btn-outline btn-ver-recibo" data-id="${p.id}" title="Ver recibo">&#128203;</button>
          ${p.estado === 'Pagado'
            ? `<button class="btn btn-sm btn-danger btn-anular" data-id="${p.id}" title="Anular">&#128683;</button>`
            : `<span class="text-muted" style="font-size:.7rem">Anulado</span>`}
        </td>
      </tr>
    `).join('');

    // Acciones
    tbody.querySelectorAll('.btn-ver-recibo').forEach(btn => {
      btn.addEventListener('click', () => {
        const pago = _datos.find(p => p.id === btn.dataset.id);
        if (pago) { Recibo.cargarPago(pago); App.navigate('recibo'); }
      });
    });
    tbody.querySelectorAll('.btn-anular').forEach(btn => {
      btn.addEventListener('click', () => {
        Anulacion.iniciarAnulacion(btn.dataset.id);
        App.navigate('anulacion');
      });
    });

    UI.renderPagination('historial-pagination', { page, pages, total }, (p) => { _pagina = p; renderTabla(); });
  };

  const exportarCSV = () => {
    const headers = ['Recibo','Fecha','Cliente','Cédula','Póliza','Concepto','Forma Pago','Prima','Recargos','Descuento','ITBMS','Total','Estado'];
    const rows = _filtrados.map(p => [
      `REC-${p.numeroRecibo}`, p.fecha, p.clienteNombre, p.clienteCedula,
      p.polizaId, p.concepto, p.formaPago,
      p.prima, p.recargos, p.descuento, p.itbms, p.total, p.estado,
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `historial_${new Date().toISOString().split('T')[0]}.csv`;
    a.click(); URL.revokeObjectURL(url);
    UI.toast('Exportación CSV completada.', 'success');
  };

  const init = () => {
    document.getElementById('hist-buscar-btn')?.addEventListener('click', filtrar);
    document.getElementById('hist-search')?.addEventListener('input', filtrar);
    document.getElementById('hist-limpiar-btn')?.addEventListener('click', () => {
      ['hist-search','hist-fecha-desde','hist-fecha-hasta'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = '';
      });
      ['hist-filter-estado','hist-filter-forma'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = '';
      });
      filtrar();
    });
    document.getElementById('hist-export-btn')?.addEventListener('click', exportarCSV);
    UI.makeSortable('historial-table', (col, dir) => {
      _sortCol = col; _sortDir = dir; filtrar();
    });
  };

  const onEnter = () => {
    _datos = Storage.getPagos();
    filtrar();
  };

  return { init, onEnter };
})();
