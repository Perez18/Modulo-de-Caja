/**
 * pagos.js — Registro de Pagos
 * Formulario completo con cálculo automático y guardado en LocalStorage.
 */
const Pagos = (() => {
  let _clienteActual = null;

  /** Generar número de recibo y mostrarlo */
  const setNumRecibo = () => {
    const n = Storage.getUltimoRecibo() + 1;
    const el = document.getElementById('pago-num-recibo');
    if (el) el.textContent = `REC-${n}`;
  };

  /** Calcular montos automáticamente */
  const calcular = () => {
    const prima     = parseFloat(document.getElementById('pago-prima')?.value) || 0;
    const recargos  = parseFloat(document.getElementById('pago-recargos')?.value) || 0;
    const descuento = parseFloat(document.getElementById('pago-descuento')?.value) || 0;
    const config    = Storage.getConfig();
    const tasaItbms = (parseFloat(config.itbms) || 7) / 100;

    const subtotal = parseFloat((prima + recargos - descuento).toFixed(2));
    const itbms    = parseFloat((Math.max(0, subtotal) * tasaItbms).toFixed(2));
    const total    = parseFloat((Math.max(0, subtotal) + itbms).toFixed(2));

    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = UI.fmt(v); };
    set('calc-subtotal', subtotal);
    set('calc-itbms', itbms);
    set('calc-total', total);

    return { prima, recargos, descuento, subtotal, itbms, total };
  };

  /** Cargar pólizas del cliente seleccionado */
  const cargarPolizas = (clienteId) => {
    const polizas = Storage.getPolizas().filter(p => p.clienteId === clienteId);
    const sel = document.getElementById('pago-poliza');
    if (!sel) return;
    sel.innerHTML = '<option value="">-- Seleccione póliza --</option>' +
      polizas.map(p => `<option value="${p.id}" data-ramo="${p.ramo}" data-prima="${p.prima}">${p.id} — ${p.ramo} (${p.estado})</option>`).join('');

    sel.addEventListener('change', () => {
      const opt = sel.options[sel.selectedIndex];
      const ramo = opt.dataset.ramo || '';
      const prima = parseFloat(opt.dataset.prima) || 0;
      const ramoEl = document.getElementById('pago-ramo');
      const primaEl = document.getElementById('pago-prima');
      if (ramoEl)  ramoEl.value = ramo;
      if (primaEl) { primaEl.value = prima.toFixed(2); calcular(); }
    });
  };

  /** Cargar conceptos en el select */
  const cargarConceptos = () => {
    const conceptos = Storage.getConceptos().filter(c => c.activo !== false);
    const sel = document.getElementById('pago-concepto');
    if (!sel) return;
    sel.innerHTML = '<option value="">-- Seleccione concepto --</option>' +
      conceptos.map(c => `<option value="${c.nombre}">${c.nombre}</option>`).join('');
  };

  /** Precargar cliente (desde módulo clientes o modal) */
  const precargarCliente = ({ id, nombre, cedula, polizaId, ramo }) => {
    _clienteActual = { id, nombre, cedula };
    const set = (elId, v) => { const el = document.getElementById(elId); if (el) el.value = v; };
    set('pago-cliente', nombre);
    set('pago-cedula', cedula);
    set('pago-ramo', ramo !== '—' ? ramo : '');
    cargarPolizas(id);

    // Si viene con póliza, preseleccionar
    if (polizaId && polizaId !== '—') {
      setTimeout(() => {
        const sel = document.getElementById('pago-poliza');
        if (sel) {
          sel.value = polizaId;
          const evt = new Event('change');
          sel.dispatchEvent(evt);
        }
      }, 50);
    }
  };

  /** Limpiar formulario */
  const limpiar = () => {
    _clienteActual = null;
    const ids = ['pago-cliente','pago-cedula','pago-ramo','pago-periodo',
                  'pago-prima','pago-recargos','pago-descuento','pago-referencia','pago-observaciones'];
    ids.forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    const sel = document.getElementById('pago-poliza');
    if (sel) sel.innerHTML = '<option value="">-- Seleccione póliza --</option>';
    const conceptoSel = document.getElementById('pago-concepto');
    if (conceptoSel) conceptoSel.value = '';
    // Resetear radio a Efectivo
    const radio = document.querySelector('input[name="forma-pago"][value="Efectivo"]');
    if (radio) radio.checked = true;
    calcular();
    setNumRecibo();
  };

  /** Manejar submit del formulario */
  const handleSubmit = (e) => {
    e.preventDefault();

    // Verificar que la caja está abierta
    if (!Apertura.cajaEstaAbierta()) {
      UI.toast('Debe abrir la caja antes de registrar pagos.', 'error');
      return;
    }

    const sesion    = Storage.getSesion();
    const clienteEl = document.getElementById('pago-cliente');
    const polizaEl  = document.getElementById('pago-poliza');
    const conceptoEl= document.getElementById('pago-concepto');
    const periodoEl = document.getElementById('pago-periodo');
    const refEl     = document.getElementById('pago-referencia');
    const obsEl     = document.getElementById('pago-observaciones');
    const formaRdio = document.querySelector('input[name="forma-pago"]:checked');

    if (!_clienteActual) {
      UI.toast('Seleccione un cliente.', 'warning'); return;
    }
    if (!polizaEl?.value) {
      UI.toast('Seleccione una póliza.', 'warning'); return;
    }
    if (!conceptoEl?.value) {
      UI.toast('Seleccione un concepto.', 'warning'); return;
    }
    const prima = parseFloat(document.getElementById('pago-prima')?.value) || 0;
    if (prima <= 0) {
      UI.toast('Ingrese un monto de prima válido.', 'warning'); return;
    }

    const { recargos, descuento, subtotal, itbms, total } = calcular();
    const forma = formaRdio?.value || 'Efectivo';
    const polizaId = polizaEl.value;
    const poliza = Storage.getPolizas().find(p => p.id === polizaId);
    const now = new Date();
    const numeroRecibo = Storage.nextRecibo();

    const pago = {
      id: `PAG-${Date.now()}`,
      numeroRecibo,
      polizaId,
      clienteId: _clienteActual.id,
      clienteNombre: _clienteActual.nombre,
      clienteCedula: _clienteActual.cedula,
      ramo: poliza?.ramo || document.getElementById('pago-ramo')?.value || '—',
      cajeroId: sesion.cajeroId,
      cajeroNombre: sesion.cajeroNombre,
      sucursalId: sesion.sucursalId,
      sucursalNombre: sesion.sucursalNombre,
      concepto: conceptoEl.value,
      periodo: periodoEl?.value || '',
      prima, recargos, descuento, subtotal, itbms, total,
      formaPago: forma,
      referencia: refEl?.value || '',
      observaciones: obsEl?.value || '',
      fecha: now.toISOString().split('T')[0],
      hora: now.toLocaleTimeString('es-PA'),
      estado: 'Pagado',
      anulacion: null,
    };

    Storage.addPago(pago);
    UI.toast(`Recibo REC-${numeroRecibo} registrado por ${UI.fmt(total)}`, 'success', 'Pago Registrado');

    // Ir a recibo para imprimir
    Recibo.cargarPago(pago);
    limpiar();
    App.navigate('recibo');
  };

  const init = () => {
    const form = document.getElementById('form-pago');
    if (form) form.addEventListener('submit', handleSubmit);

    // Calcular al cambiar montos
    document.querySelectorAll('.calc-input').forEach(el => {
      el.addEventListener('input', calcular);
    });

    // Botón buscar cliente
    const btnBuscar = document.getElementById('btn-buscar-cliente');
    if (btnBuscar) btnBuscar.addEventListener('click', () => Clientes.abrirModal());

    // Botón limpiar
    const btnLimpiar = document.getElementById('btn-limpiar-pago');
    if (btnLimpiar) btnLimpiar.addEventListener('click', limpiar);
  };

  const onEnter = () => {
    cargarConceptos();
    setNumRecibo();
    calcular();

    // Si no hay caja abierta, avisar
    if (!Apertura.cajaEstaAbierta()) {
      UI.toast('Abra la caja antes de registrar pagos.', 'warning');
    }
  };

  return { init, onEnter, precargarCliente, limpiar };
})();
