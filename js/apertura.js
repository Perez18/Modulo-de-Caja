/**
 * apertura.js — Módulo de Apertura de Caja
 * Controla la apertura de sesión de caja, valida duplicados y muestra historial.
 */
const Apertura = (() => {

  /** Poblar selects de cajero y sucursal */
  const cargarSelects = () => {
    const cajeros    = Storage.getCajeros().filter(c => c.activo);
    const sucursales = Storage.getSucursales().filter(s => s.activo);

    const selCajero = document.getElementById('ap-cajero');
    const selSuc    = document.getElementById('ap-sucursal');
    if (!selCajero || !selSuc) return;

    selCajero.innerHTML = '<option value="">-- Seleccionar Cajero --</option>' +
      cajeros.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
    selSuc.innerHTML = '<option value="">-- Seleccionar Sucursal --</option>' +
      sucursales.map(s => `<option value="${s.id}">${s.nombre}</option>`).join('');
  };

  /** Establecer fecha y hora actuales */
  const setDateTime = () => {
    const now = new Date();
    const fecha = document.getElementById('ap-fecha');
    const hora  = document.getElementById('ap-hora');
    if (fecha) fecha.value = now.toISOString().split('T')[0];
    if (hora)  hora.value  = now.toLocaleTimeString('es-PA');
  };

  /** Verificar si la caja ya está abierta (sesión activa) */
  const cajaEstaAbierta = () => {
    const sesion = Storage.getSesion();
    return sesion && sesion.estado === 'Abierta';
  };

  /** Mostrar banner de estado */
  const mostrarBanner = () => {
    const sesion = Storage.getSesion();
    const banner = document.getElementById('apertura-status-banner');
    if (!banner) return;

    if (sesion && sesion.estado === 'Abierta') {
      banner.className = 'apertura-status-banner open';
      banner.style.display = 'block';
      banner.innerHTML = `
        <strong>✅ Caja Abierta</strong> — Cajero: <strong>${sesion.cajeroNombre}</strong>
        | Sucursal: <strong>${sesion.sucursalNombre}</strong>
        | Apertura: <strong>${sesion.hora}</strong>
        | Saldo inicial: <strong>${UI.fmt(sesion.saldoInicial)}</strong>
      `;
    } else {
      banner.style.display = 'none';
    }
  };

  /** Cargar historial de aperturas */
  const cargarHistorial = () => {
    const aperturas = Storage.getAperturas();
    const tbody = document.getElementById('apertura-historial-tbody');
    if (!tbody) return;

    if (!aperturas.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Sin historial</td></tr>';
      return;
    }

    tbody.innerHTML = aperturas.slice(0, 20).map(a => `
      <tr>
        <td>${UI.fmtDate(a.fecha)}</td>
        <td>${a.cajeroNombre}</td>
        <td>${a.sucursalNombre}</td>
        <td>${UI.fmt(a.saldoInicial)}</td>
        <td>${UI.badgeEstado(a.estado)}</td>
        <td>${a.hora || '—'}</td>
        <td>${a.horaCierre || '—'}</td>
      </tr>
    `).join('');
  };

  /** Manejar submit del formulario de apertura */
  const handleSubmit = (e) => {
    e.preventDefault();
    if (cajaEstaAbierta()) {
      UI.toast('La caja ya está abierta. Cierre la sesión actual primero.', 'warning');
      return;
    }

    const cajeroId   = document.getElementById('ap-cajero').value;
    const sucursalId = document.getElementById('ap-sucursal').value;
    const saldo      = parseFloat(document.getElementById('ap-saldo').value);
    const obs        = document.getElementById('ap-obs').value;
    const fecha      = document.getElementById('ap-fecha').value;
    const hora       = document.getElementById('ap-hora').value;

    if (!cajeroId || !sucursalId) {
      UI.toast('Seleccione cajero y sucursal.', 'warning');
      return;
    }
    if (isNaN(saldo) || saldo < 0) {
      UI.toast('Ingrese un saldo inicial válido (mayor o igual a 0).', 'warning');
      return;
    }

    const cajero   = Storage.getCajeros().find(c => c.id === cajeroId);
    const sucursal = Storage.getSucursales().find(s => s.id === sucursalId);

    // Verificar que no hay ya una apertura de hoy sin cerrar para este cajero/sucursal
    const aperturas = Storage.getAperturas();
    const yaAbierta = aperturas.find(a =>
      a.fecha === fecha && a.cajeroId === cajeroId && a.sucursalId === sucursalId && a.estado === 'Abierta'
    );
    if (yaAbierta) {
      UI.toast('Ya existe una apertura de caja activa para este cajero y sucursal hoy.', 'error');
      return;
    }

    const sesion = {
      id: `AP-${Date.now()}`,
      cajeroId,
      cajeroNombre: cajero.nombre,
      sucursalId,
      sucursalNombre: sucursal.nombre,
      saldoInicial: saldo,
      fecha,
      hora,
      observaciones: obs,
      estado: 'Abierta',
      horaCierre: null,
    };

    Storage.setSesion(sesion);
    Storage.addApertura({ ...sesion });

    UI.toast(`Caja abierta correctamente. Cajero: ${cajero.nombre}`, 'success', 'Apertura Exitosa');
    mostrarBanner();
    cargarHistorial();

    // Actualizar UI global
    App.actualizarEstadoCaja();
    App.navigate('dashboard');
  };

  /** Inicializar el módulo */
  const init = () => {
    const form = document.getElementById('form-apertura');
    if (form) form.addEventListener('submit', handleSubmit);
  };

  /** Llamado cuando se entra a esta sección */
  const onEnter = () => {
    cargarSelects();
    setDateTime();
    mostrarBanner();
    cargarHistorial();
  };

  return { init, onEnter, cajaEstaAbierta };
})();
