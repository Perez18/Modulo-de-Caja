/**
 * cierre.js — Módulo de Cierre de Caja
 */
const Cierre = (() => {

  const getPagosSesion = () => {
    const sesion = Storage.getSesion();
    if (!sesion) return [];
    return Storage.getPagos().filter(p => p.fecha === sesion.fecha && p.cajeroId === sesion.cajeroId);
  };

  const actualizarResumen = () => {
    const sesion = Storage.getSesion();
    const avisoEl = document.getElementById('cierre-aviso');
    const cardEl  = document.getElementById('cierre-resumen-card');

    if (!sesion) {
      if (avisoEl) { avisoEl.style.display = 'block'; avisoEl.textContent = '⚠️ No hay caja abierta. Realice la apertura primero.'; }
      if (cardEl) cardEl.style.opacity = '0.5';
      return;
    }

    if (avisoEl) avisoEl.style.display = 'none';
    if (cardEl) cardEl.style.opacity = '1';

    const pagos    = getPagosSesion();
    const activos  = pagos.filter(p => p.estado === 'Pagado');
    const anulados = pagos.filter(p => p.estado === 'Anulado');
    const totalCobrado = activos.reduce((a, p) => a + p.total, 0);
    const saldoFinal   = sesion.saldoInicial + totalCobrado;

    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('cierre-cajero', sesion.cajeroNombre);
    set('cierre-sucursal', sesion.sucursalNombre);
    set('cierre-apertura', `${UI.fmtDate(sesion.fecha)} ${sesion.hora}`);
    set('cierre-saldo-ini', UI.fmt(sesion.saldoInicial));
    set('cierre-total-cobrado', UI.fmt(totalCobrado));
    set('cierre-transacciones', activos.length);
    set('cierre-anulaciones', anulados.length);
    set('cierre-saldo-final', UI.fmt(saldoFinal));
  };

  const cargarHistorial = () => {
    const cierres = Storage.getCierres();
    const tbody = document.getElementById('cierre-historial-tbody');
    if (!tbody) return;
    if (!cierres.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Sin historial de cierres</td></tr>';
      return;
    }
    tbody.innerHTML = cierres.slice(0, 20).map(c => `
      <tr>
        <td>${UI.fmtDate(c.fecha)}</td>
        <td>${c.cajeroNombre}</td>
        <td>${c.sucursalNombre}</td>
        <td class="text-success font-bold">${UI.fmt(c.totalCobrado)}</td>
        <td>${c.totalTransacciones}</td>
        <td class="text-primary font-bold">${UI.fmt(c.saldoFinal)}</td>
        <td>${c.horaCierre}</td>
      </tr>
    `).join('');
  };

  const cerrarCaja = async () => {
    const sesion = Storage.getSesion();
    if (!sesion) { UI.toast('No hay caja abierta.', 'error'); return; }

    const obs = document.getElementById('cierre-observaciones')?.value || '';
    const pagos    = getPagosSesion();
    const activos  = pagos.filter(p => p.estado === 'Pagado');
    const anulados = pagos.filter(p => p.estado === 'Anulado');
    const totalCobrado = activos.reduce((a, p) => a + p.total, 0);
    const saldoFinal   = sesion.saldoInicial + totalCobrado;

    const ok = await UI.modal({
      title: 'Confirmar Cierre de Caja',
      body: `
        <div class="cierre-resumen-grid" style="display:grid;gap:.5rem">
          <div class="alert alert-warning">⚠️ Esta acción cerrará la sesión de caja del día.</div>
          <div style="display:flex;justify-content:space-between;padding:.5rem 0;border-bottom:1px solid var(--border)">
            <span>Total Cobrado:</span><strong class="text-success">${UI.fmt(totalCobrado)}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;padding:.5rem 0;border-bottom:1px solid var(--border)">
            <span>Transacciones:</span><strong>${activos.length}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;padding:.5rem 0">
            <span>Saldo Final:</span><strong class="text-primary">${UI.fmt(saldoFinal)}</strong>
          </div>
        </div>
      `,
      confirmText: 'Cerrar Caja',
      cancelText: 'Cancelar',
      type: 'danger',
    });

    if (!ok) return;

    const now = new Date();
    const horaCierre = now.toLocaleTimeString('es-PA');

    // Actualizar apertura
    Storage.updateApertura(sesion.id, { estado: 'Cerrada', horaCierre });

    // Registrar cierre
    Storage.addCierre({
      id: `CIE-${Date.now()}`,
      sesionId: sesion.id,
      cajeroId: sesion.cajeroId,
      cajeroNombre: sesion.cajeroNombre,
      sucursalId: sesion.sucursalId,
      sucursalNombre: sesion.sucursalNombre,
      fecha: sesion.fecha,
      horaCierre,
      saldoInicial: sesion.saldoInicial,
      totalCobrado,
      totalTransacciones: activos.length,
      totalAnulaciones: anulados.length,
      saldoFinal,
      observaciones: obs,
    });

    // Limpiar sesión
    Storage.clearSesion();

    UI.toast(`Caja cerrada exitosamente. Total cobrado: ${UI.fmt(totalCobrado)}`, 'success', 'Cierre de Caja');
    App.actualizarEstadoCaja();
    cargarHistorial();
    actualizarResumen();
    App.navigate('dashboard');
  };

  const init = () => {
    document.getElementById('btn-cerrar-caja')?.addEventListener('click', cerrarCaja);
  };

  const onEnter = () => {
    actualizarResumen();
    cargarHistorial();
  };

  return { init, onEnter };
})();
