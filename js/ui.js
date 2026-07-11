/**
 * ui.js — Utilidades de interfaz de usuario
 * Toasts, modales, loader, formateo, paginación.
 */
const UI = (() => {
  /* ---- Formato de moneda ---- */
  const fmt = (n) => {
    const num = parseFloat(n) || 0;
    return `$${num.toLocaleString('es-PA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  /* ---- Formato de fecha ---- */
  const fmtDate = (isoStr) => {
    if (!isoStr) return '—';
    const [y, m, d] = isoStr.split('-');
    return `${d}/${m}/${y}`;
  };

  /* ---- Badge de estado ---- */
  const badgeEstado = (estado) => {
    const map = {
      'Pagado':     'badge-success',
      'Anulado':    'badge-danger',
      'Activa':     'badge-success',
      'Vencida':    'badge-warning',
      'Suspendida': 'badge-danger',
      'Abierta':    'badge-info',
      'Cerrada':    'badge-gray',
    };
    return `<span class="badge ${map[estado] || 'badge-gray'}">${estado}</span>`;
  };

  /* ---- Badge de forma de pago ---- */
  const badgeForma = (forma) => {
    const icons = { Efectivo:'💵', Tarjeta:'💳', ACH:'🏦', Cheque:'📄', Transferencia:'⇌' };
    return `<span class="badge badge-info">${icons[forma] || ''} ${forma}</span>`;
  };

  /* ================================================================
     TOAST
  ================================================================ */
  const toast = (msg, tipo = 'info', titulo = '') => {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const icons = { success:'✅', error:'❌', warning:'⚠️', info:'ℹ️' };
    const titulos = { success:'Éxito', error:'Error', warning:'Atención', info:'Información' };

    const el = document.createElement('div');
    el.className = `toast ${tipo}`;
    el.innerHTML = `
      <span class="toast-icon">${icons[tipo] || icons.info}</span>
      <div class="toast-message">
        <div class="toast-title">${titulo || titulos[tipo]}</div>
        ${msg ? `<div class="toast-body">${msg}</div>` : ''}
      </div>
      <button class="toast-close" aria-label="Cerrar">×</button>
    `;

    container.appendChild(el);

    const close = () => {
      el.classList.add('hiding');
      el.addEventListener('animationend', () => el.remove(), { once: true });
    };

    el.querySelector('.toast-close').addEventListener('click', close);
    setTimeout(close, 4000);
  };

  /* ================================================================
     MODAL
  ================================================================ */
  let _modalResolve = null;

  const modal = ({ title = 'Confirmación', body = '', confirmText = 'Confirmar', cancelText = 'Cancelar', type = 'primary' } = {}) => {
    return new Promise((resolve) => {
      const overlay   = document.getElementById('modal-overlay');
      const titleEl   = document.getElementById('modal-title');
      const bodyEl    = document.getElementById('modal-body');
      const confirmBtn = document.getElementById('modal-confirm-btn');
      const cancelBtn  = document.getElementById('modal-cancel-btn');
      const closeBtn   = document.getElementById('modal-close-btn');

      titleEl.textContent = title;
      bodyEl.innerHTML    = body;
      confirmBtn.textContent = confirmText;
      cancelBtn.textContent  = cancelText;
      confirmBtn.className = `btn btn-${type}`;

      _modalResolve = resolve;
      overlay.classList.remove('hidden');

      const cleanup = (result) => {
        overlay.classList.add('hidden');
        _modalResolve = null;
        resolve(result);
      };

      confirmBtn.onclick = () => cleanup(true);
      cancelBtn.onclick  = () => cleanup(false);
      closeBtn.onclick   = () => cleanup(false);
      overlay.onclick    = (e) => { if (e.target === overlay) cleanup(false); };
    });
  };

  /* Alerta simple sin botón cancelar */
  const alert = ({ title = 'Aviso', body = '', confirmText = 'Aceptar' } = {}) => {
    const cancelBtn = document.getElementById('modal-cancel-btn');
    const orig = cancelBtn.style.display;
    cancelBtn.style.display = 'none';
    return modal({ title, body, confirmText, type: 'primary' }).finally(() => {
      cancelBtn.style.display = orig;
    });
  };

  /* ================================================================
     LOADER
  ================================================================ */
  const showLoader = () => {
    const el = document.getElementById('app-loader');
    if (el) el.classList.remove('hidden');
  };
  const hideLoader = () => {
    const el = document.getElementById('app-loader');
    if (el) el.classList.add('hidden');
  };

  /* ================================================================
     PAGINACIÓN
  ================================================================ */
  const paginate = (data, page, pageSize = 15) => {
    const total = data.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(Math.max(1, page), pages);
    const start = (safePage - 1) * pageSize;
    return {
      data: data.slice(start, start + pageSize),
      page: safePage,
      pages,
      total,
      start,
    };
  };

  /** Renderizar botones de paginación */
  const renderPagination = (containerId, { page, pages, total, pageSize }, onPage) => {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (pages <= 1) { el.innerHTML = `<span class="text-muted" style="font-size:.78rem">Total: ${total}</span>`; return; }
    const start = Math.max(1, page - 2);
    const end   = Math.min(pages, page + 2);
    let html = `<span class="text-muted" style="font-size:.78rem;margin-right:.5rem">Total: ${total}</span>`;
    if (page > 1) html += `<button class="page-btn" data-p="1">&laquo;</button><button class="page-btn" data-p="${page-1}">&lsaquo;</button>`;
    for (let i = start; i <= end; i++) {
      html += `<button class="page-btn ${i === page ? 'active' : ''}" data-p="${i}">${i}</button>`;
    }
    if (page < pages) html += `<button class="page-btn" data-p="${page+1}">&rsaquo;</button><button class="page-btn" data-p="${pages}">&raquo;</button>`;
    el.innerHTML = html;
    el.querySelectorAll('.page-btn').forEach(btn => {
      btn.addEventListener('click', () => onPage(parseInt(btn.dataset.p)));
    });
  };

  /* ================================================================
     SORTABLE TABLES
  ================================================================ */
  const makeSortable = (tableId, onSort) => {
    const table = document.getElementById(tableId);
    if (!table) return;
    let currentCol = null, currentDir = 'asc';
    table.querySelectorAll('th.sortable-col').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.dataset.sort;
        if (currentCol === col) {
          currentDir = currentDir === 'asc' ? 'desc' : 'asc';
        } else {
          currentCol = col; currentDir = 'asc';
        }
        table.querySelectorAll('th').forEach(t => t.classList.remove('sort-asc','sort-desc'));
        th.classList.add(currentDir === 'asc' ? 'sort-asc' : 'sort-desc');
        onSort(col, currentDir);
      });
    });
  };

  /* ================================================================
     RELOJ
  ================================================================ */
  const startClock = () => {
    const update = () => {
      const el = document.getElementById('navbar-clock');
      if (el) {
        const now = new Date();
        el.textContent = now.toLocaleTimeString('es-PA');
      }
    };
    update();
    setInterval(update, 1000);
  };

  /* ================================================================
     POPUP DE CONFIG ITEM (modal reutilizable para CRUD)
  ================================================================ */
  const configModal = (title, fieldsHtml) => {
    return new Promise((resolve) => {
      const overlay   = document.getElementById('modal-config-item');
      const titleEl   = document.getElementById('modal-config-title');
      const bodyEl    = document.getElementById('modal-config-body');
      const saveBtn   = document.getElementById('modal-config-save');
      const cancelBtn = document.getElementById('modal-config-cancel');
      const closeBtn  = document.getElementById('modal-config-close');

      titleEl.textContent = title;
      bodyEl.innerHTML    = fieldsHtml;
      overlay.classList.remove('hidden');

      const cleanup = (result) => {
        overlay.classList.add('hidden');
        resolve(result);
      };

      saveBtn.onclick   = () => cleanup(true);
      cancelBtn.onclick = () => cleanup(false);
      closeBtn.onclick  = () => cleanup(false);
      overlay.onclick   = (e) => { if (e.target === overlay) cleanup(false); };
    });
  };

  return {
    fmt, fmtDate, badgeEstado, badgeForma,
    toast, modal, alert,
    showLoader, hideLoader,
    paginate, renderPagination,
    makeSortable, startClock, configModal,
  };
})();
