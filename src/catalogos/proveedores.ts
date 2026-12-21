import { PROVEEDORES_FINANCIEROS } from './financieros'
import { PROVEEDORES_SALUD_SEGUROS } from './saludSeguros'
import { PROVEEDORES_COOPERATIVAS } from './cooperativas'
/**
 * Catálogo de sugerencias de Paraguay, contrastado el 2026-09-19.
 * Fuente y límites: docs/INVESTIGACION-CATEGORIAS-PROVEEDORES.md.
 * No crea cuentas ni movimientos. No contiene tarifas, promociones ni credenciales.
 * verificado: identidad/rubro/presencia o disponibilidad en Paraguay apoyados
 * por la URL primaria; no garantiza cobertura de una ciudad, plan o forma de pago.
 * url es una fuente oficial; puede pertenecer al regulador o distribuidor local.
 */
export const FECHA_VERIFICACION_CATALOGO = '2026-09-19'
export type TipoProveedor = 'banco' | 'financiera' | 'billetera' | 'farmacia' | 'supermercado' | 'retail' | 'hogar' | 'combustible' | 'servicio_publico' | 'telecom' | 'transporte' | 'comida' | 'streaming' | 'software' | 'educacion' | 'mascotas' | 'tarjeta_prepago' | 'tarjeta_debito' | 'tarjeta_credito' | 'cooperativa' | 'seguro_medico' | 'aseguradora' | 'salud_publica' | 'clinica'

export interface ProveedorCatalogo {
  id: string
  nombre: string
  tipo: TipoProveedor
  /** Sugerencias de finalidad del gasto; no clasificación automática ni exclusiva. */
  categorias: string[]
  url: string
  verificado: boolean
  registro?: string
  cobertura?: string
  emisor?: string
  producto?: 'prepago' | 'debito' | 'credito' | 'billetera' | 'cuenta' | 'cooperativa'
}
export interface CategoriaPropuesta {
  id: string
  nombre: string
  tipo: 'gasto' | 'ingreso'
  /** Nombre temático secundario; mostrar siempre nombre en primer lugar. */
  mote: string
  subcategorias: { id: string; nombre: string }[]
}
export const TIPOS_PROVEEDOR: Record<TipoProveedor, string> = {
  "banco": "Bancos",
  "financiera": "Financieras",
  "billetera": "Billeteras",
  "tarjeta_prepago": "Tarjetas prepago",
  "tarjeta_debito": "Tarjetas de débito",
  "tarjeta_credito": "Tarjetas de crédito",
  "cooperativa": "Cooperativas de ahorro y crédito",
  "seguro_medico": "Seguros médicos y medicina prepaga",
  "aseguradora": "Aseguradoras",
  "salud_publica": "IPS y salud pública",
  "clinica": "Sanatorios y laboratorios",
  "farmacia": "Farmacias",
  "supermercado": "Supermercados y despensas",
  "retail": "Tiendas y electrónica",
  "hogar": "Hogar y ferretería",
  "combustible": "Estaciones de servicio",
  "servicio_publico": "Servicios públicos",
  "telecom": "Internet y telefonía",
  "transporte": "Transporte",
  "comida": "Comida y delivery",
  "streaming": "Streaming y música",
  "software": "Software y servicios digitales",
  "educacion": "Educación",
  "mascotas": "Mascotas"
}

