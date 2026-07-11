/**
 * arqueo.js — Módulo de Arqueo de Caja
 * Muestra resumen contable, desglose por forma de pago y conteo de efectivo.
 */
const Arqueo = (() => {
  const BILLETES = [
    { valor: 100, label: 'B/. 100' },
    { valor: 50,  label: 'B/. 50'  },
    { valor: 20,  label: 'B/. 20'  },
    { valor: 10,  label: 'B/. 10'  },
    { valor: 5,   label: 'B/. 5'   },
    { valor: 1,   label: 'B/. 1'   },
    { valor: 0.25,label: '0.25'    },
    { valor: 0.10,label: '0.10'    },
    { valor: 0.05,label: '0.05'    },
    { valor: 0.01,label: '0.01'    },
  ];

  /** Obtener pagos de la sesión activa */
  const getPagosSesion = () => {
    const sesion = Storage.getSesion();
    if (!sesion) return [];
    return Storage.getPagos().filter(p => p.fecha === sesion.fecha && p.cajeroId === sesion.cajeroId);
  };

  /** Actualizar resumen contable */
  const actualizarResumen = () => {
    const sesion = Storage.getSesion();
    const pagos  = getPagosSesion();
    const activos  = pagos.filter(p => p.estado === 'Pagado');
    const anulados = pagos.filter(p => p.estado === 'Anulado');

    const saldoIni    = sesion ? sesion.saldoInicial : 0;
    const totalCobrado= activos.reduce((a, p) => a + p.total, 0);
    const totalAnulado= anulados.reduce((a, p) => a + p.total, 0);
    const saldoEsperado = saldoIni + totalCobrado;

    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = UI.fmt(v); };
    set('arq-saldo-inicial', saldoIni);
    set('arq-total-cobrado', totalCobrado);
    set('arq-total-anulado', totalAnulado);
    set('arq-saldo-esperado', saldoEsperado);

    // Por forma de pago
    const formas = {};
    activos.forEach(p => { formas[p.formaPago] = (formas[p.formaPago] || 0) + p.total; });
    set('arq-efectivo', formas['Efectivo'] || 0);
    set('arq-tarjetas', formas['Tarjeta'] || 0);
    set('arq-ach', formas['ACH'] || 0);
    set('arq-cheques', formas['Cheque'] || 0);
    set('arq-transferencias', formas['Transferencia'] || 0);
    set('arq-total-formas', Object.values(formas).reduce((a, b) => a + b, 0));

    // Gráfico
    renderChart(formas);
    return { saldoIni, totalCobrado, totalAnulado, saldoEsperado, formas };
  };

  /** Renderizar gráfico de distribución */
  const renderChart = (formas) => {
    const labels = Object.keys(formas);
    const values = Object.values(formas);
    if (!labels.length) {
      Charts.drawPie('chart-arqueo', { labels: ['Sin datos'], values: [1] }, { donut: false });
    } else {
      Charts.drawHBar('chart-arqueo', { labels, values });
    }
  };

  /** Renderizar grilla de billetes y monedas */
  const renderBilletes = () => {
    const grid = document.getElementById('billete-grid');
    if (!grid) return;
    grid.innerHTML = BILLETES.map(b => `
      <span class="billete-label">${b.label}</span>
      <input type="number" class="billete-input" data-valor="${b.valor}" min="0" value="0" placeholder="0" />
      <span class="billete-subtotal" id="bsub-${b.valor.toString().replace('.','_')}">$0.00</span>
    `).join('');

    // Actualizar subtotales al escribir
    grid.querySelectorAll('.billete-input').forEach(inp => {
      inp.addEventListener('input', () => {
        const valor = parseFloat(inp.dataset.valor);
        const cant  = parseInt(inp.value) || 0;
        const sub   = cant * valor;
        const subEl = document.getElementById(`bsub-${inp.dataset.valor.replace('.','_')}`);
        if (subEl) subEl.textContent = UI.fmt(sub);
      });
    });
  };

  /** Calcular diferencia al pulsar botón */
  const calcularDiferencia = () => {
    const { formas, saldoEsperado } = actualizarResumen();
    const efectivoEsperado = formas['Efectivo'] || 0;
    let efectivoContado = 0;

    document.querySelectorAll('.billete-input').forEach(inp => {
      efectivoContado += (parseInt(inp.value) || 0) * parseFloat(inp.dataset.valor);
    });
    efectivoContado = parseFloat(efectivoContado.toFixed(2));

    const diferencia = parseFloat((efectivoContado - efectivoEsperado).toFixed(2));

    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = UI.fmt(v); };
    set('arq-efectivo-contado', efectivoContado);

    const difEl = document.getElementById('arq-diferencia');
    if (difEl) {
      difEl.textContent = UI.fmt(diferencia);
      difEl.className = diferencia === 0 ? 'diferencia-neutral' : diferencia > 0 ? 'diferencia-positiva' : 'diferencia-negativa';
    }

    if (diferencia === 0) {
      UI.toast('Arqueo cuadrado exactamente. ✓', 'success');
    } else if (Math.abs(diferencia) < 1) {
      UI.toast(`Diferencia mínima de ${UI.fmt(diferencia)}. Revisar monedas.`, 'warning');
    } else {
      UI.toast(`Diferencia de ${UI.fmt(diferencia)} detectada. Revise los billetes.`, 'error');
    }
  };

  const init = () => {
    document.getElementById('btn-calcular-arqueo')?.addEventListener('click', calcularDiferencia);
  };

  const onEnter = () => {
    renderBilletes();
    actualizarResumen();
  };

  return { init, onEnter };
})();
