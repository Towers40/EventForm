# Marca — Scan In

Originales del logo (fuente de verdad). No se sirven tal cual: de aquí salen
todos los recursos de la web con un script.

| Archivo | Qué es |
|---|---|
| `scanin-logo.svg` | Boleta "scan in★" sin fondo. **Fuente de todo lo demás.** |
| `scanin-logo-fondo.svg` | La misma boleta sobre el fondo verde casi negro con puntos (560×700). |
| `scanin-logo.png`, `scanin-logo-fondo.png` | Exportaciones PNG de referencia. |

## Dónde se usa

Al cambiar el logo, reemplazar `scanin-logo.svg` (y `-fondo.svg`) y ejecutar:

```bash
node scripts/brand-assets.mjs
```

Genera (con Chrome sin ventana, sin dependencias nuevas):

- `public/brand/scanin-logo.svg` / `scanin-logo-fondo.svg` — copias limpias (sin el
  manifiesto C2PA) que usa la app: encabezado, bienvenida, login, Descubrir, entrada.
  Componente: `ScanInLogo` en `src/lib/brand.jsx`.
- `server/assets/scanin-logo.png` — cabecera de los correos, incrustada (`server/mailer.js`)
- `public/brand/scanin-logo.png` — reserva de los correos y pie
  del PDF de la entrada.
- `public/favicon.svg`, `favicon.ico`, `icon-16/32.png` — pestaña del navegador.
- `public/icon-180.png` (iPhone), `icon-192/512.png`, `icon-512-maskable.png`
  (Android), `public/icon.svg`, `public/mask-icon.svg` (Safari).
- `public/og-image.png` — la imagen al compartir el enlace (WhatsApp, Instagram…):
  solo el logo sobre su fondo, sin texto debajo.
- `assets/logo.svg` — fuente para los iconos de la app nativa (Capacitor).

Tras regenerar, cambiar `?v=…` en los enlaces de `index.html`: navegadores y
WhatsApp guardan el icono y la vista previa por URL durante días.

El logo ya lleva el nombre: no se escribe "Scan In" al lado ni debajo.