/** Propuesta de producto; los IDs de catálogo no son IDs numéricos de IndexedDB. */
export const CATEGORIAS_PROPUESTAS: CategoriaPropuesta[] = [
  {"id":"alimentacion","nombre":"Supermercado y alimentos","tipo":"gasto","mote":"Provisiones","subcategorias":[{"id":"alimentacion-1","nombre":"Compra general del súper"},{"id":"alimentacion-2","nombre":"Carnicería y pescadería"},{"id":"alimentacion-3","nombre":"Frutas y verduras"},{"id":"alimentacion-4","nombre":"Panadería"},{"id":"alimentacion-5","nombre":"Bebidas"},{"id":"alimentacion-6","nombre":"Despensa y almacén"}]},
  {"id":"restaurantes","nombre":"Restaurantes y delivery","tipo":"gasto","mote":"Taberna","subcategorias":[{"id":"restaurantes-1","nombre":"Restaurantes"},{"id":"restaurantes-2","nombre":"Comida rápida"},{"id":"restaurantes-3","nombre":"Delivery y envío"},{"id":"restaurantes-4","nombre":"Café y merienda"},{"id":"restaurantes-5","nombre":"Bar y salidas"}]},
  {"id":"vivienda","nombre":"Alquiler y vivienda","tipo":"gasto","mote":"Refugio","subcategorias":[{"id":"vivienda-1","nombre":"Alquiler"},{"id":"vivienda-2","nombre":"Expensas y administración"},{"id":"vivienda-3","nombre":"Mudanza"},{"id":"vivienda-4","nombre":"Mantenimiento del inmueble"},{"id":"vivienda-5","nombre":"Servicios inmobiliarios"}]},
  {"id":"servicios","nombre":"Luz, agua y gas","tipo":"gasto","mote":"Lumbre","subcategorias":[{"id":"servicios-1","nombre":"Electricidad"},{"id":"servicios-2","nombre":"Agua y saneamiento"},{"id":"servicios-3","nombre":"Gas doméstico"},{"id":"servicios-4","nombre":"Recolección de residuos"},{"id":"servicios-5","nombre":"Otros servicios del hogar"}]},
  {"id":"telecomunicaciones","nombre":"Internet y telefonía","tipo":"gasto","mote":"Mensajería","subcategorias":[{"id":"telecomunicaciones-1","nombre":"Internet del hogar"},{"id":"telecomunicaciones-2","nombre":"Plan de celular"},{"id":"telecomunicaciones-3","nombre":"Recargas móviles"},{"id":"telecomunicaciones-4","nombre":"Telefonía fija"},{"id":"telecomunicaciones-5","nombre":"TV por cable"}]},
  {"id":"transporte","nombre":"Transporte y movilidad","tipo":"gasto","mote":"Camino","subcategorias":[{"id":"transporte-1","nombre":"Colectivo y billetaje"},{"id":"transporte-2","nombre":"Taxi y aplicaciones"},{"id":"transporte-3","nombre":"Pasajes interurbanos"},{"id":"transporte-4","nombre":"Estacionamiento"},{"id":"transporte-5","nombre":"Peajes"},{"id":"transporte-6","nombre":"Bicicleta y movilidad"}]},
  {"id":"vehiculo","nombre":"Vehículo y combustible","tipo":"gasto","mote":"Montura","subcategorias":[{"id":"vehiculo-1","nombre":"Combustible"},{"id":"vehiculo-2","nombre":"Taller y mantenimiento"},{"id":"vehiculo-3","nombre":"Repuestos y neumáticos"},{"id":"vehiculo-4","nombre":"Lavado"},{"id":"vehiculo-5","nombre":"Compra de accesorios"},{"id":"vehiculo-6","nombre":"Inspección técnica"}]},
  {"id":"salud","nombre":"Salud y farmacia","tipo":"gasto","mote":"Pociones","subcategorias":[{"id":"salud-1","nombre":"Medicamentos"},{"id":"salud-2","nombre":"Consulta médica"},{"id":"salud-3","nombre":"Análisis y estudios"},{"id":"salud-4","nombre":"Odontología"},{"id":"salud-5","nombre":"Salud mental"},{"id":"salud-6","nombre":"Óptica y lentes"},{"id":"salud-7","nombre":"Tratamientos y rehabilitación"},{"id":"salud-8","nombre":"Copagos y coseguros"},{"id":"salud-9","nombre":"Urgencias y ambulancias"},{"id":"salud-10","nombre":"Aportes al IPS"},{"id":"salud-11","nombre":"Internación y cirugía"},{"id":"salud-12","nombre":"Maternidad y pediatría"}]},
  {"id":"cuidado-personal","nombre":"Cuidado personal y belleza","tipo":"gasto","mote":"Bienestar","subcategorias":[{"id":"cuidado-personal-1","nombre":"Higiene personal"},{"id":"cuidado-personal-2","nombre":"Peluquería y barbería"},{"id":"cuidado-personal-3","nombre":"Cosméticos y perfumería"},{"id":"cuidado-personal-4","nombre":"Manicura y estética"},{"id":"cuidado-personal-5","nombre":"Gimnasio y actividad física"}]},
  {"id":"ropa","nombre":"Ropa y calzado","tipo":"gasto","mote":"Manto","subcategorias":[{"id":"ropa-1","nombre":"Ropa"},{"id":"ropa-2","nombre":"Calzado"},{"id":"ropa-3","nombre":"Accesorios personales"},{"id":"ropa-4","nombre":"Uniformes"},{"id":"ropa-5","nombre":"Arreglos y costura"}]},
  {"id":"educacion","nombre":"Educación y cursos","tipo":"gasto","mote":"Estudios","subcategorias":[{"id":"educacion-1","nombre":"Colegio y guardería educativa"},{"id":"educacion-2","nombre":"Universidad"},{"id":"educacion-3","nombre":"Cursos y certificaciones"},{"id":"educacion-4","nombre":"Idiomas"},{"id":"educacion-5","nombre":"Libros y materiales"},{"id":"educacion-6","nombre":"Clases particulares"}]},
  {"id":"ocio","nombre":"Ocio, cultura y deportes","tipo":"gasto","mote":"Aventuras","subcategorias":[{"id":"ocio-1","nombre":"Cine y teatro"},{"id":"ocio-2","nombre":"Conciertos y eventos"},{"id":"ocio-3","nombre":"Libros y revistas recreativas"},{"id":"ocio-4","nombre":"Juegos y videojuegos"},{"id":"ocio-5","nombre":"Deportes y clubes"},{"id":"ocio-6","nombre":"Hobbies"}]},
  {"id":"streaming","nombre":"Streaming, música y TV digital","tipo":"gasto","mote":"Historias","subcategorias":[{"id":"streaming-1","nombre":"Películas y series"},{"id":"streaming-2","nombre":"Música"},{"id":"streaming-3","nombre":"Video y creadores"},{"id":"streaming-4","nombre":"Deportes en streaming"},{"id":"streaming-5","nombre":"Alquiler de contenido digital"}]},
  {"id":"software","nombre":"Software y servicios digitales","tipo":"gasto","mote":"Hechizos","subcategorias":[{"id":"software-1","nombre":"Ofimática y productividad"},{"id":"software-2","nombre":"Almacenamiento en la nube"},{"id":"software-3","nombre":"Diseño y edición"},{"id":"software-4","nombre":"Herramientas de inteligencia artificial"},{"id":"software-5","nombre":"Hosting y dominios"},{"id":"software-6","nombre":"Aplicaciones y licencias"}]},
  {"id":"tecnologia","nombre":"Tecnología y electrónica","tipo":"gasto","mote":"Artefactos","subcategorias":[{"id":"tecnologia-1","nombre":"Computadoras"},{"id":"tecnologia-2","nombre":"Celulares y tablets"},{"id":"tecnologia-3","nombre":"Accesorios tecnológicos"},{"id":"tecnologia-4","nombre":"Audio y video"},{"id":"tecnologia-5","nombre":"Reparación de equipos"}]},
  {"id":"hogar","nombre":"Compras y mantenimiento del hogar","tipo":"gasto","mote":"Morada","subcategorias":[{"id":"hogar-1","nombre":"Muebles y decoración"},{"id":"hogar-2","nombre":"Electrodomésticos"},{"id":"hogar-3","nombre":"Limpieza del hogar"},{"id":"hogar-4","nombre":"Ferretería y herramientas"},{"id":"hogar-5","nombre":"Jardinería"},{"id":"hogar-6","nombre":"Servicio doméstico"},{"id":"hogar-7","nombre":"Reparaciones del hogar"}]},
  {"id":"mascotas","nombre":"Mascotas y veterinaria","tipo":"gasto","mote":"Compañeros","subcategorias":[{"id":"mascotas-1","nombre":"Alimentos para mascotas"},{"id":"mascotas-2","nombre":"Veterinaria"},{"id":"mascotas-3","nombre":"Medicamentos veterinarios"},{"id":"mascotas-4","nombre":"Higiene y peluquería animal"},{"id":"mascotas-5","nombre":"Accesorios y juguetes"},{"id":"mascotas-6","nombre":"Guardería y cuidado animal"}]},
  {"id":"familia","nombre":"Familia y personas a cargo","tipo":"gasto","mote":"Vínculos","subcategorias":[{"id":"familia-1","nombre":"Pañales y artículos de bebé"},{"id":"familia-2","nombre":"Cuidado de niños"},{"id":"familia-3","nombre":"Cuidado de mayores"},{"id":"familia-4","nombre":"Apoyo familiar"},{"id":"familia-5","nombre":"Pensión alimentaria"},{"id":"familia-6","nombre":"Actividades infantiles"}]},
  {"id":"viajes","nombre":"Viajes y vacaciones","tipo":"gasto","mote":"Expediciones","subcategorias":[{"id":"viajes-1","nombre":"Vuelos"},{"id":"viajes-2","nombre":"Alojamiento turístico"},{"id":"viajes-3","nombre":"Pasajes de viaje"},{"id":"viajes-4","nombre":"Excursiones y actividades"},{"id":"viajes-5","nombre":"Equipaje"},{"id":"viajes-6","nombre":"Documentación de viaje"}]},
  {"id":"seguros","nombre":"Seguros y protección","tipo":"gasto","mote":"Escudo","subcategorias":[{"id":"seguros-1","nombre":"Seguro médico y medicina prepaga"},{"id":"seguros-2","nombre":"Seguro de vehículo"},{"id":"seguros-3","nombre":"Seguro de vivienda"},{"id":"seguros-4","nombre":"Seguro de vida"},{"id":"seguros-5","nombre":"Asistencia al viajero"},{"id":"seguros-6","nombre":"Accidentes personales"},{"id":"seguros-7","nombre":"Seguro de comercio y equipos"},{"id":"seguros-8","nombre":"Sepelio y asistencia familiar"}]},
  {"id":"impuestos","nombre":"Impuestos y trámites","tipo":"gasto","mote":"Tributos","subcategorias":[{"id":"impuestos-1","nombre":"Impuestos personales"},{"id":"impuestos-2","nombre":"Impuesto inmobiliario"},{"id":"impuestos-3","nombre":"Patente y habilitación"},{"id":"impuestos-4","nombre":"Tasas municipales"},{"id":"impuestos-5","nombre":"Documentos y trámites"},{"id":"impuestos-6","nombre":"Multas"}]},
  {"id":"regalos","nombre":"Regalos y donaciones","tipo":"gasto","mote":"Ofrendas","subcategorias":[{"id":"regalos-1","nombre":"Regalos"},{"id":"regalos-2","nombre":"Celebraciones"},{"id":"regalos-3","nombre":"Donaciones"},{"id":"regalos-4","nombre":"Ayuda a otras personas"}]},
  {"id":"trabajo","nombre":"Trabajo y actividad independiente","tipo":"gasto","mote":"Oficio","subcategorias":[{"id":"trabajo-1","nombre":"Materiales e insumos"},{"id":"trabajo-2","nombre":"Servicios profesionales"},{"id":"trabajo-3","nombre":"Publicidad"},{"id":"trabajo-4","nombre":"Herramientas de trabajo"},{"id":"trabajo-5","nombre":"Coworking y oficina"},{"id":"trabajo-6","nombre":"Envíos y logística"}]},
  {"id":"comisiones","nombre":"Comisiones e intereses","tipo":"gasto","mote":"Costos financieros","subcategorias":[{"id":"comisiones-1","nombre":"Comisiones de cuenta"},{"id":"comisiones-2","nombre":"Comisiones de tarjeta"},{"id":"comisiones-3","nombre":"Intereses de financiación"},{"id":"comisiones-4","nombre":"Comisiones de transferencia"},{"id":"comisiones-5","nombre":"Costos de cambio de moneda"},{"id":"comisiones-6","nombre":"Recargos y mora"}]},
  {"id":"otros-gastos","nombre":"Otros gastos","tipo":"gasto","mote":"Hallazgos","subcategorias":[{"id":"otros-gastos-1","nombre":"Gasto por clasificar"},{"id":"otros-gastos-2","nombre":"Pérdidas de efectivo"},{"id":"otros-gastos-3","nombre":"Otros gastos personales"}]},
  {"id":"sueldos","nombre":"Sueldo y remuneraciones","tipo":"ingreso","mote":"Recompensa","subcategorias":[{"id":"sueldos-1","nombre":"Sueldo"},{"id":"sueldos-2","nombre":"Aguinaldo"},{"id":"sueldos-3","nombre":"Bonos y comisiones"},{"id":"sueldos-4","nombre":"Horas extra"},{"id":"sueldos-5","nombre":"Vacaciones pagadas"}]},
  {"id":"honorarios","nombre":"Honorarios y trabajo independiente","tipo":"ingreso","mote":"Encargos","subcategorias":[{"id":"honorarios-1","nombre":"Servicios profesionales"},{"id":"honorarios-2","nombre":"Freelance"},{"id":"honorarios-3","nombre":"Clases particulares"},{"id":"honorarios-4","nombre":"Trabajos ocasionales"}]},
  {"id":"ventas","nombre":"Ventas y actividad comercial","tipo":"ingreso","mote":"Mercado","subcategorias":[{"id":"ventas-1","nombre":"Ventas de productos"},{"id":"ventas-2","nombre":"Venta de bienes usados"},{"id":"ventas-3","nombre":"Ingresos del emprendimiento"}]},
  {"id":"rendimientos","nombre":"Intereses y rendimientos","tipo":"ingreso","mote":"Frutos","subcategorias":[{"id":"rendimientos-1","nombre":"Intereses cobrados"},{"id":"rendimientos-2","nombre":"Dividendos"},{"id":"rendimientos-3","nombre":"Ganancia realizada de inversiones"}]},
  {"id":"alquileres","nombre":"Alquileres cobrados","tipo":"ingreso","mote":"Posada","subcategorias":[{"id":"alquileres-1","nombre":"Alquiler de inmueble"},{"id":"alquileres-2","nombre":"Alquiler de vehículo"},{"id":"alquileres-3","nombre":"Alquiler de equipos"}]},
  {"id":"pensiones","nombre":"Jubilación y pensiones","tipo":"ingreso","mote":"Descanso","subcategorias":[{"id":"pensiones-1","nombre":"Jubilación"},{"id":"pensiones-2","nombre":"Pensión recibida"},{"id":"pensiones-3","nombre":"Prestaciones y subsidios"}]},
  {"id":"ayudas","nombre":"Ayudas, regalos y premios","tipo":"ingreso","mote":"Obsequios","subcategorias":[{"id":"ayudas-1","nombre":"Ayuda familiar recibida"},{"id":"ayudas-2","nombre":"Regalos recibidos"},{"id":"ayudas-3","nombre":"Becas"},{"id":"ayudas-4","nombre":"Premios"}]},
  {"id":"otros-ingresos","nombre":"Otros ingresos","tipo":"ingreso","mote":"Hallazgos","subcategorias":[{"id":"otros-ingresos-1","nombre":"Regalías"},{"id":"otros-ingresos-2","nombre":"Herencias"},{"id":"otros-ingresos-3","nombre":"Indemnizaciones no salariales"},{"id":"otros-ingresos-4","nombre":"Otros ingresos por clasificar"}]},
]

