# Skyward ✦

Diario de finanzas personales con temática de Frieren. Guaraníes como moneda principal, cuentas en otras monedas y todo guardado en tu dispositivo, con sincronización opcional entre celular y PC.

**[Abrir Skyward](https://skyward-chi.vercel.app)** · **[Probar la demo](https://skyward-chi.vercel.app/?demo=skyward-preview-v1)** con datos de ejemplo, sin crear cuenta

![Pantalla de inicio de Skyward, con datos de ejemplo](docs/captura-inicio.png)

## Qué hace

- **Movimientos:** gastos, ingresos, transferencias, cuotas, reintegros, comprobantes, etiquetas y búsqueda.
- **Cuentas:** efectivo, bancos, tarjetas, billeteras y ahorro, en guaraníes y otras monedas.
- **Presupuestos y metas:** límites por categoría y objetivos de ahorro.
- **Pagos recurrentes:** suscripciones y vencimientos.
- **Compartidos y deudas:** quién pagó, cuánto debe cada persona y abonos.
- **Informes:** gasto por categoría, comparación de períodos y calendario.
- **Copias:** exportación e importación en JSON y CSV.
- **Compañeros:** seis personajes en pixel art, animados, que comentan tus gastos.

Funciona en español, portugués, inglés y japonés, con tema claro y oscuro, y se puede instalar en el celular.

## Tecnologías

| Herramienta | Para qué |
|---|---|
| React 18 y TypeScript | Interfaz |
| Vite 6 | Desarrollo y compilación |
| Dexie (IndexedDB) | Datos guardados en el dispositivo |
| Supabase | Cuentas y sincronización |
| Vercel | Publicación |

## Ejecutar en tu computadora

```bash
npm install
npm run dev
```

Para usar cuentas y sincronización, copiá `.env.example` como `.env.local` y completalo con los datos de tu proyecto de Supabase. Los esquemas de la base están en `docs/`.

```bash
npm test
npm run build
```

`/?vista=preview` abre el celular y el escritorio juntos con datos de ejemplo.

## Estructura

```
src/pantallas/    pantallas de la app
src/datos/        cuentas, movimientos, deudas y respaldos
src/nube/         acceso y sincronización
src/i18n/         textos en los cuatro idiomas
src/arte/         personajes, íconos y animaciones
src/catalogos/    bancos, cooperativas y comercios de Paraguay
supabase/         función de acceso con alias
tests/            pruebas automáticas
```

Los catálogos son referencias investigadas en septiembre de 2026 y pueden haber cambiado. Las fuentes están en `docs/`.

## Créditos

Hecho por Cielo Medina ([@Ciendeldev](https://github.com/Ciendeldev)).

Es un proyecto personal de fan, sin fines comerciales y sin relación con los titulares de *Frieren: Beyond Journey's End*. Los personajes pertenecen a Kanehito Yamada, Tsukasa Abe y Shogakukan.
