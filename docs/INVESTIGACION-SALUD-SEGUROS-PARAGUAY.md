# Salud y seguros de Paraguay: catálogo y alcance de la evidencia

Fecha de consulta: **19 de septiembre de 2026**. Investigación para configurar una app de finanzas personales; no compara calidad asistencial, recomienda pólizas ni certifica habilitaciones sanitarias.

## Resultado entregado

Archivo: `src/catalogos/saludSeguros.ts`. Exporta `PROVEEDORES_SALUD_SEGUROS` con **117 referencias**:

| Grupo | Registros | Alcance real |
| --- | ---: | --- |
| Aseguradoras | 35 | Las 35 referencias de las siete páginas de la nómina BCP de septiembre de 2026. |
| Seguros médicos y medicina prepaga | 75 | 74 referencias de auditorías SUPSALUD de 2025, deduplicadas, más SERMED con oferta institucional propia. No constituye un padrón completo de habilitaciones vigentes. |
| Salud pública / seguridad social | 2 | IPS y red MSPBS, separados entre sí y del sector privado. |
| Prestadores clínicos / diagnóstico | 5 | CMB, IPN, Iribas, Imagix y Hospital San Lucas de Pedro Juan Caballero. Selección verificada de identidad, no censo nacional. |

**57 registros tienen `verificado: true`; 60 son referencias históricas pendientes.** El indicador true respalda la identidad, rubro y presencia en la nómina BCP actual u oferta institucional consultada. **No equivale a “seguro habilitado hoy”, plan disponible para cualquier persona, calidad garantizada ni cobertura en todas las ciudades.** Las entradas false no deben presentarse como altas verificadas. Si el panel las incluye, identificarlas como “Referencia SUPSALUD 2025 · verificar vigencia” y separarlas de las ofertas actuales.

Los campos `registro` y `cobertura` forman parte de la evidencia del registro: no descartarlos al integrarlo. No se obtuvieron certificados de habilitación sanitarios individuales vigentes de las 75 referencias médicas. Una oferta publicada en una web tampoco reemplaza ese certificado.

No se añadieron planes comerciales como empresas distintas. Grupo Idem S.A. e Infoco S.A. aparecen bajo EPEM en filas separadas del regulador: se mantienen las denominaciones legales para cotejar el emisor real de la factura, sin afirmar que sean la misma persona jurídica. Asociación Paraguaya de los Adventistas y SAMAP Hohenau también conservan las referencias de la fuente; antes de agruparlas como un único emisor hace falta cotejar la razón social/RUC. Los conteos son **referencias**, no empresas jurídicas únicas certificadas.

## Fuentes del regulador y límites

