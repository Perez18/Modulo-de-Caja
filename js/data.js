/**
 * data.js — Generación de datos simulados
 * Genera: 100 clientes, 300 pólizas, 200 pagos, 20 anulaciones, 5 cajeros, 5 sucursales
 */
const DataGen = (() => {
  /* ---- Catálogos base ---- */
  const RAMOS = ['Vida','Automóvil','Incendio','Accidentes Personales','Salud','Viajes','Responsabilidad Civil','Robo'];
  const CONCEPTOS_BASE = [
    { id:'C001', nombre:'Prima Mensual',    apItbms: false },
    { id:'C002', nombre:'Prima Trimestral', apItbms: false },
    { id:'C003', nombre:'Prima Semestral',  apItbms: false },
    { id:'C004', nombre:'Prima Anual',      apItbms: false },
    { id:'C005', nombre:'Endoso',           apItbms: true },
    { id:'C006', nombre:'Recargo por mora', apItbms: true },
    { id:'C007', nombre:'Expedición',       apItbms: true },
  ];
  const FORMAS_PAGO_BASE = [
    { nombre:'Efectivo',       requiereRef: false, activo: true },
    { nombre:'Tarjeta',        requiereRef: true,  activo: true },
    { nombre:'ACH',            requiereRef: true,  activo: true },
    { nombre:'Cheque',         requiereRef: true,  activo: true },
    { nombre:'Transferencia',  requiereRef: true,  activo: true },
  ];
  const ESTADOS_POLIZA = ['Activa','Activa','Activa','Vencida','Suspendida'];
  const NOMBRES = [
    'Carlos Rodríguez','María González','José Martínez','Ana López','Luis Hernández',
    'Carmen García','Pedro Pérez','Laura Díaz','Juan Sánchez','Isabel Morales',
    'Roberto Torres','Elena Ramírez','Miguel Flores','Sofía Castro','Fernando Ortega',
    'Patricia Jiménez','Ricardo Vargas','Diana Moreno','Eduardo Reyes','Claudia Gutiérrez',
    'Andrés Silva','Beatriz Mendoza','Cristian Vega','Valeria Rojas','Tomás Navarro',
    'Marcela Medina','Santiago Herrera','Verónica Campos','Alejandro Álvarez','Natalia Paredes',
    'Daniel Espinoza','Lorena Rivas','Pablo Núñez','Andrea Salinas','Rodrigo Cortés',
    'Gabriela Pinto','Julio Cárdenas','Mónica Aguila','Raúl Delgado','Patricia Muñoz',
    'Sebastián Bravo','Carolina Peña','Nelson Ríos','Fernanda Cruz','Álvaro Fuentes',
    'Teresa Acosta','Gustavo Leal','Lucía Cano','Ernesto Mena','Helena Serrano',
    'Armando Blanco','Angélica Nieto','Oswaldo Pereira','Mariana Burgos','Héctor Salas',
    'Gloria Ochoa','Arturo Calvo','Viviana Sandoval','Cesar Molina','Rebeca Zambrano',
    'Francisco Aguilar','Yaneth Suárez','Mauricio León','Liliana Barrios','Iván Carrillo',
    'Nadia Villanueva','Javier Monroy','Silvia Araya','Ernesto Ulate','Rocío Badilla',
    'Humberto Chaves','Gladys Mora','Wilson Chavarría','Mirian Esquivel','Stanley Pérez',
    'Yerlan Arguedas','Cindy Gamboa','Priscilla Bolaños','Gerardo Herrera','Kattia Salas',
    'Ronald Quesada','Alejandra Vargas','Cristopher Chacón','Jessica Montoya','Adrián Solís',
    'Paola Zamora','Diego Segura','Ximena Fallas','Josué Arroyo','Marianela Bonilla',
    'Alfredo Quirós','Sabrina Durán','Emanuel Vásquez','Dayanna Porras','Mauricio Arias',
    'Fiorella Chaves','Ronal Mata','Emilia Sequeira','Gerber Cordero','Indira Guevara',
  ];

  const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const rndInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const rndFloat = (min, max) => parseFloat((Math.random() * (max - min) + min).toFixed(2));
  const pad = (n, len = 6) => String(n).padStart(len, '0');
  const cedula = (i) => `${rndInt(1,12)}-${rndInt(100,999)}-${rndInt(1000,9999)}`;

  /* ---- Sucursales (5) ---- */
  const genSucursales = () => [
    { id:'S001', nombre:'Casa Matriz',       direccion:'Av. Principal #100, Panamá',  telefono:'300-0001', activo:true },
    { id:'S002', nombre:'Sucursal Chorrera', direccion:'Calle 5 Sur, La Chorrera',    telefono:'300-0002', activo:true },
    { id:'S003', nombre:'Sucursal Colón',    direccion:'Av. Central, Colón',          telefono:'300-0003', activo:true },
    { id:'S004', nombre:'Sucursal David',    direccion:'Calle A Norte, David',        telefono:'300-0004', activo:true },
    { id:'S005', nombre:'Sucursal Santiago', direccion:'Plaza Comercial, Santiago',   telefono:'300-0005', activo:true },
  ];

  /* ---- Cajeros (5) ---- */
  const genCajeros = () => [
    { id:'CAJ001', nombre:'Lucía Fernández',   cedula:'8-234-5678', email:'lfernandez@seg.com', activo:true },
    { id:'CAJ002', nombre:'Roberto Castillo',  cedula:'4-123-4567', email:'rcastillo@seg.com',  activo:true },
    { id:'CAJ003', nombre:'Mariela Vargas',    cedula:'7-345-6789', email:'mvargas@seg.com',    activo:true },
    { id:'CAJ004', nombre:'Ernesto Jiménez',   cedula:'6-456-7890', email:'ejimenez@seg.com',   activo:true },
    { id:'CAJ005', nombre:'Diana Solano',      cedula:'9-567-8901', email:'dsolano@seg.com',    activo:true },
  ];

  /* ---- Usuarios (5) ---- */
  const genUsuarios = () => [
    { usuario:'admin',      nombre:'Administrador',    perfil:'Administrador', email:'admin@seg.com',    activo:true },
    { usuario:'supervisor', nombre:'Juan Supervisor',  perfil:'Supervisor',    email:'super@seg.com',    activo:true },
    { usuario:'cajero1',    nombre:'Lucía Fernández',  perfil:'Cajero',        email:'cajero1@seg.com',  activo:true },
    { usuario:'cajero2',    nombre:'Roberto Castillo', perfil:'Cajero',        email:'cajero2@seg.com',  activo:true },
    { usuario:'auditor',    nombre:'Carmen Auditora',  perfil:'Auditor',       email:'auditor@seg.com',  activo:true },
  ];

  /* ---- Configuración por defecto ---- */
  const genConfig = () => ({
    empresa: 'SEGUROS NACIONAL S.A.',
    ruc: '155-250-1234567',
    telefono: '(507) 300-0000',
    itbms: 7,
    prefijo: 'REC-',
    moneda: 'USD',
  });

  /* ---- Clientes (100) ---- */
  const genClientes = () =>
    NOMBRES.slice(0, 100).map((nombre, i) => ({
      id: `CLI${pad(i + 1)}`,
      nombre,
      cedula: cedula(i),
      email: `${nombre.split(' ')[0].toLowerCase()}${i}@email.com`,
      telefono: `6${rndInt(100,999)}-${rndInt(1000,9999)}`,
      activo: true,
    }));

  /* ---- Pólizas (300) — ~3 por cliente ---- */
  const genPolizas = (clientes) => {
    const polizas = [];
    clientes.forEach((cli) => {
      const n = rndInt(1, 4);
      for (let i = 0; i < n; i++) {
        polizas.push({
          id: `POL${pad(polizas.length + 1)}`,
          clienteId: cli.id,
          clienteNombre: cli.nombre,
          clienteCedula: cli.cedula,
          ramo: rnd(RAMOS),
          estado: rnd(ESTADOS_POLIZA),
          prima: rndFloat(30, 800),
          inicio: `2023-0${rndInt(1,9)}-${pad(rndInt(1,28),2)}`,
          vencimiento: `2026-0${rndInt(1,9)}-${pad(rndInt(1,28),2)}`,
        });
      }
    });
    return polizas.slice(0, 300);
  };

  /* ---- Pagos simulados (200) con 20 anulados ---- */
  const genPagos = (polizas, cajeros, sucursales) => {
    const formas = ['Efectivo','Tarjeta','ACH','Cheque','Transferencia'];
    const conceptos = CONCEPTOS_BASE.map(c => c.nombre);
    const pagos = [];
    const today = new Date();

    for (let i = 0; i < 200; i++) {
      const pol = rnd(polizas);
      const cajero = rnd(cajeros);
      const sucursal = rnd(sucursales);
      const forma = rnd(formas);
      const prima = rndFloat(30, 800);
      const recargos = rndFloat(0, 50);
      const descuento = rndFloat(0, 20);
      const subtotal = parseFloat((prima + recargos - descuento).toFixed(2));
      const itbms = parseFloat((subtotal * 0.07).toFixed(2));
      const total = parseFloat((subtotal + itbms).toFixed(2));
      const daysAgo = rndInt(0, 90);
      const fecha = new Date(today);
      fecha.setDate(fecha.getDate() - daysAgo);
      const anulado = i < 20; // primeros 20 son anulados
      const pago = {
        id: `PAG${pad(i + 1)}`,
        numeroRecibo: 1000 + i,
        polizaId: pol.id,
        clienteId: pol.clienteId,
        clienteNombre: pol.clienteNombre,
        clienteCedula: pol.clienteCedula,
        ramo: pol.ramo,
        cajeroId: cajero.id,
        cajeroNombre: cajero.nombre,
        sucursalId: sucursal.id,
        sucursalNombre: sucursal.nombre,
        concepto: rnd(conceptos),
        periodo: `${pad(rndInt(1,12),2)}/${fecha.getFullYear()}`,
        prima, recargos, descuento, subtotal, itbms, total,
        formaPago: forma,
        referencia: forma !== 'Efectivo' ? `REF-${rndInt(100000,999999)}` : '',
        observaciones: '',
        fecha: fecha.toISOString().split('T')[0],
        hora: `${pad(rndInt(8,17),2)}:${pad(rndInt(0,59),2)}:${pad(rndInt(0,59),2)}`,
        estado: anulado ? 'Anulado' : 'Pagado',
        anulacion: anulado ? {
          motivo: rnd(['Error en monto','Póliza incorrecta','Duplicado','Otro']),
          detalle: 'Registro de anulación de demostración',
          usuario: 'supervisor',
          fecha: fecha.toISOString().split('T')[0],
          hora: `${pad(rndInt(8,18),2)}:${pad(rndInt(0,59),2)}`,
        } : null,
      };
      pagos.push(pago);
    }
    return pagos;
  };

  /**
   * Verificar si ya existen datos en el sistema.
   * Se considera inicializado si hay cajeros definidos.
   */
  const isInitialized = () => Storage.getCajeros().length > 0;

  /**
   * Sembrar datos demo en LocalStorage.
   * Se llama una sola vez o cuando el usuario hace "Reset Demo".
   */
  const seed = () => {
    const sucursales = genSucursales();
    const cajeros    = genCajeros();
    const usuarios   = genUsuarios();
    const clientes   = genClientes();
    const polizas    = genPolizas(clientes);
    const pagos      = genPagos(polizas, cajeros, sucursales);

    Storage.setSucursales(sucursales);
    Storage.setCajeros(cajeros);
    Storage.setUsuarios(usuarios);
    Storage.setClientes(clientes);
    Storage.setPolizas(polizas);
    Storage.setPagos(pagos);
    Storage.setConceptos(CONCEPTOS_BASE.map(c => ({ ...c, activo: true })));
    Storage.setFormasPago(FORMAS_PAGO_BASE);
    Storage.setConfig(genConfig());
    Storage.set(Storage.KEYS.ULTIMO_RECIBO, 1200);

    console.log('[DataGen] Datos demo sembrados:', {
      sucursales: sucursales.length, cajeros: cajeros.length,
      usuarios: usuarios.length, clientes: clientes.length,
      polizas: polizas.length, pagos: pagos.length,
    });
  };

  /** Resetear completamente y resembrar */
  const reset = () => {
    Storage.clearAll();
    seed();
  };

  return { isInitialized, seed, reset, RAMOS, CONCEPTOS_BASE, FORMAS_PAGO_BASE };
})();
