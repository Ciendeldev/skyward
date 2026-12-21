# Cooperativas de ahorro y crédito de Paraguay

Revisión de fuentes: **19 de septiembre de 2026**. Archivo de datos: [cooperativas.ts](../src/catalogos/cooperativas.ts).

El catálogo incorpora **las 362 cooperativas del sector de ahorro y crédito del anexo de la Resolución INCOOP 477/2025**: 57 tipo A, 69 tipo B y 236 tipo C. Es completo respecto de ese sector y de ese documento. No se presenta como inventario de entidades operativas ni de productos disponibles en septiembre de 2026.

## Fuentes primarias y fechas

| Fuente oficial | Evidencia utilizada | Límite |
| --- | --- | --- |
| [Registro de Cooperativas del INCOOP](https://www.incoop.gov.py/?page_id=131) | La página enlaza la clasificación y tipificación 2025, la de 2024 y archivos históricos. | Un índice de documentos no certifica por sí solo la actividad actual de cada entidad. |
| [Publicación de la Resolución 477/2025](https://www.incoop.gov.py/?p=13627) | Publicada el **03/02/2026**, con enlace al documento de clasificación. | La fecha de publicación es distinta de la fecha de la resolución y del ejercicio usado para clasificar. |
| [Resolución 477/2025 y anexo, PDF de 28 páginas](https://www.incoop.gov.py/wp-content/uploads/2026/02/Resolucion-N%C2%B0-477-2025.pdf) | Firmada el **30/12/2025**. Art. 1: clasificación basada en activos al cierre del ejercicio **2024**. Art. 2: continuidad hasta la siguiente resolución conforme a parámetros del cierre 2025. Art. 3: entidades sin información oportuna mantienen la clasificación anterior, sin impedir medidas del regulador. Págs. 9–22: ahorro y crédito. Pág. 28: resumen de cantidades. | La clasificación no equivale a solvencia, oferta comercial, estado de una intervención ni autorización operativa verificada en 2026. No se interpreta el art. 2 como prueba de ausencia de normas posteriores. |
| [Balances de cooperativas de ahorro y crédito tipo A](https://www.incoop.gov.py/?page_id=10202) y [archivo diciembre 2025](https://www.incoop.gov.py/wp-content/uploads/2026/07/CAC-TIPO-A-MAR-A-DIC-2025.xlsm) | Hoja **Diciembre 2025**, encabezados **C2:BF2**: 56 denominaciones de cooperativas. Sirve para contrastar nombres breves y algunas siglas. | INCOOP aclara que los estados se publican como información referencial remitida por las propias entidades, sin validación ni certificación de DREI. Es una muestra de balances, no el padrón completo. No se usó para asignar solvencia, servicios o vigencia. |
| [Cooperativas canceladas 2024](https://www.incoop.gov.py/wp-content/uploads/2024/10/Cooperativas_Canceladas_2024.pdf) | Relación enlazada desde el registro, cuya actualización visible es **25/10/2024**. Se contrastaron sus números de registro con la transcripción. | No sustituye una búsqueda de cancelaciones, intervenciones o cambios posteriores en 2025–2026. Que un nombre no aparezca aquí no acredita actividad actual. |

Las URLs se consultaron en la fecha indicada. Se conservaron los años de cada evidencia; no se cambiaron por el año de consulta.

## Cobertura comprobada

| Sector de ahorro y crédito | Páginas del PDF | Filas incorporadas |
| --- | --- | ---: |
| Tipo A | 9–11 | 57 |
| Tipo B | 12–14 | 69 |
| Tipo C | 15–22 | 236 |
| **Total** | Control en página 28 | **362** |

Control por página: 9:20, 10:18, 11:19, 12:20, 13:25, 14:24, 15:25, 16:25, 17:30, 18:25, 19:30, 20:30, 21:35, 22:36.

El anexo completo resume 578 entidades. Se excluyeron de este archivo las 116 del sector de producción, las 76 de “demás tipos”, las 16 centrales, 6 federaciones y 2 confederaciones. La selección usa la **sectorización oficial de la tabla**, no la aparición de la expresión “ahorro y crédito” dentro de la denominación. Algunas entidades clasificadas como producción o demás tipos también incluyen esas palabras; no se trasladaron de sector por inferencia.

No se afirma que una entidad excluida carezca de servicios financieros. Para incorporar esas otras entidades debe conservarse su sector y comprobarse la oferta concreta, sin mezclarlas con este conjunto.

## Diferencia entre clasificación y balances

El listado de balances de diciembre 2025 contiene **56** encabezados de cooperativas tipo A. El anexo de clasificación contiene **57**. La denominación **Mcal. Francisco Solano López Ltda., registro INCOOP 1672**, figura en la página 11 de la resolución y no entre esos 56 encabezados.

Se mantuvo esa cooperativa porque el ámbito del catálogo es la clasificación, no la presentación de estados en una hoja concreta. La ausencia en el archivo de balances no se convierte en una cancelación, incumplimiento o cese de actividad supuesto.

El prefijo “AA” de los encabezados del balance no se incluye en los nombres visibles. No se extrajeron cifras patrimoniales, tasas, rentabilidades ni saldos.

## Contrato del catálogo

Exportación: `PROVEEDORES_COOPERATIVAS`, una lista de objetos con estos campos:

| Campo | Contenido y uso |
| --- | --- |
| `id` | `coop-incoop-{numeroRegistro}`. Identifica la referencia del catálogo; no una cuenta bancaria ni una afiliación del usuario. |
| `nombre` | Nombre breve legible, con `Ltda.` y sigla cuando facilita la identificación. El enlace conserva la denominación legal completa. |
| `tipo` | Siempre `cooperativa`. |
| `categorias` | `['comisiones']`, sugerencia para cargos; nunca clasificación automática de todos los movimientos de esa entidad. |
| `url` | PDF primario con ancla `#page=` a la página exacta del registro. |
| `verificado` | `true` significa que la **identidad y clasificación fechada fueron transcritas y contrastadas**. No significa autorización operativa actual, recomendación o cobertura de depósitos. |
| `registro` | Número INCOOP, clase, resolución, fecha, página, ejercicio de clasificación y fecha de consulta. |
| `cobertura` | Indica que la referencia es de clasificación 2025 y que no acredita actividad ni productos vigentes en 2026. |
| `numeroRegistro` | Número transcrito del anexo, para deduplicación y contraste. |
| `clasificacion` | `A`, `B` o `C` conforme a ese anexo. No es una calificación crediticia. |
| `paginaFuente` | Número de página del PDF, empezando en 1. |

En la interfaz, una etiqueta apropiada es **“Clasificación INCOOP 2025”**, con acceso a la fecha y fuente. No mostrar “habilitada”, “activa en 2026”, “segura”, “recomendada” ni un sello de disponibilidad comercial basado solamente en `verificado`.

Los nombres son etiquetas para búsqueda, no sustitutos de razones sociales en documentos contractuales. Se normalizaron espacios, mayúsculas y puntuación; las denominaciones extensas se abreviaron sin cambiar su identidad. CACEC, Coopensa, Coopersanjuba, Coopexsanjo, Coopejas, Coopasi y otras siglas se conservan para mejorar la búsqueda.

Si se combina este archivo con catálogos existentes, deduplicar primero por número INCOOP. Si otra fuente carece de él, revisar nombre y sigla antes de fusionar: un nombre parecido no basta. Mantener IDs que ya estén referenciados por datos del usuario mediante un mapa explícito de equivalencias; no reescribir sus movimientos.

La cooperativa **Funcionarios de la Aseguradora Tajy** se mantiene como cooperativa; no es una entrada de aseguradora por incluir ese término en su nombre. Tampoco se deben unir automáticamente cooperativas, sanatorios y empresas de medicina prepaga por compartir una marca o grupo.

## Registro financiero dentro de la app

Estas reglas son de modelado del software, no recomendaciones de contratación:

- Una cuenta de ahorro en una cooperativa es una cuenta del usuario. Mover dinero entre esa cuenta y su efectivo u otra cuenta propia es una transferencia.
- El desembolso de un préstamo aumenta la cuenta receptora y la deuda; no debe inflar los ingresos ordinarios.
- Un pago de préstamo puede separar principal, interés, comisiones y seguro. El principal reduce deuda; los cargos se categorizan por su naturaleza.
- Los aportes sociales requieren distinguir el derecho patrimonial que representan de una cuota o cargo no recuperable. No convertir todos los aportes en gasto por defecto.
- Un pago a una cooperativa puede tener varios conceptos. La sugerencia `comisiones` debe ser editable y no imponerse a ahorros, aportes, seguros o cuotas de préstamo.
- Proveedor, cuenta, obligación y movimiento son datos distintos. Elegir una cooperativa del catálogo no debe crear una cuenta, un préstamo o un recurrente.

Subcategorías sugeridas, sujetas a la estructura existente: comisiones de cooperativa; intereses de préstamo; cargos de transferencia; cuota de servicios o solidaridad cuando corresponda; seguro asociado al préstamo. “Ahorro”, “aporte de capital” y “amortización de principal” deben resolverse con los tipos de movimiento y patrimonio, sin forzarlos como gastos.

## Método y validación

El PDF oficial está escaneado. Se renderizaron las páginas del anexo para lectura visual; el reconocimiento local de texto se usó como apoyo y no reemplazó la revisión de nombres y números. El documento descargado tiene 28 páginas y 11.623.463 bytes. No se consultaron padrones privados ni listados de terceros.

El archivo `.xlsm` se leyó con Python/openpyxl en modo `read_only=True`, `data_only=True`, `keep_vba=False`. No se abrió en Excel, no se ejecutaron macros, no se evaluaron vínculos externos y no se modificó el libro. Solo se consultaron nombres de hojas y los encabezados de diciembre 2025.

Se comprobaron:

- 362 entradas y números INCOOP sin duplicados dentro de este conjunto.
- Distribución 57/69/236 y cantidades por página frente al resumen y a las tablas del PDF.
- URL de fuente, página y evidencia fechada en todas las entradas.
- Ausencia de números de registro del listado de cancelaciones 2024 consultado.
- Compilación TypeScript sin errores tras añadir el archivo.

Antes de ofrecer contratación, asociación o recomendaciones basadas en estado actual, hace falta una revisión distinta de vigencia y oferta comercial. Este catálogo solo ayuda a identificar la contraparte al registrar finanzas y conserva su procedencia.

