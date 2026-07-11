/**
 * recibo.js — Generación e impresión del recibo
 * Muestra recibo imprimible con QR y código de barras simulados.
 */
const Recibo = (() => {
  let _pagoActual = null;
  let _indexActual = 0;

  /** Poblar el selector de recibos */
  const cargarSelector = () => {
    const pagos = Storage.getPagos();
    const sel = document.getElementById('recibo-selector');
    if (!sel) return;
    sel.innerHTML = '<option value="">-- Seleccionar Recibo --</option>' +
      pagos.map((p, i) => `<option value="${i}" ${i === _indexActual ? 'selected' : ''}>REC-${p.numeroRecibo} — ${p.clienteNombre} — ${UI.fmt(p.total)} — ${p.estado}</option>`).join('');
    sel.addEventListener('change', () => {
      const idx = parseInt(sel.value);
      if (!isNaN(idx)) { _indexActual = idx; renderRecibo(pagos[idx]); }
    });
  };

  /** Renderizar el recibo en pantalla */
  const renderRecibo = (pago) => {
    if (!pago) return;
    _pagoActual = pago;

    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    const config = Storage.getConfig();

    set('rec-numero', `REC-${pago.numeroRecibo}`);
    set('rec-fecha', UI.fmtDate(pago.fecha));
    set('rec-hora', pago.hora || '—');
    set('rec-cajero', pago.cajeroNombre || '—');
    set('rec-sucursal', pago.sucursalNombre || '—');
    set('rec-cliente', pago.clienteNombre);
    set('rec-cedula', pago.clienteCedula || '—');
    set('rec-poliza', pago.polizaId);
    set('rec-ramo', pago.ramo || '—');
    set('rec-prima', UI.fmt(pago.prima));
    set('rec-recargos', UI.fmt(pago.recargos || 0));
    set('rec-descuento', `-${UI.fmt(pago.descuento || 0)}`);
    set('rec-itbms', UI.fmt(pago.itbms || 0));
    set('rec-total', UI.fmt(pago.total));

    // Detalle tbody
    const tbody = document.getElementById('rec-detalle-tbody');
    if (tbody) {
      tbody.innerHTML = `
        <tr>
          <td>${pago.concepto}</td>
          <td>${pago.periodo || '—'}</td>
          <td class="text-right">${UI.fmt(pago.prima)}</td>
        </tr>
      `;
    }

    // Forma de pago
    const formaBadge = document.getElementById('rec-forma-badge');
    if (formaBadge) formaBadge.textContent = pago.formaPago;

    const refWrap = document.getElementById('rec-referencia-wrap');
    const refEl   = document.getElementById('rec-referencia');
    if (refWrap) refWrap.style.display = pago.referencia ? 'block' : 'none';
    if (refEl)   refEl.textContent = pago.referencia || '';

    // Estado
    const estadoBadge = document.getElementById('rec-estado-badge');
    if (estadoBadge) {
      estadoBadge.textContent = pago.estado === 'Anulado' ? 'ANULADO' : 'PAGADO';
      estadoBadge.className = `recibo-estado-badge ${pago.estado === 'Anulado' ? 'anulado' : ''}`;
    }

    // QR y barcode
    const codigoStr = `${config.prefijo || 'REC-'}${pago.numeroRecibo}`;
    Charts.drawQR('qr-canvas', codigoStr);
    Charts.drawBarcode('barcode-canvas', String(pago.numeroRecibo).padStart(10, '0'));
    set('rec-barcode-num', String(pago.numeroRecibo).padStart(12, '0'));
  };

  /** Cargar un pago específico (llamado desde Pagos) */
  const cargarPago = (pago) => {
    _pagoActual = pago;
    renderRecibo(pago);
    cargarSelector();
  };

  const init = () => {
    // Botón imprimir
    const btnImprimir = document.getElementById('btn-imprimir-recibo');
    if (btnImprimir) btnImprimir.addEventListener('click', () => {
      if (!_pagoActual) { UI.toast('Seleccione un recibo para imprimir.', 'warning'); return; }
      window.print();
    });
  };

  const onEnter = () => {
    cargarSelector();
    const pagos = Storage.getPagos();
    if (pagos.length && !_pagoActual) renderRecibo(pagos[0]);
    else if (_pagoActual) renderRecibo(_pagoActual);
  };

  return { init, onEnter, cargarPago, renderRecibo };
})();
