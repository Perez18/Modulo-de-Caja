/**
 * charts.js — Gráficos usando Canvas nativo (sin Chart.js ni librerías externas)
 * Implementa: gráfico de barras, gráfico de pastel y gráfico de líneas.
 */
const Charts = (() => {
  const COLORS = ['#1a56db','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#ec4899','#6366f1'];
  const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = () => isDark() ? '#d1d5db' : '#4b5563';
  const gridColor = () => isDark() ? '#374151' : '#e5e7eb';

  /* ---- Utilidad: limpiar canvas ---- */
  const clear = (ctx, canvas) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  /* ================================================================
     BARRAS VERTICALES
  ================================================================ */
  const drawBar = (canvasId, data, options = {}) => {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { labels = [], values = [], title = '' } = data;
    const { color = COLORS[0] } = options;

    const W = canvas.width, H = canvas.height;
    const pad = { top: 30, right: 20, bottom: 45, left: 55 };
    const gW = W - pad.left - pad.right;
    const gH = H - pad.top - pad.bottom;

    clear(ctx, canvas);

    const max = Math.max(...values, 1);
    const barW = gW / labels.length * 0.6;
    const gap  = gW / labels.length;

    // Grilla
    ctx.strokeStyle = gridColor(); ctx.lineWidth = 1;
    const steps = 5;
    for (let i = 0; i <= steps; i++) {
      const y = pad.top + gH - (i / steps) * gH;
      ctx.beginPath(); ctx.setLineDash([3,3]);
      ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + gW, y);
      ctx.stroke();
      ctx.fillStyle = textColor(); ctx.font = '10px system-ui';
      ctx.textAlign = 'right';
      const val = ((max / steps) * i);
      ctx.fillText(val >= 1000 ? `$${(val/1000).toFixed(1)}k` : `$${val.toFixed(0)}`, pad.left - 4, y + 3);
    }
    ctx.setLineDash([]);

    // Barras
    labels.forEach((lbl, i) => {
      const v = values[i] || 0;
      const barH = (v / max) * gH;
      const x = pad.left + i * gap + (gap - barW) / 2;
      const y = pad.top + gH - barH;

      // Gradiente
      const grad = ctx.createLinearGradient(0, y, 0, y + barH);
      grad.addColorStop(0, color);
      grad.addColorStop(1, color + '88');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, y, barW, barH, [4,4,0,0]) : ctx.rect(x, y, barW, barH);
      ctx.fill();

      // Valor encima
      if (v > 0) {
        ctx.fillStyle = textColor(); ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(v >= 1000 ? `$${(v/1000).toFixed(1)}k` : `$${v.toFixed(0)}`, x + barW/2, y - 4);
      }

      // Label abajo
      ctx.fillStyle = textColor(); ctx.font = '9px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(lbl.length > 8 ? lbl.slice(0,7)+'…' : lbl, x + barW/2, pad.top + gH + 14);
    });

    // Eje X
    ctx.strokeStyle = gridColor(); ctx.lineWidth = 1; ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top + gH); ctx.lineTo(pad.left + gW, pad.top + gH);
    ctx.stroke();
  };

  /* ================================================================
     PASTEL / DONA
  ================================================================ */
  const drawPie = (canvasId, data, options = {}) => {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { labels = [], values = [] } = data;
    const { donut = true } = options;

    const W = canvas.width, H = canvas.height;
    clear(ctx, canvas);

    const total = values.reduce((a, b) => a + b, 0);
    if (total === 0) return;

    const cx = W / 2 - 40, cy = H / 2;
    const r  = Math.min(cx, cy) - 10;
    const inner = donut ? r * 0.55 : 0;
    let angle = -Math.PI / 2;

    values.forEach((v, i) => {
      const slice = (v / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, angle, angle + slice);
      ctx.closePath();
      ctx.fillStyle = COLORS[i % COLORS.length];
      ctx.fill();
      ctx.strokeStyle = isDark() ? '#1f2937' : 'white';
      ctx.lineWidth = 2; ctx.stroke();
      angle += slice;
    });

    // Dona
    if (donut) {
      ctx.beginPath();
      ctx.arc(cx, cy, inner, 0, Math.PI * 2);
      ctx.fillStyle = isDark() ? '#1f2937' : 'white';
      ctx.fill();
      // Total en centro
      ctx.fillStyle = textColor(); ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`$${total >= 1000 ? (total/1000).toFixed(1)+'k' : total.toFixed(0)}`, cx, cy + 4);
    }

    // Leyenda
    const lx = W / 2 + 20;
    labels.forEach((lbl, i) => {
      const ly = 20 + i * 22;
      ctx.fillStyle = COLORS[i % COLORS.length];
      ctx.fillRect(lx, ly, 12, 12);
      ctx.fillStyle = textColor(); ctx.font = '11px system-ui'; ctx.textAlign = 'left';
      const pct = total > 0 ? ((values[i]/total)*100).toFixed(1) : 0;
      ctx.fillText(`${lbl} (${pct}%)`, lx + 16, ly + 10);
    });
  };

  /* ================================================================
     BARRAS HORIZONTALES
  ================================================================ */
  const drawHBar = (canvasId, data, options = {}) => {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { labels = [], values = [] } = data;

    const W = canvas.width, H = canvas.height;
    const pad = { top: 10, right: 70, bottom: 10, left: 110 };
    const gW = W - pad.left - pad.right;
    const gH = H - pad.top - pad.bottom;

    clear(ctx, canvas);

    const max = Math.max(...values, 1);
    const barH = Math.max(6, Math.min(28, (gH / labels.length) * 0.6));
    const gap  = gH / labels.length;

    labels.forEach((lbl, i) => {
      const v = values[i] || 0;
      const barW = (v / max) * gW;
      const y = pad.top + i * gap + (gap - barH) / 2;

      // Label
      ctx.fillStyle = textColor(); ctx.font = '11px system-ui'; ctx.textAlign = 'right';
      ctx.fillText(lbl.length > 14 ? lbl.slice(0,13)+'…' : lbl, pad.left - 8, y + barH/2 + 4);

      // Barra
      const grad = ctx.createLinearGradient(pad.left, 0, pad.left + barW, 0);
      grad.addColorStop(0, COLORS[i % COLORS.length]);
      grad.addColorStop(1, COLORS[i % COLORS.length] + '88');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(pad.left, y, barW, barH, 4) : ctx.rect(pad.left, y, barW, barH);
      ctx.fill();

      // Valor
      ctx.fillStyle = textColor(); ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'left';
      ctx.fillText(v >= 1000 ? `$${(v/1000).toFixed(1)}k` : `$${v.toFixed(0)}`, pad.left + barW + 4, y + barH/2 + 4);
    });
  };

  /* ================================================================
     LÍNEA
  ================================================================ */
  const drawLine = (canvasId, data, options = {}) => {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { labels = [], values = [] } = data;
    const { color = COLORS[0] } = options;

    const W = canvas.width, H = canvas.height;
    const pad = { top: 30, right: 20, bottom: 40, left: 55 };
    const gW = W - pad.left - pad.right;
    const gH = H - pad.top - pad.bottom;

    clear(ctx, canvas);

    const max = Math.max(...values, 1);
    const steps = 5;

    // Grilla
    ctx.strokeStyle = gridColor(); ctx.lineWidth = 1;
    for (let i = 0; i <= steps; i++) {
      const y = pad.top + gH - (i / steps) * gH;
      ctx.beginPath(); ctx.setLineDash([3,3]);
      ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + gW, y);
      ctx.stroke();
      ctx.fillStyle = textColor(); ctx.font = '10px system-ui'; ctx.textAlign = 'right';
      const val = (max / steps) * i;
      ctx.fillText(val >= 1000 ? `$${(val/1000).toFixed(1)}k` : `$${val.toFixed(0)}`, pad.left - 4, y + 3);
    }
    ctx.setLineDash([]);

    if (values.length < 2) return;

    const xStep = gW / (values.length - 1);
    const pts = values.map((v, i) => ({
      x: pad.left + i * xStep,
      y: pad.top + gH - (v / max) * gH,
    }));

    // Área rellena
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pad.top + gH);
    pts.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(pts[pts.length-1].x, pad.top + gH);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + gH);
    grad.addColorStop(0, color + '40');
    grad.addColorStop(1, color + '00');
    ctx.fillStyle = grad;
    ctx.fill();

    // Línea
    ctx.beginPath();
    pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
    ctx.stroke();

    // Puntos
    pts.forEach((p, i) => {
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = color; ctx.fill();
      ctx.strokeStyle = isDark() ? '#1f2937' : 'white'; ctx.lineWidth = 2; ctx.stroke();
      // Label X
      ctx.fillStyle = textColor(); ctx.font = '9px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(labels[i] || i, p.x, pad.top + gH + 14);
    });
  };

  /* ================================================================
     QR SIMULADO
  ================================================================ */
  const drawQR = (canvasId, text = 'REC-001') => {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    clear(ctx, canvas);

    const seed = text.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const rng = (s) => { const x = Math.sin(s) * 10000; return x - Math.floor(x); };
    const mod = 8;
    const cell = Math.floor(Math.min(W, H) / (mod + 2));
    const ox = (W - mod * cell) / 2, oy = (H - mod * cell) / 2;

    ctx.fillStyle = 'white'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#111';

    for (let r = 0; r < mod; r++) {
      for (let c = 0; c < mod; c++) {
        const corner = (r < 2 && c < 2) || (r < 2 && c >= mod-2) || (r >= mod-2 && c < 2);
        const on = corner ? true : rng(seed + r * mod + c) > 0.5;
        if (on) ctx.fillRect(ox + c * cell, oy + r * cell, cell - 1, cell - 1);
      }
    }
  };

  /* ================================================================
     CÓDIGO DE BARRAS SIMULADO
  ================================================================ */
  const drawBarcode = (canvasId, text = '000000') => {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    clear(ctx, canvas);

    ctx.fillStyle = 'white'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#111';
    const seed = text.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const barCount = 60;
    const barW = W / barCount;
    for (let i = 0; i < barCount; i++) {
      const v = Math.sin(seed + i * 0.7) > 0 ? 1 : 0;
      if (v) ctx.fillRect(Math.floor(i * barW), 2, Math.max(1, Math.floor(barW) - 1), H - 12);
    }
  };

  return { drawBar, drawPie, drawHBar, drawLine, drawQR, drawBarcode, COLORS };
})();