1. [BCP: entidades supervisadas de seguros](https://www.bcp.gov.py/en/entidades-supervisadas1) enlaza a [Compañías de Seguros](https://www.bcp.gov.py/web/institucional/companias-de-seguros). Se consultó la [nómina de septiembre de 2026](https://www.bcp.gov.py/documents/20117/261172/COMPA%C3%91%C3%8DAS%2BDE%2BSEGUROS%2B-%2BSET.%2B2026%2B%281%29.pdf/003cf956-7c3e-c1c3-3f77-6b8217525f68?t=1789067081751), siete páginas. Sirve para identidad y presencia en el directorio regulatorio; no prueba que cada compañía comercialice medicina prepaga o un ramo médico. Por eso todas están en `aseguradora`, categoría sugerida `seguros`, sin adjudicarles cobertura sanitaria.
2. [SUPSALUD: Auditorías Contables 2025](https://superintendenciadesalud.gov.py/auditorias-contables-2025/) contiene **79 filas**, con tres repeticiones por actividades distintas: ASISMED, Mediplan/Medilife y Canusa/Preven Med. Son 76 referencias nominales antes de exclusiones. Se quitaron Canusa y Docto: quedan 74. Los números en `registro` permiten volver a la fila fuente. Se normalizaron espacios, mayúsculas y erratas evidentes de transcripción; no se inventaron números de licencia.
3. [Respuesta oficial al Senado del 31 de marzo de 2025](https://silpy.congreso.gov.py/web/descarga/respuestapedidoinforme-148824?preview=), páginas 2–3: informa 82 EMPP activas en esa fecha y nueve con sucursales. El detalle nominal y contratos se remitieron en medio magnético, y **no aparecen en las tres páginas públicas consultadas**. No es válido extrapolar ese total a septiembre de 2026 ni fingir que la tabla de auditorías contiene todo el padrón.
4. [Registro de EPSS](https://superintendenciadesalud.gov.py/registro-de-epss/) separa los requisitos de empresas de medicina prepaga de los establecimientos con/sin internación, diagnóstico, odontología y otros prestadores. Aparecer como clínica o en una cartilla no convierte al establecimiento en emisor de seguro.
5. [Resoluciones de interés general](https://superintendenciadesalud.gov.py/resoluciones-de-interes-general/) publica la resolución SG 656 que atribuye a SUPSALUD el registro y habilitación de medicina prepaga/seguro médico. La misma página publica las resoluciones **142/2024 (Canusa)** y **143/2024 (Livi)** sobre clausura definitiva y cancelación de inscripción.
6. [Resoluciones institucionales](https://superintendenciadesalud.gov.py/resoluciones-insitucionales/) publica **661/2025**, suspensión de nuevas afiliaciones de Docto S.R.L., y **662/2025**, apertura de sumario. También publica **171/2025**, apertura de sumario a Intermed de Grupo Guide, y **107/2025**, que declara a AMI libre de responsabilidad administrativa y establece presentación contable temporal. **Apertura de sumario no equivale a sanción firme, culpabilidad ni clausura.** Intermed permanece como referencia pendiente; no se adjudica un resultado no publicado.
7. La resolución 199 de bajas definitivas aparece en el índice institucional, pero el PDF enlazado devolvió 404 en la consulta. No se dedujo su lista de afectados. No se afirma haber comprobado exhaustivamente todas las bajas ni las habilitaciones de cada entrada.

No se encontró un padrón público nominal completo con certificados individuales y vigencia 2026 que pudiera contrastarse íntegramente. No se contactó a las entidades ni al regulador. Las exclusiones son conservadoras para sugerencias de contratación: no afirman que la situación de cada entidad no haya cambiado después. Si una persona ya tiene movimientos de un proveedor excluido, **no borrar su historial ni impedir el nombre manual**.

## Aseguradoras: cobertura del directorio BCP

Nombres comerciales para búsqueda; razón social, ramos y pólizas deben comprobarse antes de contratar. No se mezclan con los bancos de nombre parecido.

| Página de la nómina | Referencias incluidas |
| --- | --- |
| 1 | Alianza Garantía; Aseguradora del Este (AESA); Aseguradora Tajy; Aseguradora Yacyretá; Atalaya Seguros |
| 2 | Atlas Seguros; Cenit Seguros; Central Seguros; El Comercio Paraguayo; El Productor Seguros; El Sol Seguros |
| 3 | Familiar Seguros; Fénix Seguros; Intercontinental Seguros; Itaú Seguros; La Agrícola Seguros |
| 4 | La Consolidada; La Independencia Seguros; La Meridional Paraguaya; La Paraguaya Seguros; La Rural Seguros |
| 5 | MAPFRE Paraguay; Interfisa Seguros; Panal Seguros; Patria Seguros; Sudameris Seguros |
| 6 | Royal Seguros; Rumbos Seguros; Sancor Seguros Paraguay; Seguros Chaco; Seguridad Seguros |
| 7 | Seguros Generales (SEGESA); Tu Seguros; ueno seguros; BASA Seguros |

No se agregaron por memoria compañías que no figuran en esta nómina. No se creó una opción por cada póliza, sucursal, agente o grupo coasegurador.

## Medicina prepaga con oferta o servicio institucional contrastado

La tabla identifica evidencia comercial/operativa actual consultada; no significa que hayamos comprobado la licencia sanitaria vigente. La columna de límites evita convertir una publicidad general en una promesa contractual.

| Referencia | Fuente primaria | Qué respalda / límite |
| --- | --- | --- |
| ASISMED S.A. | [Sitio institucional](https://www.asismed.com.py/planes.php) | Planes ambulatorios, internación y otras prestaciones según contrato; guías generales y exclusivas diferentes. |
| Medilife — Mediplan S.A. | [Sitio institucional](https://www.medilifeparaguay.com/medicina-pre-paga.html) | Ofrece planes Inicial, Esencial, Vital, Integral y para tercera edad; servicios y límites dependen del plan. |
| Cooperativa Unimed Alto Paraná | [Sitio institucional](https://unimed.com.py/) | Publica planes y red de profesionales, sanatorios y laboratorios; verificar cartilla del contrato y ciudad. |
| SPS — Coomecipar | [Sitio institucional](https://www.sps.org.py/Planes) | Medicina prepaga de Coomecipar abierta a la comunidad; planes individuales, familiares y por edades con condiciones propias. |
| El Buen Samaritano S.A. (EBSA) | [Sitio institucional](https://ebsa.com.py/) | Ofrece medicina prepaga con Centro Médico Bautista y prestadores; algunos planes restringen la atención al CMB. |
| OAMI S.A. | [Sitio institucional](https://www.oami.com.py/) | Ofrece planes de medicina prepaga; red y prestaciones dependen del plan contratado. |
| San Lucas Medicina Prepaga S.A. | [Sitio institucional](https://www.sanlucas.com.py/) | Publica medicina prepaga familiar, empresarial y maternidad; distinguir de la atención particular del sanatorio. |
| Saludy — Semedy S.A. | [Sitio institucional](https://saludy.com.py/) | Ofrece planes individuales, familiares, infantiles, maternidad y empresariales; alcance sujeto al contrato. |
| Fleming S.A. | [Sitio institucional](https://guiamedica.fleming.com.py/FlemingVisas/consultas.jsp) | Guía médica consultable por especialidad, departamento y ciudad; no se validaron condiciones de cada plan. |
| Promedent S.A. — Odontos | [Sitio institucional](https://odontos.com.py/) | Prepago odontológico; no equivale a cobertura médica general ni internación. |
| Protección Médica S.A. — Promed | [Sitio institucional](https://promed.com.py/planes-detalle/) | Ofrece planes médicos individuales, familiares, empresariales y por etapa de vida; límites según contrato. |
| Sanavid S.A. | [Sitio institucional](https://sanavid.com.py/) | Publica planes de seguros médicos; prestaciones y prestadores dependen del contrato. |
| Santa Clara S.A. Medicina Prepaga | [Sitio institucional](https://www.santaclara.com.py/) | Medicina prepaga individual, familiar y empresarial con red de prestadores; no todos los planes comparten cobertura. |
| Reyva S.A. | [Sitio institucional](https://www.reyva.com.py/) | Ofrece planes Integral, Superior, VIP y Corporativo; cartilla, autorización y pagos conforme al plan. |
| SERMED S.A. | [Planes](https://sermed.com.py/planes/); [ficha DNCP](https://www.contrataciones.gov.py/proveedor/sermed-s-a.html) | Distingue planes regionales Alto Paraná/Canindeyú y nacionales. La cobertura fuera de región cambia según urgencia y contrato; una ficha DNCP no es una licencia SUPSALUD. |

Contrastes útiles para el modelo de datos:

- [ASISMED, preguntas frecuentes](https://www.asismed.com.py/preguntas-frecuentes.php) explica copagos y trámites de autorización; el gasto de bolsillo del paciente es distinto de la cuota y de la prestación cubierta. Su [guía médica](https://www.asismed.com.py/guia-medica.php) separa red general y planes exclusivos.
- [SPS / Coomecipar](https://www.coomecipar.coop.py/sps) identifica SPS como medicina prepaga abierta a la comunidad y distingue la clínica/laboratorio propios. Los [planes](https://www.sps.org.py/Planes) tienen destinatarios y condiciones diferentes; por ejemplo Doctoplan exige evaluación preadmisional. No inferir admisión automática por edad.
- [EBSA, detalle del Plan Esencial](https://ebsa.com.py/wp-content/uploads/Detalle_Servicio_Plan_Esencial.pdf) identifica atención centralizada en CMB. Esto demuestra por qué “red nacional de una marca” no debe copiarse a todos sus planes.
- [SERMED, planes](https://sermed.com.py/planes/) distingue región y red nacional, con condiciones diferentes fuera de la región.
- [Odontos](https://odontos.com.py/) es prepago odontológico. No presentarlo como equivalente a internación o cobertura médica general.
- [Grupo EPEM, medicina prepaga](https://www.grupoepem.com.py/medicina-prepaga) publica planes pero avisa que su guía médica está en actualización. Las dos razones sociales de la tabla SUPSALUD quedan pendientes de cotejo individual, sin crear una tercera empresa a partir de la marca.
- [Intermed](https://intermed.com.py/) publica oferta propia; se conserva aparte la observación documental del regulador, sin inferir el desenlace del sumario.

No se copiaron precios, porcentajes de cobertura, carencias, topes o descuentos como valores automáticos. Esos datos pertenecen al contrato concreto, pueden variar por fecha, edad, beneficiario, prestador, ciudad y condición de ingreso.

## IPS, red pública y prestadores: separación necesaria

| Registro | Fuente | Clasificación para la app |
| --- | --- | --- |
| IPS | [Información institucional sobre el seguro social](https://portal.ips.gov.py/sistemas/ipsportal/contenido.php?sm=60) | Seguridad social pública contributiva: incluye salud y prestaciones previsionales según régimen. No medicina prepaga privada ni una suscripción opcional ordinaria. |
| MSPBS | [Comunicado de gratuidad del 6 de mayo de 2026](https://www.mspbs.gov.py/portal/35458/salud-publica-recuerda-gratuidad-de-servicios-y-exhorta-a-denunciar-hechos-irregulares.html) | Red de servicios públicos; medicamentos e insumos disponibles del listado institucional. No crear “cuota MSPBS” ni asumir cobros. |
| Centro Médico Bautista | [Guía febrero 2026](https://www.cmb.org.py/storage/servicio/formulario_base_pdf_1770817567.pdf) | Prestador; distinguir de EBSA como medicina prepaga. |
| Instituto Privado del Niño | [Convenios](https://www.ipn.com.py/seguros-medicos) | Prestador pediátrico; convenio no implica cobertura de cualquier plan. |
| Iribas | [Convenios institucionales](https://iribas.com.py/convenios/) | Prestador diagnóstico. |
| Imagix | [Convenios institucionales](https://www.imagix.com.py/convenios/) | Prestador diagnóstico. |
| Hospital San Lucas, Pedro Juan Caballero | [Sitio institucional](https://hospitalsanlucas.com.py/) | Prestador de la Asociación de Padres Redentoristas. No confundir con San Lucas Medicina Prepaga de Asunción. |

Las farmacias ya existentes en `proveedores.ts` no se duplicaron aquí. El tipo `farmacia` queda previsto en el contrato del módulo para futuras incorporaciones verificadas. Comprar medicamentos en una farmacia y abonar una cuota médica son operaciones diferentes.

## Propuestas para categorías (sin editar proveedores.ts)

Conservar IDs actuales y sumar subcategorías, sin reclasificar datos del usuario:

| Categoría / propuesta | Subcategorías sugeridas | Tratamiento |
| --- | --- | --- |
| `seguros`: Seguros y protección | Renombrar “Seguro de salud” a “Cuota de seguro médico / medicina prepaga”; añadir Plan odontológico prepago; Emergencias y ambulancia por abono; Franquicia de seguro; Seguro de accidentes personales; Seguro de equipos; Seguro del negocio; Seguro agropecuario | Cuota del emisor separada de prestaciones particulares. No todos los emisores ofrecen todos los ramos. |
| `salud`: Salud y farmacia | Copagos y coseguros; Urgencias particulares; Internación y cirugía; Maternidad; Vacunas; Prótesis y ortopedia; Cuidados domiciliarios; Insumos de tratamiento; Transporte sanitario puntual | Gasto efectivamente pagado por el hogar, con posibilidad de reembolso relacionado. Medicamentos, consultas, estudios y rehabilitación ya existen. |
| Nueva `aportes-seguridad-social`: Aportes y seguridad social | Aporte IPS del trabajador; Aporte previsional voluntario; Regularización de aportes; Aportes patronales cuando corresponda a actividad propia | No calcular tasas normativas por defecto. Si el sueldo se registra neto, no volver a restar el aporte retenido; permitir nómina bruto/deducciones/neto vinculados para evitar doble conteo. |
| Reembolso vinculado | Reembolso de gasto médico; Reembolso de seguro | Reducir o compensar el gasto original según criterio contable de la app; no confundir con salario o rendimiento. |
| `familia`: Familia y personas a cargo | Ya incluye cuidado de niños/mayores y apoyo familiar | Beneficiario/dependiente es una dimensión opcional del gasto, no duplicar todas las categorías por persona. |

Los registros IPS/MSPBS usan `categorias: []` hasta que exista un tratamiento adecuado: asignar todo aporte IPS a consumo médico ocultaría su parte previsional y puede duplicar deducciones. Las referencias médicas sugieren `seguros` y `salud`; la persona elige si está pagando cuota, copago o atención particular.

## Funciones financieras que esta investigación exige

- **Emisor, prestador y plan separados.** Un contrato tiene emisor, nombre de plan y beneficiarios; una factura particular puede provenir de otro prestador. El contrato no crea empresas duplicadas.
- **Cuota recurrente y prestación puntual separadas.** Guardar monto, moneda, periodicidad, próxima fecha, medio de pago, cuenta/tarjeta, ajustes de cuota, pausas y cancelación. La cobertura médica no se decide a partir del estado de una notificación financiera.
- **Cobertura como dato aportado por el usuario.** Campo opcional para enlace/documento, fecha de revisión, ámbito geográfico, deducible, copago y límites; nunca afirmar “esto está cubierto” usando una tabla comercial genérica.
- **Reembolsos con relación al gasto.** Solicitud, importe reclamado, importe aprobado, cobro parcial y fecha; saldo pendiente sin inflar ingresos/consumo.
- **Pago compartido/familiar.** Titular pagador y beneficiario pueden ser distintos; distribuir una cuota familiar no duplica el pago bancario.
- **Dependientes y privacidad.** Para finanzas basta alias opcional del beneficiario. No solicitar diagnósticos, historias clínicas ni documentos sanitarios para registrar el gasto.
- **Identidad editable y búsquedas.** Buscar por marca, razón social y rubro; permitir proveedor manual. Un catálogo precargado nunca debe bloquear una entidad no incluida.
- **Procedencia y actualización.** Mostrar fecha y enlace de evidencia, diferenciar “identidad/oferta contrastada” de “referencia histórica”, revisar altas/bajas y no prometer actualización automática ni un censo completo.

## Validación y mantenimiento

La lista se construyó desde fuentes institucionales, sin usar opiniones de redes, precios de comparadores ni corredores como prueba de habilitación. No se enviaron datos de usuarios ni solicitudes a las entidades. Los fallos de acceso a documentos se registraron como límites de evidencia, no como inexistencia de la entidad.

Para una publicación que diga “todas las EMPP habilitadas”, aún hace falta obtener el padrón nominal actualizado de SUPSALUD, vincular razón social/RUC y certificado, cotejar suspensiones/bajas y separar casas matrices/sucursales. Hasta entonces la descripción correcta es **“catálogo ampliable con fuentes oficiales y estado de verificación”**. Sólo la sección BCP está completa respecto del directorio concreto de septiembre de 2026 consultado.

