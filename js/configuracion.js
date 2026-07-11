/**
 * configuracion.js — Módulo de Configuración del Sistema
 */
const Configuracion = (() => {
  let _configTabActual = 'sucursales';

  /* ---- Tabs ---- */
  const initTabs = () => {
    document.querySelectorAll('[data-config-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-config-tab]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        _configTabActual = btn.dataset.configTab;
        document.querySelectorAll('.config-panel').forEach(p => p.classList.remove('active'));
        const panel = document.getElementById(`config-${_configTabActual}`);
        if (panel) panel.classList.add('active');
        cargarPanel(_configTabActual);
      });
    });
  };

  const cargarPanel = (tab) => {
    switch (tab) {
      case 'sucursales':  cargarSucursales(); break;
      case 'cajeros':     cargarCajeros(); break;
      case 'conceptos':   cargarConceptos(); break;
      case 'formas-pago': cargarFormasPago(); break;
      case 'usuarios':    cargarUsuarios(); break;
      case 'sistema':     cargarSistema(); break;
    }
  };

  /* ---- Sucursales ---- */
  const cargarSucursales = () => {
    const tbody = document.getElementById('config-sucursales-tbody');
    if (!tbody) return;
    const data = Storage.getSucursales();
    tbody.innerHTML = data.map(s => `
      <tr>
        <td>${s.id}</td>
        <td>${s.nombre}</td>
        <td>${s.direccion}</td>
        <td>${s.telefono}</td>
        <td>${UI.badgeEstado(s.activo ? 'Activa' : 'Cerrada')}</td>
        <td>
          <button class="btn btn-sm btn-outline btn-edit-suc" data-id="${s.id}">Editar</button>
        </td>
      </tr>
    `).join('') || '<tr><td colspan="6" class="text-center text-muted">Sin sucursales</td></tr>';

    tbody.querySelectorAll('.btn-edit-suc').forEach(btn => {
      btn.addEventListener('click', () => editarSucursal(btn.dataset.id));
    });
  };

  const editarSucursal = async (id) => {
    const data = Storage.getSucursales();
    const item = data.find(s => s.id === id) || {};
    const ok = await UI.configModal('Editar Sucursal', `
      <div class="form-group"><label class="form-label">Nombre</label><input type="text" class="form-control" id="cfg-suc-nombre" value="${item.nombre || ''}" /></div>
      <div class="form-group"><label class="form-label">Dirección</label><input type="text" class="form-control" id="cfg-suc-dir" value="${item.direccion || ''}" /></div>
      <div class="form-group"><label class="form-label">Teléfono</label><input type="text" class="form-control" id="cfg-suc-tel" value="${item.telefono || ''}" /></div>
    `);
    if (!ok) return;
    const nombre    = document.getElementById('cfg-suc-nombre')?.value;
    const direccion = document.getElementById('cfg-suc-dir')?.value;
    const telefono  = document.getElementById('cfg-suc-tel')?.value;
    const updated = data.map(s => s.id === id ? { ...s, nombre, direccion, telefono } : s);
    Storage.setSucursales(updated);
    UI.toast('Sucursal actualizada.', 'success');
    cargarSucursales();
  };

  const nuevaSucursal = async () => {
    const ok = await UI.configModal('Nueva Sucursal', `
      <div class="form-group"><label class="form-label">Código</label><input type="text" class="form-control" id="cfg-suc-cod" placeholder="S00X" /></div>
      <div class="form-group"><label class="form-label">Nombre</label><input type="text" class="form-control" id="cfg-suc-nombre" /></div>
      <div class="form-group"><label class="form-label">Dirección</label><input type="text" class="form-control" id="cfg-suc-dir" /></div>
      <div class="form-group"><label class="form-label">Teléfono</label><input type="text" class="form-control" id="cfg-suc-tel" /></div>
    `);
    if (!ok) return;
    const data = Storage.getSucursales();
    data.push({
      id: document.getElementById('cfg-suc-cod')?.value || `S${String(data.length+1).padStart(3,'0')}`,
      nombre: document.getElementById('cfg-suc-nombre')?.value || 'Nueva Sucursal',
      direccion: document.getElementById('cfg-suc-dir')?.value || '',
      telefono: document.getElementById('cfg-suc-tel')?.value || '',
      activo: true,
    });
    Storage.setSucursales(data);
    UI.toast('Sucursal creada.', 'success');
    cargarSucursales();
  };

  /* ---- Cajeros ---- */
  const cargarCajeros = () => {
    const tbody = document.getElementById('config-cajeros-tbody');
    if (!tbody) return;
    const data = Storage.getCajeros();
    tbody.innerHTML = data.map(c => `
      <tr>
        <td>${c.id}</td>
        <td>${c.nombre}</td>
        <td>${c.cedula}</td>
        <td>${c.email}</td>
        <td>${UI.badgeEstado(c.activo ? 'Activa' : 'Cerrada')}</td>
        <td>
          <button class="btn btn-sm btn-outline btn-edit-caj" data-id="${c.id}">Editar</button>
          <button class="btn btn-sm btn-danger btn-toggle-caj" data-id="${c.id}">${c.activo ? 'Desactivar' : 'Activar'}</button>
        </td>
      </tr>
    `).join('') || '<tr><td colspan="6" class="text-center text-muted">Sin cajeros</td></tr>';

    tbody.querySelectorAll('.btn-toggle-caj').forEach(btn => {
      btn.addEventListener('click', () => {
        const data = Storage.getCajeros().map(c => c.id === btn.dataset.id ? { ...c, activo: !c.activo } : c);
        Storage.setCajeros(data);
        UI.toast('Estado actualizado.', 'success');
        cargarCajeros();
      });
    });
  };

  const nuevoCajero = async () => {
    const ok = await UI.configModal('Nuevo Cajero', `
      <div class="form-group"><label class="form-label">Código</label><input type="text" class="form-control" id="cfg-caj-cod" placeholder="CAJ00X" /></div>
      <div class="form-group"><label class="form-label">Nombre</label><input type="text" class="form-control" id="cfg-caj-nombre" /></div>
      <div class="form-group"><label class="form-label">Cédula</label><input type="text" class="form-control" id="cfg-caj-cedula" /></div>
      <div class="form-group"><label class="form-label">Email</label><input type="email" class="form-control" id="cfg-caj-email" /></div>
    `);
    if (!ok) return;
    const data = Storage.getCajeros();
    data.push({
      id: document.getElementById('cfg-caj-cod')?.value || `CAJ${String(data.length+1).padStart(3,'0')}`,
      nombre: document.getElementById('cfg-caj-nombre')?.value || 'Nuevo Cajero',
      cedula: document.getElementById('cfg-caj-cedula')?.value || '',
      email: document.getElementById('cfg-caj-email')?.value || '',
      activo: true,
    });
    Storage.setCajeros(data);
    UI.toast('Cajero creado.', 'success');
    cargarCajeros();
  };

  /* ---- Conceptos ---- */
  const cargarConceptos = () => {
    const tbody = document.getElementById('config-conceptos-tbody');
    if (!tbody) return;
    const data = Storage.getConceptos();
    tbody.innerHTML = data.map(c => `
      <tr>
        <td>${c.id}</td>
        <td>${c.nombre}</td>
        <td>${c.apItbms ? '✅ Sí' : '❌ No'}</td>
        <td>${UI.badgeEstado(c.activo !== false ? 'Activa' : 'Suspendida')}</td>
        <td>
          <button class="btn btn-sm btn-danger btn-toggle-con" data-id="${c.id}">${c.activo !== false ? 'Desactivar' : 'Activar'}</button>
        </td>
      </tr>
    `).join('');
    tbody.querySelectorAll('.btn-toggle-con').forEach(btn => {
      btn.addEventListener('click', () => {
        const data = Storage.getConceptos().map(c => c.id === btn.dataset.id ? { ...c, activo: !c.activo } : c);
        Storage.setConceptos(data);
        cargarConceptos();
      });
    });
  };

  const nuevoConcepto = async () => {
    const ok = await UI.configModal('Nuevo Concepto', `
      <div class="form-group"><label class="form-label">Nombre</label><input type="text" class="form-control" id="cfg-con-nombre" /></div>
      <div class="form-group">
        <label class="form-label">Aplica ITBMS</label>
        <select class="form-control" id="cfg-con-itbms"><option value="false">No</option><option value="true">Sí</option></select>
      </div>
    `);
    if (!ok) return;
    const data = Storage.getConceptos();
    const id   = `C${String(data.length+1).padStart(3,'0')}`;
    data.push({
      id,
      nombre: document.getElementById('cfg-con-nombre')?.value || 'Nuevo Concepto',
      apItbms: document.getElementById('cfg-con-itbms')?.value === 'true',
      activo: true,
    });
    Storage.setConceptos(data);
    UI.toast('Concepto creado.', 'success');
    cargarConceptos();
  };

  /* ---- Formas de Pago ---- */
  const cargarFormasPago = () => {
    const tbody = document.getElementById('config-formas-tbody');
    if (!tbody) return;
    const data = Storage.getFormasPago();
    tbody.innerHTML = data.map(f => `
      <tr>
        <td>${f.nombre}</td>
        <td>${f.requiereRef ? '✅ Sí' : '❌ No'}</td>
        <td>${UI.badgeEstado(f.activo ? 'Activa' : 'Suspendida')}</td>
      </tr>
    `).join('');
  };

  /* ---- Usuarios ---- */
  const cargarUsuarios = () => {
    const tbody = document.getElementById('config-usuarios-tbody');
    if (!tbody) return;
    const data = Storage.getUsuarios();
    tbody.innerHTML = data.map(u => `
      <tr>
        <td>${u.usuario}</td>
        <td>${u.nombre}</td>
        <td><span class="badge badge-info">${u.perfil}</span></td>
        <td>${u.email}</td>
        <td>${UI.badgeEstado(u.activo ? 'Activa' : 'Suspendida')}</td>
        <td>
          <button class="btn btn-sm btn-danger btn-toggle-usr" data-id="${u.usuario}">${u.activo ? 'Desactivar' : 'Activar'}</button>
        </td>
      </tr>
    `).join('');
    tbody.querySelectorAll('.btn-toggle-usr').forEach(btn => {
      btn.addEventListener('click', () => {
        const data = Storage.getUsuarios().map(u => u.usuario === btn.dataset.id ? { ...u, activo: !u.activo } : u);
        Storage.setUsuarios(data);
        cargarUsuarios();
      });
    });
  };

  const nuevoUsuario = async () => {
    const ok = await UI.configModal('Nuevo Usuario', `
      <div class="form-group"><label class="form-label">Usuario</label><input type="text" class="form-control" id="cfg-usr-usuario" /></div>
      <div class="form-group"><label class="form-label">Nombre</label><input type="text" class="form-control" id="cfg-usr-nombre" /></div>
      <div class="form-group"><label class="form-label">Perfil</label><select class="form-control" id="cfg-usr-perfil"><option>Cajero</option><option>Supervisor</option><option>Administrador</option><option>Auditor</option></select></div>
      <div class="form-group"><label class="form-label">Email</label><input type="email" class="form-control" id="cfg-usr-email" /></div>
    `);
    if (!ok) return;
    const data = Storage.getUsuarios();
    data.push({
      usuario: document.getElementById('cfg-usr-usuario')?.value || `user${data.length+1}`,
      nombre:  document.getElementById('cfg-usr-nombre')?.value || 'Nuevo Usuario',
      perfil:  document.getElementById('cfg-usr-perfil')?.value || 'Cajero',
      email:   document.getElementById('cfg-usr-email')?.value || '',
      activo:  true,
    });
    Storage.setUsuarios(data);
    UI.toast('Usuario creado.', 'success');
    cargarUsuarios();
  };

  /* ---- Sistema ---- */
  const cargarSistema = () => {
    const cfg = Storage.getConfig();
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    set('cfg-empresa', cfg.empresa || '');
    set('cfg-ruc',     cfg.ruc     || '');
    set('cfg-telefono',cfg.telefono|| '');
    set('cfg-itbms',   cfg.itbms   || 7);
    set('cfg-prefijo', cfg.prefijo  || 'REC-');
    set('cfg-moneda',  cfg.moneda  || 'USD');

    // Almacenamiento
    const kbs = Storage.size();
    const pct = Math.min(100, (kbs / 5000) * 100);
    const bar = document.getElementById('storage-bar');
    const txt = document.getElementById('storage-text');
    if (bar) bar.style.width = `${pct}%`;
    if (txt) txt.textContent = `${kbs} KB de ~5,000 KB usados`;
  };

  const guardarConfig = () => {
    const get = (id) => document.getElementById(id)?.value || '';
    const cfg = {
      empresa:  get('cfg-empresa'),
      ruc:      get('cfg-ruc'),
      telefono: get('cfg-telefono'),
      itbms:    parseFloat(get('cfg-itbms')) || 7,
      prefijo:  get('cfg-prefijo'),
      moneda:   get('cfg-moneda'),
    };
    Storage.setConfig(cfg);
    UI.toast('Configuración guardada correctamente.', 'success');
  };

  const init = () => {
    initTabs();

    document.getElementById('btn-nueva-sucursal')?.addEventListener('click', nuevaSucursal);
    document.getElementById('btn-nuevo-cajero')?.addEventListener('click', nuevoCajero);
    document.getElementById('btn-nuevo-concepto')?.addEventListener('click', nuevoConcepto);
    document.getElementById('btn-nuevo-usuario')?.addEventListener('click', nuevoUsuario);
    document.getElementById('btn-guardar-config')?.addEventListener('click', guardarConfig);

    document.getElementById('btn-reset-datos')?.addEventListener('click', async () => {
      const ok = await UI.modal({
        title: '⚠️ Resetear Datos Demo',
        body: '<p>¿Desea borrar todos los datos y volver a cargar los datos de demostración? <strong>Esta acción no se puede deshacer.</strong></p>',
        confirmText: 'Sí, Resetear',
        type: 'danger',
      });
      if (!ok) return;
      DataGen.reset();
      UI.toast('Datos de demostración recargados.', 'success');
      cargarSistema();
    });

    document.getElementById('btn-limpiar-storage')?.addEventListener('click', async () => {
      const ok = await UI.modal({
        title: '⚠️ Limpiar LocalStorage',
        body: '<p>¿Desea eliminar <strong>TODOS</strong> los datos del sistema incluyendo pagos, clientes y configuración?</p>',
        confirmText: 'Sí, Borrar Todo',
        type: 'danger',
      });
      if (!ok) return;
      Storage.clearAll();
      UI.toast('LocalStorage limpiado. Recargando...', 'warning');
      setTimeout(() => location.reload(), 1500);
    });
  };

  const onEnter = () => {
    cargarPanel(_configTabActual);
  };

  return { init, onEnter };
})();
