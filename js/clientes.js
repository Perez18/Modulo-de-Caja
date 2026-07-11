/**
 * clientes.js — Consulta de Clientes con búsqueda en tiempo real, filtros y paginación
 */
const Clientes = (() => {
  let _datos = [];
  let _filtrados = [];
  let _pagina = 1;
  let _sortCol = 'nombre';
  let _sortDir = 'asc';
  const PAGE_SIZE = 15;

  /** Combinar clientes con sus pólizas para mostrar en tabla */
  const preparar = () => {
    const clientes = Storage.getClientes();
    const polizas  = Storage.getPolizas();
    _datos = [];
    clientes.forEach(c => {
      const pols = polizas.filter(p => p.clienteId === c.id);
      if (!pols.length) {
        _datos.push({ ...c, polizaId: '—', ramo: '—', estado: 'Sin póliza' });
      } else {
        pols.forEach(p => {
          _datos.push({ ...c, polizaId: p.id, ramo: p.ramo, estado: p.estado, primaBase: p.prima });
        });
      }
    });
  };

  /** Poblar opciones de ramo */
  const cargarRamos = () => {
    const ramos = [...new Set(Storage.getPolizas().map(p => p.ramo))].sort();
    const sel = document.getElementById('clientes-filter-ramo');
    if (!sel) return;
    sel.innerHTML = '<option value="">Todos los ramos</option>' +
      ramos.map(r => `<option value="${r}">${r}</option>`).join('');
  };

  /** Aplicar filtros y búsqueda */
  const filtrar = () => {
    const q     = (document.getElementById('clientes-search')?.value || '').toLowerCase().trim();
    const ramo  = document.getElementById('clientes-filter-ramo')?.value || '';
    const estado= document.getElementById('clientes-filter-estado')?.value || '';

    _filtrados = _datos.filter(r => {
      const matchQ = !q ||
        r.nombre.toLowerCase().includes(q) ||
        r.cedula.toLowerCase().includes(q) ||
        r.polizaId.toLowerCase().includes(q) ||
        r.ramo.toLowerCase().includes(q);
      const matchRamo   = !ramo   || r.ramo   === ramo;
      const matchEstado = !estado || r.estado === estado;
      return matchQ && matchRamo && matchEstado;
    });

    // Ordenar
    _filtrados.sort((a, b) => {
      const va = (a[_sortCol] || '').toString().toLowerCase();
      const vb = (b[_sortCol] || '').toString().toLowerCase();
      return _sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
    });

    _pagina = 1;
    renderTabla();
  };

  /** Renderizar tabla con paginación */
  const renderTabla = () => {
    const tbody = document.getElementById('clientes-tbody');
    if (!tbody) return;

    const { data, page, pages, total } = UI.paginate(_filtrados, _pagina, PAGE_SIZE);
    _pagina = page;

    if (!data.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No se encontraron resultados</td></tr>';
      UI.renderPagination('clientes-pagination', { page, pages, total }, (p) => { _pagina = p; renderTabla(); });
      return;
    }

    tbody.innerHTML = data.map(r => `
      <tr>
        <td>${r.nombre}</td>
        <td>${r.cedula}</td>
        <td>${r.polizaId}</td>
        <td>${r.ramo}</td>
        <td>${UI.badgeEstado(r.estado)}</td>
        <td>
          <button class="btn btn-sm btn-primary btn-sel-cliente"
            data-id="${r.id}"
            data-nombre="${r.nombre}"
            data-cedula="${r.cedula}"
            data-poliza="${r.polizaId}"
            data-ramo="${r.ramo}">
            Seleccionar
          </button>
        </td>
      </tr>
    `).join('');

    // Botones seleccionar → van a pagos
    tbody.querySelectorAll('.btn-sel-cliente').forEach(btn => {
      btn.addEventListener('click', () => {
        Pagos.precargarCliente({
          id: btn.dataset.id,
          nombre: btn.dataset.nombre,
          cedula: btn.dataset.cedula,
          polizaId: btn.dataset.poliza,
          ramo: btn.dataset.ramo,
        });
        App.navigate('pagos');
      });
    });

    UI.renderPagination('clientes-pagination', { page, pages, total }, (p) => { _pagina = p; renderTabla(); });
  };

  /** Tabla en modal de selección (para pagos) */
  const renderModalTabla = (query = '') => {
    const q = query.toLowerCase().trim();
    const polizas  = Storage.getPolizas();
    const clientes = Storage.getClientes();
    const rows = [];
    clientes.forEach(c => {
      const pols = polizas.filter(p => p.clienteId === c.id);
      if (!pols.length) {
        rows.push({ ...c, polizaId: '—', ramo: '—', estado: '—' });
      } else {
        pols.forEach(p => {
          rows.push({ ...c, polizaId: p.id, ramo: p.ramo, estado: p.estado });
        });
      }
    });
    const filtrados = rows.filter(r =>
      !q ||
      r.nombre.toLowerCase().includes(q) ||
      r.cedula.toLowerCase().includes(q) ||
      r.polizaId.toLowerCase().includes(q)
    ).slice(0, 50);

    const tbody = document.getElementById('modal-clientes-tbody');
    if (!tbody) return;

    if (!filtrados.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">Sin resultados</td></tr>';
      return;
    }

    tbody.innerHTML = filtrados.map(r => `
      <tr>
        <td>${r.nombre}</td>
        <td>${r.cedula}</td>
        <td>${r.polizaId}</td>
        <td>${r.ramo}</td>
        <td>${UI.badgeEstado(r.estado)}</td>
        <td>
          <button class="btn btn-sm btn-primary btn-modal-sel"
            data-id="${r.id}"
            data-nombre="${r.nombre}"
            data-cedula="${r.cedula}"
            data-poliza="${r.polizaId}"
            data-ramo="${r.ramo}">
            Seleccionar
          </button>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.btn-modal-sel').forEach(btn => {
      btn.addEventListener('click', () => {
        Pagos.precargarCliente({
          id: btn.dataset.id,
          nombre: btn.dataset.nombre,
          cedula: btn.dataset.cedula,
          polizaId: btn.dataset.poliza,
          ramo: btn.dataset.ramo,
        });
        document.getElementById('modal-clientes-pago').classList.add('hidden');
      });
    });
  };

  const init = () => {
    // Búsqueda en tiempo real
    const search = document.getElementById('clientes-search');
    if (search) search.addEventListener('input', filtrar);

    const ramoSel   = document.getElementById('clientes-filter-ramo');
    const estadoSel = document.getElementById('clientes-filter-estado');
    if (ramoSel)   ramoSel.addEventListener('change', filtrar);
    if (estadoSel) estadoSel.addEventListener('change', filtrar);

    // Sortable
    UI.makeSortable('clientes-table', (col, dir) => {
      _sortCol = col; _sortDir = dir; filtrar();
    });

    // Modal de clientes (para pagos)
    const modalSearch = document.getElementById('modal-clientes-search');
    if (modalSearch) modalSearch.addEventListener('input', (e) => renderModalTabla(e.target.value));

    const closeModal = document.getElementById('modal-clientes-close');
    if (closeModal) closeModal.addEventListener('click', () => {
      document.getElementById('modal-clientes-pago').classList.add('hidden');
    });
    const modalOverlay = document.getElementById('modal-clientes-pago');
    if (modalOverlay) modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) modalOverlay.classList.add('hidden');
    });
  };

  const onEnter = () => {
    preparar();
    cargarRamos();
    filtrar();
  };

  const abrirModal = () => {
    const modal = document.getElementById('modal-clientes-pago');
    if (modal) {
      modal.classList.remove('hidden');
      const search = document.getElementById('modal-clientes-search');
      if (search) { search.value = ''; search.focus(); }
      renderModalTabla('');
    }
  };

  return { init, onEnter, abrirModal, renderModalTabla };
})();
