/**
 * anulacion.js — Módulo de Anulación de Recibos
 */
const Anulacion = (() => {
  let _pagoSeleccionado = null;

  const buscar = () => {
    const q = (document.getElementById('anulacion-search')?.value || '').toLowerCase().trim();
    const pagos = Storage.getPagos().filter(p => {
      return !q ||
        String(p.numeroRecibo).includes(q) ||
        p.clienteNombre.toLowerCase().includes(q) ||
        (p.polizaId || '').toLowerCase().includes(q);
    }).slice(0, 50);

    const tbody = document.getElementById('anulacion-tbody');
    if (!tbody) return;
    if (!pagos.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No se encontraron recibos</td></tr>';
      return;
    }
    tbody.innerHTML = pagos.map(p => `
      <tr>
        <td><strong>REC-${p.numeroRecibo}</strong></td>
        <td>${UI.fmtDate(p.fecha)}</td>
        <td>${p.clienteNombre}</td>
        <td>${p.polizaId}</td>
        <td>${UI.fmt(p.total)}</td>
        <td>${UI.badgeEstado(p.estado)}</td>
        <td>
          ${p.estado === 'Pagado'
            ? `<button class="btn btn-sm btn-danger btn-iniciar-anulacion" data-id="${p.id}">Anular</button>`
            : `<span class="text-muted" style="font-size:.75rem">Ya anulado</span>`}
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.btn-iniciar-anulacion').forEach(btn => {
      btn.addEventListener('click', () => iniciarAnulacion(btn.dataset.id));
    });
  };

  const iniciarAnulacion = (pagoId) => {
    const pago = Storage.getPagos().find(p => p.id === pagoId);
    if (!pago) { UI.toast('Pago no encontrado.', 'error'); return; }
    if (pago.estado === 'Anulado') { UI.toast('Este recibo ya fue anulado.', 'warning'); return; }

    _pagoSeleccionado = pago;

    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('anulacion-num-recibo', `REC-${pago.numeroRecibo}`);
    set('an-cliente', pago.clienteNombre);
    set('an-poliza', pago.polizaId);
    set('an-total', UI.fmt(pago.total));
    set('an-fecha', UI.fmtDate(pago.fecha));

    // Poblar select de usuarios autorizantes
    const usuarios = Storage.getUsuarios().filter(u => u.activo && (u.perfil === 'Administrador' || u.perfil === 'Supervisor'));
    const sel = document.getElementById('an-usuario');
    if (sel) {
      sel.innerHTML = '<option value="">-- Seleccionar --</option>' +
        usuarios.map(u => `<option value="${u.usuario}">${u.nombre} (${u.perfil})</option>`).join('');
    }

    // Limpiar campos
    const motiSel = document.getElementById('an-motivo-sel');
    const motiDet = document.getElementById('an-motivo-detalle');
    if (motiSel) motiSel.value = '';
    if (motiDet) motiDet.value = '';

    // Mostrar formulario
    const wrap = document.getElementById('form-anulacion-wrap');
    if (wrap) wrap.style.display = 'block';

    // Scroll al formulario
    wrap?.scrollIntoView({ behavior: 'smooth' });
  };

  const confirmarAnulacion = async () => {
    if (!_pagoSeleccionado) return;

    const motivo = document.getElementById('an-motivo-sel')?.value;
    const detalle = document.getElementById('an-motivo-detalle')?.value;
    const usuario = document.getElementById('an-usuario')?.value;

    if (!motivo) { UI.toast('Seleccione un motivo de anulación.', 'warning'); return; }
    if (!usuario) { UI.toast('Seleccione el usuario autorizante.', 'warning'); return; }

    const ok = await UI.modal({
      title: 'Confirmar Anulación',
      body: `
        <div class="alert alert-warning">⚠️ ¿Está seguro que desea anular el recibo <strong>REC-${_pagoSeleccionado.numeroRecibo}</strong> por <strong>${UI.fmt(_pagoSeleccionado.total)}</strong>?</div>
        <p style="margin-top:.75rem;font-size:.875rem;color:var(--text-secondary)">Esta acción no se puede deshacer.</p>
      `,
      confirmText: 'Sí, Anular',
      cancelText: 'Cancelar',
      type: 'danger',
    });

    if (!ok) return;

    const now = new Date();
    Storage.updatePago(_pagoSeleccionado.id, {
      estado: 'Anulado',
      anulacion: {
        motivo,
        detalle,
        usuario,
        fecha: now.toISOString().split('T')[0],
        hora: now.toLocaleTimeString('es-PA'),
      },
    });

    UI.toast(`Recibo REC-${_pagoSeleccionado.numeroRecibo} anulado correctamente.`, 'success', 'Anulación Exitosa');
    _pagoSeleccionado = null;

    // Ocultar formulario y recargar
    const wrap = document.getElementById('form-anulacion-wrap');
    if (wrap) wrap.style.display = 'none';
    cargarLog();
    buscar();
    Dashboard.actualizarKPIs();
  };

  const cargarLog = () => {
    const tbody = document.getElementById('anulacion-log-tbody');
    if (!tbody) return;
    const anulados = Storage.getPagos().filter(p => p.estado === 'Anulado');
    if (!anulados.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">Sin anulaciones</td></tr>';
      return;
    }
    tbody.innerHTML = anulados.slice(0, 30).map(p => `
      <tr>
        <td><strong>REC-${p.numeroRecibo}</strong></td>
        <td>${p.clienteNombre}</td>
        <td class="text-danger">${UI.fmt(p.total)}</td>
        <td>${p.anulacion?.motivo || '—'}</td>
        <td>${p.anulacion?.usuario || '—'}</td>
        <td>${UI.fmtDate(p.anulacion?.fecha)} ${p.anulacion?.hora || ''}</td>
      </tr>
    `).join('');
  };

  const init = () => {
    document.getElementById('btn-buscar-anulacion')?.addEventListener('click', buscar);
    document.getElementById('anulacion-search')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') buscar();
    });
    document.getElementById('btn-confirmar-anulacion')?.addEventListener('click', confirmarAnulacion);
    document.getElementById('btn-cancelar-anulacion')?.addEventListener('click', () => {
      _pagoSeleccionado = null;
      const wrap = document.getElementById('form-anulacion-wrap');
      if (wrap) wrap.style.display = 'none';
    });
  };

  const onEnter = () => {
    cargarLog();
    buscar();
  };

  return { init, onEnter, iniciarAnulacion };
})();
