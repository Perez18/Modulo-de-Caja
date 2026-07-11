/**
 * storage.js — Capa de abstracción sobre LocalStorage
 * Todas las operaciones CRUD del sistema pasan por este módulo.
 */
const Storage = (() => {
  const KEYS = {
    SESION: 'cseg_sesion',
    PAGOS: 'cseg_pagos',
    CLIENTES: 'cseg_clientes',
    POLIZAS: 'cseg_polizas',
    CAJEROS: 'cseg_cajeros',
    SUCURSALES: 'cseg_sucursales',
    USUARIOS: 'cseg_usuarios',
    CONCEPTOS: 'cseg_conceptos',
    FORMAS_PAGO: 'cseg_formas_pago',
    APERTURAS: 'cseg_aperturas',
    CIERRES: 'cseg_cierres',
    CONFIG: 'cseg_config',
    ULTIMO_RECIBO: 'cseg_ultimo_recibo',
  };

  /** Leer de localStorage, retorna null si no existe o hay error */
  const get = (key) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.error(`[Storage] Error al leer ${key}:`, e);
      return null;
    }
  };

  /** Escribir en localStorage */
  const set = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error(`[Storage] Error al escribir ${key}:`, e);
      return false;
    }
  };

  /** Eliminar clave */
  const remove = (key) => {
    try { localStorage.removeItem(key); } catch (e) { /* no-op */ }
  };

  /** Calcular tamaño aproximado en KB */
  const size = () => {
    let total = 0;
    for (const k in localStorage) {
      if (localStorage.hasOwnProperty(k)) {
        total += (localStorage[k].length + k.length) * 2;
      }
    }
    return Math.round(total / 1024);
  };

  /** Limpiar solo claves del sistema */
  const clearAll = () => {
    Object.values(KEYS).forEach(k => remove(k));
  };

  /* ---- Sesión de Caja ---- */
  const getSesion     = () => get(KEYS.SESION);
  const setSesion     = (v) => set(KEYS.SESION, v);
  const clearSesion   = () => remove(KEYS.SESION);

  /* ---- Pagos ---- */
  const getPagos = () => get(KEYS.PAGOS) || [];
  const setPagos = (v) => set(KEYS.PAGOS, v);
  const addPago = (pago) => {
    const arr = getPagos();
    arr.unshift(pago);
    return set(KEYS.PAGOS, arr);
  };
  const updatePago = (id, changes) => {
    const arr = getPagos().map(p => p.id === id ? { ...p, ...changes } : p);
    return set(KEYS.PAGOS, arr);
  };

  /* ---- Clientes ---- */
  const getClientes = () => get(KEYS.CLIENTES) || [];
  const setClientes = (v) => set(KEYS.CLIENTES, v);

  /* ---- Pólizas ---- */
  const getPolizas = () => get(KEYS.POLIZAS) || [];
  const setPolizas = (v) => set(KEYS.POLIZAS, v);

  /* ---- Cajeros ---- */
  const getCajeros = () => get(KEYS.CAJEROS) || [];
  const setCajeros = (v) => set(KEYS.CAJEROS, v);

  /* ---- Sucursales ---- */
  const getSucursales = () => get(KEYS.SUCURSALES) || [];
  const setSucursales = (v) => set(KEYS.SUCURSALES, v);

  /* ---- Usuarios ---- */
  const getUsuarios = () => get(KEYS.USUARIOS) || [];
  const setUsuarios = (v) => set(KEYS.USUARIOS, v);

  /* ---- Conceptos ---- */
  const getConceptos = () => get(KEYS.CONCEPTOS) || [];
  const setConceptos = (v) => set(KEYS.CONCEPTOS, v);

  /* ---- Formas de Pago ---- */
  const getFormasPago = () => get(KEYS.FORMAS_PAGO) || [];
  const setFormasPago = (v) => set(KEYS.FORMAS_PAGO, v);

  /* ---- Aperturas ---- */
  const getAperturas = () => get(KEYS.APERTURAS) || [];
  const addApertura  = (a) => {
    const arr = getAperturas();
    arr.unshift(a);
    return set(KEYS.APERTURAS, arr);
  };
  const updateApertura = (id, changes) => {
    const arr = getAperturas().map(a => a.id === id ? { ...a, ...changes } : a);
    return set(KEYS.APERTURAS, arr);
  };

  /* ---- Cierres ---- */
  const getCierres = () => get(KEYS.CIERRES) || [];
  const addCierre  = (c) => {
    const arr = getCierres();
    arr.unshift(c);
    return set(KEYS.CIERRES, arr);
  };

  /* ---- Config ---- */
  const getConfig = () => get(KEYS.CONFIG) || {};
  const setConfig = (v) => set(KEYS.CONFIG, v);

  /* ---- Número de recibo correlativo ---- */
  const getUltimoRecibo = () => get(KEYS.ULTIMO_RECIBO) || 1000;
  const nextRecibo = () => {
    const n = getUltimoRecibo() + 1;
    set(KEYS.ULTIMO_RECIBO, n);
    return n;
  };

  return {
    KEYS, get, set, remove, size, clearAll,
    getSesion, setSesion, clearSesion,
    getPagos, setPagos, addPago, updatePago,
    getClientes, setClientes,
    getPolizas, setPolizas,
    getCajeros, setCajeros,
    getSucursales, setSucursales,
    getUsuarios, setUsuarios,
    getConceptos, setConceptos,
    getFormasPago, setFormasPago,
    getAperturas, addApertura, updateApertura,
    getCierres, addCierre,
    getConfig, setConfig,
    getUltimoRecibo, nextRecibo,
  };
})();
