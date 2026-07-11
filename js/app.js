/**
 * app.js — Controlador principal de la aplicación CajaSegura Pro
 * Maneja navegación, inicialización, estado global y tema oscuro.
 */
const App = (() => {
  const SECTIONS = {
    dashboard:     { module: Dashboard,     label: 'Dashboard' },
    apertura:      { module: Apertura,      label: 'Apertura de Caja' },
    clientes:      { module: Clientes,      label: 'Consulta Clientes' },
    pagos:         { module: Pagos,         label: 'Registro de Pago' },
    recibo:        { module: Recibo,        label: 'Imprimir Recibo' },
    historial:     { module: Historial,     label: 'Historial' },
    anulacion:     { module: Anulacion,     label: 'Anulación' },
    arqueo:        { module: Arqueo,        label: 'Arqueo de Caja' },
    cierre:        { module: Cierre,        label: 'Cierre de Caja' },
    reportes:      { module: Reportes,      label: 'Reportes' },
    configuracion: { module: Configuracion, label: 'Configuración' },
  };

  let _seccionActual = 'dashboard';

  /* ================================================================
     NAVEGACIÓN
  ================================================================ */
  const navigate = (sectionId) => {
    if (!SECTIONS[sectionId]) return;

    // Ocultar todas las secciones
    document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
    // Mostrar la sección destino
    const secEl = document.getElementById(`section-${sectionId}`);
    if (secEl) secEl.classList.add('active');

    // Actualizar nav items
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.section === sectionId);
    });

    // Breadcrumb
    const breadcrumb = document.getElementById('breadcrumb');
    if (breadcrumb) breadcrumb.innerHTML = `<span>${SECTIONS[sectionId].label}</span>`;

    // Llamar onEnter del módulo
    const mod = SECTIONS[sectionId].module;
    if (mod && typeof mod.onEnter === 'function') {
      try { mod.onEnter(); } catch (e) { console.error(`[App] Error en onEnter(${sectionId}):`, e); }
    }

    _seccionActual = sectionId;

    // Cerrar sidebar en móvil
    if (window.innerWidth < 768) {
      document.getElementById('sidebar')?.classList.remove('mobile-open');
    }
  };

  /* ================================================================
     ESTADO DE CAJA (navbar badge + sidebar user info)
  ================================================================ */
  const actualizarEstadoCaja = () => {
    const sesion = Storage.getSesion();
    const dot    = document.getElementById('status-dot');
    const text   = document.getElementById('caja-status-text');
    const avatar = document.getElementById('sidebar-avatar');
    const userName = document.getElementById('sidebar-user-name');
    const branchName = document.getElementById('sidebar-branch-name');

    if (sesion && sesion.estado === 'Abierta') {
      if (dot)  { dot.className = 'status-dot open'; }
      if (text) text.textContent = `Caja Abierta — ${sesion.cajeroNombre.split(' ')[0]}`;
      if (avatar) avatar.textContent = sesion.cajeroNombre.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();
      if (userName) userName.textContent = sesion.cajeroNombre;
      if (branchName) branchName.textContent = sesion.sucursalNombre;
    } else {
      if (dot)  { dot.className = 'status-dot closed'; }
      if (text) text.textContent = 'Caja Cerrada';
      if (avatar) avatar.textContent = '--';
      if (userName) userName.textContent = 'Sin sesión';
      if (branchName) branchName.textContent = '—';
    }
  };

  /* ================================================================
     TEMA OSCURO / CLARO
  ================================================================ */
  const initTema = () => {
    const savedTheme = localStorage.getItem('cseg_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    const btn = document.getElementById('theme-toggle-btn');
    if (btn) {
      btn.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
      btn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next    = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('cseg_theme', next);
        btn.textContent = next === 'dark' ? '☀️' : '🌙';
        // Redibujar gráficos
        if (_seccionActual === 'dashboard') Dashboard.render();
        if (_seccionActual === 'arqueo')   Arqueo.onEnter();
      });
    }
  };

  /* ================================================================
     SIDEBAR TOGGLE (desktop collapse / mobile open)
  ================================================================ */
  const initSidebar = () => {
    const sidebar = document.getElementById('sidebar');
    const toggleBtn = document.getElementById('sidebar-toggle');
    const mobileBtn = document.getElementById('mobile-sidebar-btn');

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        sidebar?.classList.toggle('collapsed');
        document.body.classList.toggle('sidebar-collapsed');
      });
    }
    if (mobileBtn) {
      mobileBtn.addEventListener('click', () => {
        sidebar?.classList.toggle('mobile-open');
      });
    }
    // Cerrar al hacer click fuera en móvil
    document.addEventListener('click', (e) => {
      if (window.innerWidth < 768) {
        if (!sidebar?.contains(e.target) && !mobileBtn?.contains(e.target)) {
          sidebar?.classList.remove('mobile-open');
        }
      }
    });
  };

  /* ================================================================
     NAVEGACIÓN POR NAV ITEMS
  ================================================================ */
  const initNavigation = () => {
    document.querySelectorAll('.nav-item[data-section]').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        navigate(item.dataset.section);
      });
    });
  };

  /* ================================================================
     INICIALIZACIÓN DE TODOS LOS MÓDULOS
  ================================================================ */
  const initModules = () => {
    Dashboard.init();
    Apertura.init();
    Clientes.init();
    Pagos.init();
    Recibo.init();
    Historial.init();
    Anulacion.init();
    Arqueo.init();
    Cierre.init();
    Reportes.init();
    Configuracion.init();
  };

  /* ================================================================
     BOOTSTRAP
  ================================================================ */
  const boot = () => {
    // Sembrar datos demo si es la primera vez
    if (!DataGen.isInitialized()) {
      DataGen.seed();
    }

    initTema();
    initSidebar();
    initNavigation();
    initModules();
    UI.startClock();
    actualizarEstadoCaja();

    // Navegar a dashboard inicial
    navigate('dashboard');

    // Ocultar loader
    const loader = document.getElementById('app-loader');
    if (loader) {
      loader.style.opacity = '0';
      setTimeout(() => { loader.style.display = 'none'; }, 350);
    }

    console.log('[CajaSegura Pro] Sistema iniciado correctamente. v2.0');
  };

  // Iniciar cuando el DOM esté listo
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  return { navigate, actualizarEstadoCaja };
})();