/**
 * Bancos/financieras/billeteras tienen categorias vacías: son entidades para
 * cuentas, no destinos de consumo. Cobrar una comisión sí tiene su categoría.
 */
const PROVEEDORES_BASE: ProveedorCatalogo[] = [
  {"id":"citibank","nombre":"Citibank N.A.","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"banco-do-brasil","nombre":"Banco do Brasil","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"banco-nacion","nombre":"Banco de la Nación Argentina","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"itau","nombre":"Itaú Paraguay","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"sudameris","nombre":"Sudameris","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"gnb","nombre":"Banco GNB Paraguay","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"basa","nombre":"Banco BASA","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"continental","nombre":"Banco Continental","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"familiar","nombre":"Banco Familiar","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"atlas","nombre":"Banco Atlas","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"bancop","nombre":"Bancop","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"interfisa","nombre":"Interfisa Banco","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"solar","nombre":"Solar Banco","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"ueno","nombre":"ueno bank","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"zeta","nombre":"Zeta Banco","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"bnf","nombre":"Banco Nacional de Fomento","tipo":"banco","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"fpj","nombre":"Financiera Paraguayo Japonesa","tipo":"financiera","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"finlatina","nombre":"Finlatina","tipo":"financiera","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"tu-financiera","nombre":"Tu Financiera","tipo":"financiera","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"fic","nombre":"Financiera FIC","tipo":"financiera","categorias":[],"url":"https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396","verificado":true},
  {"id":"tigo-money","nombre":"Tigo Money","tipo":"billetera","categorias":[],"url":"https://ayuda.tigo.com.py/hc/centro-de-ayuda/articles/2570174965833411-funcionalidades-de-la-billetera-tigo-money","verificado":true},
  {"id":"personal-pay","nombre":"Personal Pay","tipo":"billetera","categorias":[],"url":"https://www.personal.com.py/billetera/index.html","verificado":true},
  {"id":"zimple","nombre":"Zimple","tipo":"billetera","categorias":[],"url":"https://www.zimple.com.py/app/termsConditions.html","verificado":true},
  {"id":"punto-farma","nombre":"Punto Farma","tipo":"farmacia","categorias":["salud","cuidado-personal","familia"],"url":"https://www.puntofarma.com.py/nosotros","verificado":true},
  {"id":"farmacenter","nombre":"Farmacenter","tipo":"farmacia","categorias":["salud","cuidado-personal","familia"],"url":"https://www.farmacenter.com.py/tiendas","verificado":true},
  {"id":"catedral","nombre":"Farmacia Catedral","tipo":"farmacia","categorias":["salud","cuidado-personal","familia"],"url":"https://www.farmaciacatedral.com.py/","verificado":true},
  {"id":"farmatotal","nombre":"Farmatotal","tipo":"farmacia","categorias":["salud","cuidado-personal","familia"],"url":"https://www.farmatotal.com.py/sucursales/","verificado":true},
  {"id":"stock","nombre":"Stock","tipo":"supermercado","categorias":["alimentacion","hogar","cuidado-personal"],"url":"https://www.stock.com.py/default.aspx","verificado":true},
  {"id":"superseis","nombre":"Superseis","tipo":"supermercado","categorias":["alimentacion","hogar","cuidado-personal"],"url":"https://www.superseis.com.py/","verificado":true},
  {"id":"salemma","nombre":"Salemma","tipo":"supermercado","categorias":["alimentacion","hogar","cuidado-personal"],"url":"https://salemma.com.py/","verificado":true},
  {"id":"casa-rica","nombre":"Casa Rica","tipo":"supermercado","categorias":["alimentacion","hogar","cuidado-personal"],"url":"https://www.casarica.com.py/","verificado":true},
  {"id":"arete","nombre":"Areté","tipo":"supermercado","categorias":["alimentacion","hogar","cuidado-personal"],"url":"https://www.arete.com.py/","verificado":true},
  {"id":"biggie","nombre":"Biggie","tipo":"supermercado","categorias":["alimentacion","hogar","cuidado-personal"],"url":"https://biggie.com.py/politica-de-privacidad","verificado":true},
  {"id":"fortis","nombre":"Fortis","tipo":"supermercado","categorias":["alimentacion","hogar","cuidado-personal"],"url":"https://www.fortis.com.py/","verificado":true},
  {"id":"real","nombre":"Supermercado Real","tipo":"supermercado","categorias":["alimentacion","hogar","cuidado-personal"],"url":"https://www.realonline.com.py/","verificado":true},
  {"id":"nissei","nombre":"Nissei","tipo":"retail","categorias":["tecnologia","hogar"],"url":"https://nissei.com/py/donde-estamos","verificado":true},
  {"id":"tupi","nombre":"Tupi","tipo":"retail","categorias":["hogar","tecnologia","ropa"],"url":"https://www.tupi.com.py/","verificado":true},
  {"id":"gonzalez-gimenez","nombre":"González Giménez","tipo":"retail","categorias":["hogar","tecnologia"],"url":"https://www.gonzalezgimenez.com.py/","verificado":true},
  {"id":"chacomer","nombre":"Chacomer","tipo":"retail","categorias":["vehiculo","hogar","tecnologia"],"url":"https://www.chacomer.com.py/","verificado":true},
  {"id":"inverfin","nombre":"Inverfin","tipo":"retail","categorias":["hogar","tecnologia","vehiculo"],"url":"https://inverfin.com.py/pages/sucursales","verificado":true},
  {"id":"bristol","nombre":"Bristol","tipo":"retail","categorias":["hogar","tecnologia"],"url":"https://www.bristol.com.py/","verificado":true},
  {"id":"shopping-china","nombre":"Shopping China","tipo":"retail","categorias":["tecnologia","ropa","hogar"],"url":"https://www.shoppingchina.com.py/","verificado":true},
  {"id":"luminotecnia","nombre":"Luminotecnia","tipo":"hogar","categorias":["hogar"],"url":"https://www.luminotecnia.com.py/","verificado":true},
  {"id":"semar","nombre":"Semar","tipo":"hogar","categorias":["hogar","trabajo"],"url":"https://www.semar.com.py/sucursales","verificado":true},
  {"id":"petropar","nombre":"Petropar","tipo":"combustible","categorias":["vehiculo"],"url":"https://www.petropar.gov.py/?page_id=12909","verificado":true},
  {"id":"copetrol","nombre":"Copetrol","tipo":"combustible","categorias":["vehiculo"],"url":"https://copetrol.com.py/estaciones","verificado":true},
  {"id":"shell","nombre":"Shell Paraguay","tipo":"combustible","categorias":["vehiculo"],"url":"https://www.shell.com.py/","verificado":true},
  {"id":"enex","nombre":"Enex","tipo":"combustible","categorias":["vehiculo"],"url":"https://www.enex.com.py/cobertura","verificado":true},
  {"id":"puma-energy","nombre":"Puma Energy","tipo":"combustible","categorias":["vehiculo"],"url":"https://pumaenergy.com/es/country/paraguay/","verificado":true},
  {"id":"petromax","nombre":"Petromax","tipo":"combustible","categorias":["vehiculo"],"url":"https://petromax.com.py/estaciones/","verificado":true},
  {"id":"ande","nombre":"ANDE","tipo":"servicio_publico","categorias":["servicios"],"url":"https://www.ande.gov.py/","verificado":true},
  {"id":"essap","nombre":"ESSAP","tipo":"servicio_publico","categorias":["servicios"],"url":"https://portal.essap.com.py/","verificado":true},
  {"id":"tigo","nombre":"Tigo","tipo":"telecom","categorias":["telecomunicaciones"],"url":"https://www.tigo.com.py/","verificado":true},
  {"id":"personal","nombre":"Personal","tipo":"telecom","categorias":["telecomunicaciones"],"url":"https://www.personal.com.py/","verificado":true},
  {"id":"claro","nombre":"Claro","tipo":"telecom","categorias":["telecomunicaciones"],"url":"https://www.claro.com.py/personas","verificado":true},
  {"id":"copaco","nombre":"COPACO","tipo":"telecom","categorias":["telecomunicaciones"],"url":"https://copaco.com.py/","verificado":true},
  {"id":"vox","nombre":"Vox","tipo":"telecom","categorias":["telecomunicaciones"],"url":"https://www.vox.com.py/","verificado":true},
  {"id":"neo","nombre":"NEO","tipo":"telecom","categorias":["telecomunicaciones"],"url":"https://www.neo.com.py/","verificado":true},
  {"id":"uber","nombre":"Uber","tipo":"transporte","categorias":["transporte"],"url":"https://www.uber.com/py/es/newsroom/","verificado":true},
  {"id":"bolt","nombre":"Bolt","tipo":"transporte","categorias":["transporte"],"url":"https://bolt.eu/es-py/driver/guide/categories/","verificado":true},
  {"id":"muv","nombre":"MUV","tipo":"transporte","categorias":["transporte"],"url":"https://muvapp.com/pasajeros.html","verificado":true},
  {"id":"jaha","nombre":"Jaha","tipo":"transporte","categorias":["transporte"],"url":"https://mopc.gov.py/viceministerios/viceministerio-de-transporte/preguntas-frecuentes/","verificado":true},
  {"id":"mas-tarjeta","nombre":"Más (billetaje)","tipo":"transporte","categorias":["transporte"],"url":"https://mopc.gov.py/viceministerios/viceministerio-de-transporte/preguntas-frecuentes/","verificado":true},
  {"id":"mcdonalds","nombre":"McDonald’s","tipo":"comida","categorias":["restaurantes"],"url":"https://www.mcdonalds.com.py/","verificado":true},
  {"id":"burger-king","nombre":"Burger King","tipo":"comida","categorias":["restaurantes"],"url":"https://www.burgerking.com.py/","verificado":true},
  {"id":"pedidosya","nombre":"PedidosYa","tipo":"comida","categorias":["restaurantes","alimentacion"],"url":"https://www.pedidosya.com.py/about/terminos-condiciones","verificado":true},
  {"id":"monchis","nombre":"Monchis","tipo":"comida","categorias":["restaurantes","alimentacion"],"url":"https://monchis.com.py/","verificado":true},
  {"id":"netflix","nombre":"Netflix","tipo":"streaming","categorias":["streaming"],"url":"https://www.netflix.com/py/","verificado":true},
  {"id":"spotify","nombre":"Spotify","tipo":"streaming","categorias":["streaming"],"url":"https://www.spotify.com/py/premium/","verificado":true},
  {"id":"disney-plus","nombre":"Disney+","tipo":"streaming","categorias":["streaming"],"url":"https://www.disneyplus.com/es-py","verificado":true},
  {"id":"hbo-max","nombre":"HBO Max","tipo":"streaming","categorias":["streaming"],"url":"https://www.tigo.com.py/premium/max","verificado":true},
  {"id":"universal-plus","nombre":"Universal+","tipo":"streaming","categorias":["streaming"],"url":"https://www.tigo.com.py/premium/universal-plus","verificado":true},
  {"id":"paramount-plus","nombre":"Paramount+","tipo":"streaming","categorias":["streaming"],"url":"https://www.tigo.com.py/premium/paramount-plus","verificado":true},
  {"id":"youtube-premium","nombre":"YouTube Premium","tipo":"streaming","categorias":["streaming"],"url":"https://support.google.com/youtube/answer/6307365?hl=en","verificado":true},
  {"id":"microsoft-365","nombre":"Microsoft 365","tipo":"software","categorias":["software"],"url":"https://www.microsoft.com/es-py/microsoft-365/p/microsoft-365-familia/cfq7ttc0k5dm","verificado":true},
  {"id":"google-one","nombre":"Google One","tipo":"software","categorias":["software"],"url":"https://support.google.com/googleone/answer/9080668?hl=es","verificado":true},
  {"id":"adobe-creative-cloud","nombre":"Adobe Creative Cloud","tipo":"software","categorias":["software"],"url":"https://www.adobe.com/content/dam/acom/en/products/creativecloud/cc/pdfs/cc-availability-matrix.pdf","verificado":true},
  {"id":"chatgpt","nombre":"ChatGPT","tipo":"software","categorias":["software"],"url":"https://help.openai.com/en/articles/7947663","verificado":true},
  {"id":"una","nombre":"Universidad Nacional de Asunción","tipo":"educacion","categorias":["educacion"],"url":"https://www.una.py/","verificado":true},
  {"id":"universidad-catolica","nombre":"Universidad Católica","tipo":"educacion","categorias":["educacion"],"url":"https://universidadcatolica.edu.py/sedes/","verificado":true},
  {"id":"americana","nombre":"Universidad Americana","tipo":"educacion","categorias":["educacion"],"url":"https://www.americana.edu.py/","verificado":true},
  {"id":"ccpa","nombre":"Centro Cultural Paraguayo Americano","tipo":"educacion","categorias":["educacion"],"url":"https://www.ccpa.edu.py/","verificado":true},
  {"id":"tiempo-mascotas","nombre":"Tiempo de Mascotas","tipo":"mascotas","categorias":["mascotas"],"url":"https://www.tiempodemascotas.com.py/nosotros","verificado":true},
  {"id":"mascotas-cia","nombre":"Mascotas y Cía.","tipo":"mascotas","categorias":["mascotas"],"url":"https://www.mascotas.com.py/asistencia/localizacion","verificado":true},
  {"id":"almacen-mascotas","nombre":"Almacén de Mascotas","tipo":"mascotas","categorias":["mascotas"],"url":"https://almacendemascotas.com.py/index.php","verificado":true},
]

/** La revisión especializada reemplaza las entradas financieras antiguas. */
export const PROVEEDORES: ProveedorCatalogo[] = [...new Map<string, ProveedorCatalogo>([
  ...PROVEEDORES_BASE.filter(p => !['banco','financiera','billetera'].includes(p.tipo)),
  ...PROVEEDORES_FINANCIEROS,
  ...PROVEEDORES_SALUD_SEGUROS,
  ...PROVEEDORES_COOPERATIVAS,
].map(p => [p.id,p] as const)).values()]
