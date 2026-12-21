# Categorías y proveedores para finanzas personales en Paraguay

**Consulta: 19 de septiembre de 2026.** Resultado: **25 categorías de gasto, 8 de ingreso, 167 subcategorías y 85 proveedores**. Implementación de datos: [proveedores.ts](../src/catalogos/proveedores.ts). Este documento propone el catálogo; no crea cuentas, no migra movimientos y no modifica datos personales.

## Decisión de producto

El nombre principal debe explicar el destino del dinero: **“Salud y farmacia”**, con **“Pociones”** como texto temático secundario opcional. Un nombre de comercio, un banco y una periodicidad representan información diferente. La taxonomía siguiente es una propuesta de producto elaborada para esta app, no un catálogo oficial obligatorio ni una reproducción de la canasta del IPC. Se contrastó la amplitud del consumo de hogares con la [metodología del IPC del BCP](https://www.bcp.gov.py/en/web/institucional/w/indice-de-precios-al-consumidor-ipc-metodologia-base-diciembre-2017) y la [Encuesta de Ingresos y Gastos del INE](https://www.ine.gov.py/microdato/encuesta-de-ingresos-y-gastos-y-condiciones-de-vida-2011-12); las divisiones adicionales responden a decisiones que una persona necesita tomar dentro de la app.

| Dato | Pregunta que responde | Ejemplo |
| --- | --- | --- |
| Tipo de movimiento | ¿Entró, salió o se movió entre mis cuentas? | Gasto |
| Categoría y subcategoría | ¿Para qué se usó? | Salud y farmacia → Medicamentos |
| Comercio o proveedor | ¿A quién se pagó? | Farmacenter |
| Cuenta | ¿De dónde salió o dónde entró? | Mi tarjeta Itaú |
| Entidad de la cuenta | ¿Quién mantiene esa cuenta? | Itaú Paraguay |
| Frecuencia | ¿Se repetirá? | Mensual, anual, una vez |
| Etiqueta o proyecto | ¿Con qué contexto se relaciona? | Trabajo, vacaciones, compartido |
| Beneficio | ¿Hubo descuento o reintegro? | Reintegro pendiente asociado a esa compra |

Una compra en un supermercado puede ser comida, artículos de limpieza, pañales o alimento para mascotas. Comprar café en una estación de servicio tampoco convierte ese gasto en combustible. El catálogo **sugiere** categorías compatibles; la persona confirma. No agregar el mismo proveedor varias veces para cada categoría: un ID admite varias sugerencias.

“Suscripción” no debe absorber Netflix, seguro médico, gimnasio y software en una sola categoría. Es una frecuencia o propiedad del pago. Netflix se clasifica en streaming; Microsoft 365 en software; el gimnasio en cuidado personal; una póliza en seguros. Esa separación permite responder en qué se gastó realmente.

## Categorías de gasto propuestas

| ID estable | Nombre principal | Tema secundario | Subcategorías |
| --- | --- | --- | --- |
| `alimentacion` | Supermercado y alimentos | Provisiones | Compra general del súper; Carnicería y pescadería; Frutas y verduras; Panadería; Bebidas; Despensa y almacén |
| `restaurantes` | Restaurantes y delivery | Taberna | Restaurantes; Comida rápida; Delivery y envío; Café y merienda; Bar y salidas |
| `vivienda` | Alquiler y vivienda | Refugio | Alquiler; Expensas y administración; Mudanza; Mantenimiento del inmueble; Servicios inmobiliarios |
| `servicios` | Luz, agua y gas | Lumbre | Electricidad; Agua y saneamiento; Gas doméstico; Recolección de residuos; Otros servicios del hogar |
| `telecomunicaciones` | Internet y telefonía | Mensajería | Internet del hogar; Plan de celular; Recargas móviles; Telefonía fija; TV por cable |
| `transporte` | Transporte y movilidad | Camino | Colectivo y billetaje; Taxi y aplicaciones; Pasajes interurbanos; Estacionamiento; Peajes; Bicicleta y movilidad |
| `vehiculo` | Vehículo y combustible | Montura | Combustible; Taller y mantenimiento; Repuestos y neumáticos; Lavado; Compra de accesorios; Inspección técnica |
| `salud` | Salud y farmacia | Pociones | Medicamentos; Consulta médica; Análisis y estudios; Odontología; Salud mental; Óptica y lentes; Tratamientos y rehabilitación |
| `cuidado-personal` | Cuidado personal y belleza | Bienestar | Higiene personal; Peluquería y barbería; Cosméticos y perfumería; Manicura y estética; Gimnasio y actividad física |
| `ropa` | Ropa y calzado | Manto | Ropa; Calzado; Accesorios personales; Uniformes; Arreglos y costura |
| `educacion` | Educación y cursos | Estudios | Colegio y guardería educativa; Universidad; Cursos y certificaciones; Idiomas; Libros y materiales; Clases particulares |
| `ocio` | Ocio, cultura y deportes | Aventuras | Cine y teatro; Conciertos y eventos; Libros y revistas recreativas; Juegos y videojuegos; Deportes y clubes; Hobbies |
| `streaming` | Streaming, música y TV digital | Historias | Películas y series; Música; Video y creadores; Deportes en streaming; Alquiler de contenido digital |
| `software` | Software y servicios digitales | Hechizos | Ofimática y productividad; Almacenamiento en la nube; Diseño y edición; Herramientas de inteligencia artificial; Hosting y dominios; Aplicaciones y licencias |
| `tecnologia` | Tecnología y electrónica | Artefactos | Computadoras; Celulares y tablets; Accesorios tecnológicos; Audio y video; Reparación de equipos |
| `hogar` | Compras y mantenimiento del hogar | Morada | Muebles y decoración; Electrodomésticos; Limpieza del hogar; Ferretería y herramientas; Jardinería; Servicio doméstico; Reparaciones del hogar |
| `mascotas` | Mascotas y veterinaria | Compañeros | Alimentos para mascotas; Veterinaria; Medicamentos veterinarios; Higiene y peluquería animal; Accesorios y juguetes; Guardería y cuidado animal |
| `familia` | Familia y personas a cargo | Vínculos | Pañales y artículos de bebé; Cuidado de niños; Cuidado de mayores; Apoyo familiar; Pensión alimentaria; Actividades infantiles |
| `viajes` | Viajes y vacaciones | Expediciones | Vuelos; Alojamiento turístico; Pasajes de viaje; Excursiones y actividades; Equipaje; Documentación de viaje |
| `seguros` | Seguros y protección | Escudo | Seguro de salud; Seguro de vehículo; Seguro de vivienda; Seguro de vida; Asistencia al viajero |
| `impuestos` | Impuestos y trámites | Tributos | Impuestos personales; Impuesto inmobiliario; Patente y habilitación; Tasas municipales; Documentos y trámites; Multas |
| `regalos` | Regalos y donaciones | Ofrendas | Regalos; Celebraciones; Donaciones; Ayuda a otras personas |
| `trabajo` | Trabajo y actividad independiente | Oficio | Materiales e insumos; Servicios profesionales; Publicidad; Herramientas de trabajo; Coworking y oficina; Envíos y logística |
| `comisiones` | Comisiones e intereses | Costos financieros | Comisiones de cuenta; Comisiones de tarjeta; Intereses de financiación; Comisiones de transferencia; Costos de cambio de moneda; Recargos y mora |
| `otros-gastos` | Otros gastos | Hallazgos | Gasto por clasificar; Pérdidas de efectivo; Otros gastos personales |

Reglas para reducir solapamientos:

- **Vivienda** cubre alquiler, expensas y servicios relacionados con el inmueble; **hogar** cubre bienes, limpieza y reparación cotidiana. Una obra grande puede requerir un proyecto o tratamiento patrimonial propio, sin convertirla automáticamente en consumo.
- **Transporte** cubre servicios de movilidad y pasajes cotidianos; **vehículo** cubre uso y mantenimiento del propio. **Viajes** permite analizar una salida completa; las etiquetas pueden reunir sus gastos sin duplicarlos.
- **Tecnología** se reserva para equipos y reparación. **Software** cubre licencias y servicios digitales. **Streaming** cubre acceso a contenido.
- **Salud** cubre atención, tratamientos y farmacia. **Seguros** registra primas; el reintegro de una aseguradora se vincula al gasto cubierto.
- **Familia** recoge cuidados y apoyo a personas a cargo, sin obligar a duplicar su farmacia o colegio: una etiqueta “Hijo/a” puede atravesar categorías.
- **Trabajo** es para gastos asociados a actividad independiente que el usuario quiera separar. No convierte esta app en contabilidad fiscal ni deduce automáticamente impuestos.
- **Otros gastos** es una salida excepcional y revisable. No debe ser la categoría por defecto de todo comercio no reconocido.

## Categorías de ingreso propuestas

| ID estable | Nombre principal | Tema secundario | Subcategorías |
| --- | --- | --- | --- |
| `sueldos` | Sueldo y remuneraciones | Recompensa | Sueldo; Aguinaldo; Bonos y comisiones; Horas extra; Vacaciones pagadas |
| `honorarios` | Honorarios y trabajo independiente | Encargos | Servicios profesionales; Freelance; Clases particulares; Trabajos ocasionales |
| `ventas` | Ventas y actividad comercial | Mercado | Ventas de productos; Venta de bienes usados; Ingresos del emprendimiento |
| `rendimientos` | Intereses y rendimientos | Frutos | Intereses cobrados; Dividendos; Ganancia realizada de inversiones |
| `alquileres` | Alquileres cobrados | Posada | Alquiler de inmueble; Alquiler de vehículo; Alquiler de equipos |
| `pensiones` | Jubilación y pensiones | Descanso | Jubilación; Pensión recibida; Prestaciones y subsidios |
| `ayudas` | Ayudas, regalos y premios | Obsequios | Ayuda familiar recibida; Regalos recibidos; Becas; Premios |
| `otros-ingresos` | Otros ingresos | Hallazgos | Regalías; Herencias; Indemnizaciones no salariales; Otros ingresos por clasificar |

Usar la entrada efectiva de dinero que la persona registra; no inventar remuneraciones brutas, retenciones ni rendimientos por valorizaciones no realizadas. Conservar categorías históricas del usuario aunque no coincidan con esta propuesta.

## Operaciones que no deben convertirse en categorías de consumo

Estas son reglas funcionales propuestas para mantener coherencia entre movimientos, saldos e informes:

- **Transferencia propia, compra de divisas, retiro de cajero y aporte a ahorro:** cambio de ubicación o composición del patrimonio. La comisión asociada sí puede ser gasto en “Comisiones e intereses”.
- **Pago de tarjeta:** reduce la deuda de tarjeta y el saldo de la cuenta de origen. No registrar otra vez el gasto ya reconocido al comprar.
- **Préstamo recibido:** entrada de efectivo con deuda asociada, no sueldo ni ingreso económico. Devolver capital reduce deuda; intereses y comisiones sí se clasifican como gasto.
- **Reembolso de una compra y reintegro acreditado:** vincular al gasto original, evitando mostrar un ingreso ordinario además de reducir el costo del gasto. La categoría histórica “Reintegros” no se debe borrar: requiere conservar su semántica y sus enlaces.
- **Gasto compartido:** distinguir desembolso total de costo personal. Una devolución de otra persona no constituye una venta ni un sueldo.
- **Saldo inicial y corrección de saldo:** identificar como ajuste, sin inventar ingresos o gastos de consumo.

Ejemplo: farmacia por Gs. 100.000 pagada con tarjeta y reembolso acreditado de Gs. 20.000 debe dejar un costo personal neto de Gs. 80.000. Pagar después la tarjeta no agrega otro gasto de Gs. 100.000. El comercio continúa siendo la farmacia; la entidad de la cuenta puede ser un banco.

## Criterio de verificación y límites

Cada fila del archivo tiene `id`, `nombre`, `tipo`, `categorias`, `url` y `verificado`. **“Verificado” significa que una fuente primaria sostiene la identidad y el rubro o la presencia/disponibilidad en Paraguay al consultar.** No certifica calidad, cobertura en cada ciudad, disponibilidad de un producto, aceptación de una tarjeta ni habilitación de cada sucursal. La fecha de consulta no sustituye la fecha de publicación de cada fuente.

El campo `url` es **evidencia oficial**, no necesariamente el comercio electrónico del proveedor: los bancos remiten al BCP, el billetaje al MOPC y algunas plataformas a la ayuda oficial o a su distribuidor local. No se incluyen precios, promociones, porcentajes de reintegro ni datos personales. El catálogo no es exhaustivo y debe permitir agregar proveedores propios, además de buscar por nombre.

La evidencia de plataformas internacionales confirma el servicio o su distribución local. No implica que todos sus planes o métodos de cobro estén disponibles: la página de ChatGPT confirma acceso por país; Adobe publica una matriz por producto/canal; HBO Max, Universal+ y Paramount+ se verifican mediante sus páginas de comercialización en Tigo Paraguay. Evitar crear suscripciones, fechas de cobro o importes automáticamente.

## Entidades financieras: contraste obligatorio con BCP

El [listado enlazado desde Entidades Supervisadas del BCP](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) enumera 16 bancos y 4 financieras, y separa las entidades de medios de pagos electrónicos. La lista consultada identifica la fusión por absorción de Banco Río con Banco Continental: no presentar ambos como dos bancos actuales independientes. Los nombres activos del listado son ueno bank y Zeta Banco; no añadir por memoria marcas financieras antiguas como entidades actuales separadas.

Estar en un registro no demuestra que un producto minorista esté abierto para nuevas altas. **Prex se dejó fuera** del selector de billeteras disponibles porque el BCP publicó una [prórroga para iniciar operaciones en agosto de 2026](https://www.bcp.gov.py/documents/20117/2438906/Resoluci%C3%B3n%2B16%2Bacta%2B38.pdf/9553827e-9408-df90-a4bb-15d44bf3e30b?t=1787943301681.pdf). No se infiere apertura comercial a partir de su autorización. Tampoco se convierten procesadores de pagos, redes de cobranza o cooperativas en bancos por similitud de nombre.

Para seleccionar entidad al crear una cuenta, filtrar `banco | financiera | billetera`. Todas esas filas llevan `categorias: []`: el banco no determina en qué se gastó. El catálogo no abre cuentas bancarias ni conecta servicios externos.

## Proveedores y evidencia

### Bancos (16)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| Citibank N.A. | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Banco do Brasil | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Banco de la Nación Argentina | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Itaú Paraguay | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Sudameris | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Banco GNB Paraguay | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Banco BASA | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Banco Continental | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Banco Familiar | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Banco Atlas | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Bancop | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Interfisa Banco | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Solar Banco | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| ueno bank | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Zeta Banco | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Banco Nacional de Fomento | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |

### Financieras (4)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| Financiera Paraguayo Japonesa | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Finlatina | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Tu Financiera | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |
| Financiera FIC | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.bcp.gov.py/documents/20117/319021/20260320%2BLISTADO%2BDE%2BENTIDADES%2BSUPERVISADAS.pdf/72d9cd46-9945-f2d2-b40a-d2d5fb34345d?t=1780412378396) |

### Billeteras (3)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| Tigo Money | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://ayuda.tigo.com.py/hc/centro-de-ayuda/articles/2570174965833411-funcionalidades-de-la-billetera-tigo-money) |
| Personal Pay | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.personal.com.py/billetera/index.html) |
| Zimple | Entidad para cuentas; sin categoría de consumo | [Fuente oficial](https://www.zimple.com.py/app/termsConditions.html) |

### Farmacias (4)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| Punto Farma | Salud y farmacia; Cuidado personal y belleza; Familia y personas a cargo | [Fuente oficial](https://www.puntofarma.com.py/nosotros) |
| Farmacenter | Salud y farmacia; Cuidado personal y belleza; Familia y personas a cargo | [Fuente oficial](https://www.farmacenter.com.py/tiendas) |
| Farmacia Catedral | Salud y farmacia; Cuidado personal y belleza; Familia y personas a cargo | [Fuente oficial](https://www.farmaciacatedral.com.py/) |
| Farmatotal | Salud y farmacia; Cuidado personal y belleza; Familia y personas a cargo | [Fuente oficial](https://www.farmatotal.com.py/sucursales/) |

### Supermercados y despensas (8)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| Stock | Supermercado y alimentos; Compras y mantenimiento del hogar; Cuidado personal y belleza | [Fuente oficial](https://www.stock.com.py/default.aspx) |
| Superseis | Supermercado y alimentos; Compras y mantenimiento del hogar; Cuidado personal y belleza | [Fuente oficial](https://www.superseis.com.py/) |
| Salemma | Supermercado y alimentos; Compras y mantenimiento del hogar; Cuidado personal y belleza | [Fuente oficial](https://salemma.com.py/) |
| Casa Rica | Supermercado y alimentos; Compras y mantenimiento del hogar; Cuidado personal y belleza | [Fuente oficial](https://www.casarica.com.py/) |
| Areté | Supermercado y alimentos; Compras y mantenimiento del hogar; Cuidado personal y belleza | [Fuente oficial](https://www.arete.com.py/) |
| Biggie | Supermercado y alimentos; Compras y mantenimiento del hogar; Cuidado personal y belleza | [Fuente oficial](https://biggie.com.py/politica-de-privacidad) |
| Fortis | Supermercado y alimentos; Compras y mantenimiento del hogar; Cuidado personal y belleza | [Fuente oficial](https://www.fortis.com.py/) |
| Supermercado Real | Supermercado y alimentos; Compras y mantenimiento del hogar; Cuidado personal y belleza | [Fuente oficial](https://www.realonline.com.py/) |

### Tiendas y electrónica (7)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| Nissei | Tecnología y electrónica; Compras y mantenimiento del hogar | [Fuente oficial](https://nissei.com/py/donde-estamos) |
| Tupi | Compras y mantenimiento del hogar; Tecnología y electrónica; Ropa y calzado | [Fuente oficial](https://www.tupi.com.py/) |
| González Giménez | Compras y mantenimiento del hogar; Tecnología y electrónica | [Fuente oficial](https://www.gonzalezgimenez.com.py/) |
| Chacomer | Vehículo y combustible; Compras y mantenimiento del hogar; Tecnología y electrónica | [Fuente oficial](https://www.chacomer.com.py/) |
| Inverfin | Compras y mantenimiento del hogar; Tecnología y electrónica; Vehículo y combustible | [Fuente oficial](https://inverfin.com.py/pages/sucursales) |
| Bristol | Compras y mantenimiento del hogar; Tecnología y electrónica | [Fuente oficial](https://www.bristol.com.py/) |
| Shopping China | Tecnología y electrónica; Ropa y calzado; Compras y mantenimiento del hogar | [Fuente oficial](https://www.shoppingchina.com.py/) |

### Hogar y ferretería (2)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| Luminotecnia | Compras y mantenimiento del hogar | [Fuente oficial](https://www.luminotecnia.com.py/) |
| Semar | Compras y mantenimiento del hogar; Trabajo y actividad independiente | [Fuente oficial](https://www.semar.com.py/sucursales) |

### Estaciones de servicio (6)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| Petropar | Vehículo y combustible | [Fuente oficial](https://www.petropar.gov.py/?page_id=12909) |
| Copetrol | Vehículo y combustible | [Fuente oficial](https://copetrol.com.py/estaciones) |
| Shell Paraguay | Vehículo y combustible | [Fuente oficial](https://www.shell.com.py/) |
| Enex | Vehículo y combustible | [Fuente oficial](https://www.enex.com.py/cobertura) |
| Puma Energy | Vehículo y combustible | [Fuente oficial](https://pumaenergy.com/es/country/paraguay/) |
| Petromax | Vehículo y combustible | [Fuente oficial](https://petromax.com.py/estaciones/) |

### Servicios públicos (2)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| ANDE | Luz, agua y gas | [Fuente oficial](https://www.ande.gov.py/) |
| ESSAP | Luz, agua y gas | [Fuente oficial](https://portal.essap.com.py/) |

### Internet y telefonía (6)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| Tigo | Internet y telefonía | [Fuente oficial](https://www.tigo.com.py/) |
| Personal | Internet y telefonía | [Fuente oficial](https://www.personal.com.py/) |
| Claro | Internet y telefonía | [Fuente oficial](https://www.claro.com.py/personas) |
| COPACO | Internet y telefonía | [Fuente oficial](https://copaco.com.py/) |
| Vox | Internet y telefonía | [Fuente oficial](https://www.vox.com.py/) |
| NEO | Internet y telefonía | [Fuente oficial](https://www.neo.com.py/) |

### Transporte (5)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| Uber | Transporte y movilidad | [Fuente oficial](https://www.uber.com/py/es/newsroom/) |
| Bolt | Transporte y movilidad | [Fuente oficial](https://bolt.eu/es-py/driver/guide/categories/) |
| MUV | Transporte y movilidad | [Fuente oficial](https://muvapp.com/pasajeros.html) |
| Jaha | Transporte y movilidad | [Fuente oficial](https://mopc.gov.py/viceministerios/viceministerio-de-transporte/preguntas-frecuentes/) |
| Más (billetaje) | Transporte y movilidad | [Fuente oficial](https://mopc.gov.py/viceministerios/viceministerio-de-transporte/preguntas-frecuentes/) |

### Comida y delivery (4)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| McDonald’s | Restaurantes y delivery | [Fuente oficial](https://www.mcdonalds.com.py/) |
| Burger King | Restaurantes y delivery | [Fuente oficial](https://www.burgerking.com.py/) |
| PedidosYa | Restaurantes y delivery; Supermercado y alimentos | [Fuente oficial](https://www.pedidosya.com.py/about/terminos-condiciones) |
| Monchis | Restaurantes y delivery; Supermercado y alimentos | [Fuente oficial](https://monchis.com.py/) |

### Streaming y música (7)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| Netflix | Streaming, música y TV digital | [Fuente oficial](https://www.netflix.com/py/) |
| Spotify | Streaming, música y TV digital | [Fuente oficial](https://www.spotify.com/py/premium/) |
| Disney+ | Streaming, música y TV digital | [Fuente oficial](https://www.disneyplus.com/es-py) |
| HBO Max | Streaming, música y TV digital | [Fuente oficial](https://www.tigo.com.py/premium/max) |
| Universal+ | Streaming, música y TV digital | [Fuente oficial](https://www.tigo.com.py/premium/universal-plus) |
| Paramount+ | Streaming, música y TV digital | [Fuente oficial](https://www.tigo.com.py/premium/paramount-plus) |
| YouTube Premium | Streaming, música y TV digital | [Fuente oficial](https://support.google.com/youtube/answer/6307365?hl=en) |

### Software y servicios digitales (4)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| Microsoft 365 | Software y servicios digitales | [Fuente oficial](https://www.microsoft.com/es-py/microsoft-365/p/microsoft-365-familia/cfq7ttc0k5dm) |
| Google One | Software y servicios digitales | [Fuente oficial](https://support.google.com/googleone/answer/9080668?hl=es) |
| Adobe Creative Cloud | Software y servicios digitales | [Fuente oficial](https://www.adobe.com/content/dam/acom/en/products/creativecloud/cc/pdfs/cc-availability-matrix.pdf) |
| ChatGPT | Software y servicios digitales | [Fuente oficial](https://help.openai.com/en/articles/7947663) |

### Educación (4)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| Universidad Nacional de Asunción | Educación y cursos | [Fuente oficial](https://www.una.py/) |
| Universidad Católica | Educación y cursos | [Fuente oficial](https://universidadcatolica.edu.py/sedes/) |
| Universidad Americana | Educación y cursos | [Fuente oficial](https://www.americana.edu.py/) |
| Centro Cultural Paraguayo Americano | Educación y cursos | [Fuente oficial](https://www.ccpa.edu.py/) |

### Mascotas (3)

| Proveedor | Categorías sugeridas | Evidencia primaria consultada |
| --- | --- | --- |
| Tiempo de Mascotas | Mascotas y veterinaria | [Fuente oficial](https://www.tiempodemascotas.com.py/nosotros) |
| Mascotas y Cía. | Mascotas y veterinaria | [Fuente oficial](https://www.mascotas.com.py/asistencia/localizacion) |
| Almacén de Mascotas | Mascotas y veterinaria | [Fuente oficial](https://almacendemascotas.com.py/index.php) |

## Recomendaciones para integrar sin perder historial

1. Mantener separados los IDs estables del catálogo y los IDs numéricos de IndexedDB. No reutilizar un ID existente para una categoría con otra finalidad.
2. Mostrar nombres claros en selectores, informes y presupuestos; el mote temático va después y puede ocultarse. Buscar por ambos, con normalización de acentos.
3. Presentar categorías principales primero y sus subcategorías al elegirlas, con favoritos y búsqueda. Mostrar las 167 opciones juntas haría más lenta la carga.
4. Permitir comercio libre además del catálogo. Guardar el texto histórico junto al ID opcional de proveedor, para que un cambio de marca no reescriba movimientos pasados.
5. En compras mixtas, permitir confirmar otra categoría y, cuando exista el flujo, dividir el importe entre categorías. Las sugerencias de `categorias` no son exclusiones.
6. No agregar cuentas reales ni ejemplos a la base personal por instalar este archivo. La selección de banco, tipo de cuenta, moneda y saldo inicial es explícita.
7. Para ampliar categorías existentes, preservar categorías propias, presupuestos, padre/hijo y movimientos relacionados. No borrar “Provisiones” ni trasladar todo “Magia inútil” a otra finalidad sin revisión.
8. Ofrecer revisión de coincidencias entre nombre y mote antes de combinar categorías; por ejemplo, la antigua “Refugio” mezcla alquiler y servicios que ahora conviene distinguir.
9. No propagar un monto de ejemplo, una promoción antigua o un cobro periódico al elegir un proveedor. Se eligen identidad y sugerencias; el usuario completa sus condiciones.
10. Revisar periódicamente fuentes financieras y marcas, registrando fecha de verificación. Una fuente caída requiere revisión, no un proveedor inventado ni una sustitución silenciosa.

## Condiciones de aceptación

- “Farmacenter” se encuentra como farmacia y puede asociarse a “Salud y farmacia → Medicamentos”; “Pociones” nunca es la única etiqueta visible.
- “ANDE” ofrece electricidad; “ESSAP”, agua; “Tigo” permanece distinto de “Tigo Money”, y “Personal” de “Personal Pay”.
- “Itaú Paraguay” aparece como entidad al crear una cuenta; no como categoría obligatoria de un gasto.
- Netflix y Microsoft 365 quedan separados en streaming y software, aunque ambos sean mensuales.
- Un comercio mixto permite cambiar la sugerencia de categoría; la selección de proveedor no cambia un importe ya escrito.
- El listado tiene 85 IDs únicos y todas sus referencias de categorías resuelven en las 33 propuestas. Sus enlaces usan HTTPS y conservan la fuente verificable.
- Los datos personales y sus IDs permanecen intactos; la carga del módulo sólo expone constantes.

