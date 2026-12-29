# 🚀 Scan In — Manual de Contexto y Desarrollo

> La app se llama **Scan In** (dic 2026; antes "TapIn" y "EventForm"). El repo de
> GitHub sigue siendo `Towers40/EventForm`, el dominio `event-form-navy.vercel.app`
> y los ids internos (`co.tapin.app`, fuente `tapin`, clases `tapin-mq`, correo
> `tapinwalletcol@gmail.com`); no se renombraron para no romper CI/CD, enlaces ni
> datos guardados.

Instrucciones de arquitectura, stack y estilo para el asistente de IA. 

## 🌐 Stack e Infraestructura
* **Frontend:** React 19 + Vite, SPA. React Router v7.
* **Backend:** Express (`server/`) ejecutado como **función serverless de Vercel**
  vía `api/index.js` (`vercel.json` reescribe `/api/*`). No hay servidor aparte.
  (`server/railway.json` existe como alternativa, pero NO está en uso.)
* **Base de datos:** Turso (SQLite edge) con `@libsql/client`. Requiere
  `TURSO_URL`/`TURSO_TOKEN` en Vercel; sin ellas las rutas dan 503. En local usa
  archivo SQLite. SQL siempre parametrizado.
* **Auth/Email:** JWT + bcrypt (`server/auth.js`); correos por Gmail SMTP con
  nodemailer (`server/mailer.js`, `From` = cuenta autenticada).
* **Hosting:** Vercel (frontend + backend) con CI/CD desde GitHub (`Towers40/EventForm`, rama `main`).
  Las URLs propias de cada despliegue (`event-form-<hash>-towers40s-projects.vercel.app`)
  quedan congeladas en su versión; `vercel.json` (`redirects`) las manda a
  producción para que el panel de Vercel nunca abra una versión vieja. No quitarlo.

## 🏗️ Datos y estado
* La **API es la fuente principal** de eventos/inscripciones. `localStorage`
  (`src/lib/storage.js`) es solo **caché/fallback**: tickets (`ef_ticket_<slug>`),
  avatar (`ef_avatar_<user>`), borrador del builder. Todo desarrollo nuevo es `async/await`.
* El cliente nunca habla directo con Turso; todo pasa por `/api`.

## 🏷️ Marca
* Logo = boleta "scan in★" (`marca/scanin-logo.svg`, ver `marca/README.md`). Ya
  lleva el nombre: **no** escribir "Scan In" al lado ni debajo. En la app:
  `ScanInLogo` (`src/lib/brand.jsx`). Favicon, iconos, `og-image.png` y el PNG de
  los correos (`server/assets`, incrustado con cid, nunca enlazado) salen de
  `node scripts/brand-assets.mjs`; al regenerar, subir el
  `?v=` de `index.html`.

* **Enlace del evento virtual = solo inscritos.** `virtualUrl` nunca sale en
  respuestas públicas del evento (`GET /api/public/events/:slug` lo borra). Lo dan
  `GET /api/public/tickets/:id` (`enlaceDeEntrada`: entrada vigente, aprobada, sin
  espera ni pago pendiente; botón "Entrar al evento" en `TicketWallet`), el correo
  de confirmación y el calendario con `?ticket=`. Pasa siempre por `enlaceVirtual`
  (`shared/ubicacion.js`), que solo admite http(s).
* **Correos** (`server/mailer.js`): Onest vía `@font-face` desde nuestro dominio
  (Gmail y Outlook no admiten letras propias: usan la del sistema), cabecera en
  verde tinta `#052e1c` y recuadro de fecha y lugar en menta `#bbf7d0`
  (`recuadroEvento`), con "Agregar al calendario" (`GET
  /api/public/events/:slug/calendar`: .ics en iPhone/Mac, Google en el resto) y
  "Cómo llegar". Calendario y navegación salen de `shared/calendario.js`, igual
  que en la entrada. Todo texto de usuarios va con `escHtml`.

## 🌍 Idioma según el país (`src/lib/i18n.js`)
* La app está escrita en español; ese texto es la clave. Idiomas: es, en, pt.
  Orden: elección en Mi cuenta → Idioma (`ef_lang`, o `?lang=xx`) → país de la IP
  (`GET /api/geo`, cabecera `x-vercel-ip-country`; hispanohablante → es, lusófono
  → pt) → idioma del navegador → inglés (sin país: español). País cacheado 7 días.
* Traduce un observador del DOM con `src/locales/en.js` y `pt.js` (texto,
  placeholder, title, aria-label). **Al añadir un texto de interfaz, añadirlo a
  los dos diccionarios** (si no, sale en español). Textos con números: `patterns`.
  Fuera del DOM (canvas, compartir, calendario) usar `t("…")`; alert/confirm/
  prompt ya se traducen solos. Fechas/números con `getLocale()`, `mes()`, `dia()`,
  `fmtDate()` — nunca `"es-CO"` fijo.
* Contenido del usuario (títulos, descripciones, nombres): `translate="no"` en el
  elemento. Palabra ambigua: `data-i18n="ctx"` y clave `"Texto@ctx"`
  (p. ej. `Inicio@evento` = Start, no Home). En español no se carga nada.

## 🎨 UI y estilo
* **Una sola estética: negro puro + esmeralda, inspirada en plata.co** (nov 2026).
  Fondo `#000`; tarjetas y campos blancos translúcidos sin borde (`--tf-surface`
  11 %, `--tf-surface-2` 17 %, `--tf-field` 13 %) con desenfoque, para que se
  despeguen del fondo y tomen el tinte de la portada; modales `--tf-sheet`. Texto `#fff`; secundario frío `rgba(229,238,255,.78/.56/.36)`.
  **Un solo color de acción**: esmeralda `#34d399` con texto `#03140c`, solo en el
  CTA principal (uno por pantalla). Estados activos/seleccionados en blanco
  (píldora `#fff` + texto negro), no en verde. Denegado rojo `rgba(220,38,38,*)`.
* **Fondo animado:** olas WebGL2 en esmeralda oscuro (`AppBackground.jsx` →
  `GradientWaves.jsx`, de React Bits) fijas detrás de todas las rutas (z-index −1,
  entre `body::before` y `body::after`) y sin toques; con ratón la cámara sigue al
  cursor. Sin WebGL2 o con "reducir movimiento" queda negro o quieto.
  Es lo más caro de la app (pinta la pantalla entera y obliga a rehacer los
  desenfoques de encima): va a 30 fps en calma, a ritmo completo solo mientras
  la cámara se mueve, y se para mientras se desplaza la página. No subirle
  calidad/dpr ni quitar esa pausa. Nada de variables CSS en `<html>` que
  cambien con el scroll (recalculan los estilos de toda la página).
  Componentes de React Bits/shadcn: bajar la variante **JS-CSS** y copiarla a mano
  (estilos inline); nunca `shadcn init`, que mete Tailwind y reescribe el CSS.
* **Astryx** (`@astryxdesign/core`, de Meta) solo en: Calendar (fecha en Crear
  evento y `DateTimePicker`; rango en el periodo "Fechas" del Dashboard), ProgressBar (onboarding, escáner, Dashboard),
  AvatarGroup (Dashboard: últimos inscritos, **solo iniciales**; la Política no
  cubre dar al organizador la foto de perfil del asistente) y Button (solo dentro
  de esas piezas). Siempre vía `src/lib/astryx.jsx`: carga diferida con sustituto
  ligero, porque Astryx pesa ~90 KB gzip de JS + 49 KB de CSS; las piezas viven
  en `AstryxPiezas.jsx`. Sin `<Theme>`: sus tokens se definen en `.astryx-scope`
  (`typeform.css`): seleccionado en blanco, progreso en esmeralda. No ejecutar
  `astryx init` (escribe su propia guía aquí).
  No usar `Table`, `SegmentedControl` ni `Token` de Astryx: arrastran su sistema
  de capas y gestos (~70 KB gzip) y el empaquetador lo mete en el trozo que
  también descarga Crear evento. Sus plantillas (`astryx template …`) son de
  Next.js/TS con datos inventados y `recharts`: no ejecutarlas, copiar su
  estructura con piezas propias.
* **Dashboard** (`DashboardView.jsx`, cargado aparte en HostApp): cifras,
  inscripciones en el tiempo, próximo evento, público (género), "Tus eventos"
  (con visitas) y **"Público que vuelve"** (`dashboardDatos.js`: cohortes por
  evento, misma persona = mismo correo; celdas en un solo tono esmeralda). Se
  probó un rediseño con embudo, ciudad/edad y tabla (plantillas de Astryx) y se
  descartó (dic 2026): no volver a meterlo sin que se pida.
  El evento elegido vive en `evId` de HostApp y es un paso del historial
  (`elegirEnDashboard`, marca `efVolver`): "atrás" vuelve a todos los eventos,
  no a Inicio; Inscritos/Escanear abiertos desde aquí vuelven al Dashboard.
  Quitar el evento desde el propio Dashboard (Próximos/Pasados, "Todos", "Ver
  todos") **reescribe** ese paso (`replaceState`), nunca `history.back()`: con
  back la página saltaba (el navegador restaura el scroll) y el gesto de volver
  sacaba del Dashboard.
  **Las 4 cifras** tienen su propio periodo (Todo · Semana · Mes · Año · Fechas,
  con flechas y comparación con el periodo anterior; `ventanaDe`/
  `cifrasDashboard` en `dashboardDatos.js`, guardado en `sessionStorage`
  `ef_dash_periodo`). Inscritos = por fecha de inscripción; Asistencia,
  Ocupación y Eventos = eventos que se celebran en el periodo. La asistencia
  solo cuenta eventos que ya empezaron (uno futuro no la baja a 0 %). Con un
  evento elegido el periodo se oculta y "Inscritos" se toca ("Ver datos") y
  abre su lista. **"Tus eventos"** es una tabla de ranking (miniatura, nombre y
  fecha, inscritos, % asistencia; en ordenador también visitas y ocupación),
  ordenable por columna. Miniaturas con `miniaturaPortada` (`images.js`).
* **Inscritos (`EventCrm.jsx`):** cada persona se despliega en la página con lo
  que respondió en el formulario de ESE evento, sus entradas y sus
  autorizaciones (versión de la Política, promociones sí/no). Nada de su cuenta
  ni su foto. Lleva el aviso de uso (solo gestionar el evento; promociones solo
  a quien las autorizó), que pide la sección 5 de los Términos.
* **Lista de espera** (dic 2026): interruptor en la ventana de Capacidad
  (`waitlistEnabled` en el evento; exige un tope). Quien se apunta es una fila
  de `registrations` con `waitlist = 1`: no ocupa cupo ni es inscrito, y la API
  la entrega aparte (`event.waitlist`). **Todo conteo nuevo sobre
  `registrations` debe llevar `waitlist = 0`.** Cuando se libera un cupo
  (cancelación, más capacidad, venta reabierta) `promoverEspera` lo da solo al
  primero de la fila y le manda el correo; "Dar cupo" en Inscritos lo hace a mano.
* **Editar desde la página pública:** `/e/:slug` muestra "Editar evento" solo a
  su organizador; abre `/app?editar=<id>` (HostApp) y "volver" regresa al evento.
* **Fondo borroso** (`themeBlur` en el evento): opción en Color del evento. La
  FOTO de portada, reconocible pero desenfocada, llena el fondo (un desenfoque
  fuerte la dejaba en manchas de color: no volver a subirlo). Se desenfoca UNA
  vez en un lienzo de 256 px (`src/lib/fondoBorroso.js`, con tope de luminosidad
  para que se lea el texto blanco) y `EventTintLayer` la estira. Nunca
  `filter: blur()` a pantalla completa. Elegir un color lo quita; `themeColor`
  se conserva de respaldo.
* **Volver atrás siempre** (`src/lib/usePasos.js`): pantallas que cambian sin
  cambiar de URL (alta sin cuenta, login, evento → inscripción → entrada) son
  pasos del historial; flecha, botón del navegador y gesto hacen lo mismo. Toda
  pantalla nueva así usa `usePasos`, no un `useState`. El evento creado sin
  cuenta vive en `sessionStorage` `ef_alta` hasta entrar.
* **Visitas:** contador anónimo `events.views` / `views_since` (solo un número;
  ni IP, ni cuenta, ni cookie). Lo suma `POST /api/public/events/:slug/view`
  desde `/e/:slug`, una vez por pestaña (en memoria), sin contar al organizador.
  Solo sale en `GET /api/events` (anfitrión); nunca en el `payload` ni en la
  página pública. Se ve en "Tus eventos" del Dashboard (cuenta desde dic 2026).
* **Tipografía Onest** (Google Fonts, variable): titulares 600 con tracking
  negativo (`-0.02em` a `-0.035em`), alineados a la izquierda; jerarquía por tamaño.
* **Sin emojis en ninguna parte** (ni en correos): todo símbolo es un icono de
  trazo de `src/components/ui.jsx` (`IcoSearch`, `IcoAlert`, `IcoHourglass`…;
  dentro de una frase con `<Glyph icon={…} />`). Compartir = flecha hacia arriba
  sobre bandeja curva (`IcoShare` / `SHARE_PATHS`), nunca el avión de papel.
* **"Descubrir eventos"** va en botón con contorno (`.soft-btn-secondary`) y el
  texto en tornasol (`<span className="tornasol">`).
* **Categorías:** baldosas tipo app (`CategoryIcon` en `src/lib/categoryIcons.jsx`):
  color de la categoría translúcido (~30 %) + glifo en tono claro de su familia.
  En Descubrir van en círculo (`round`) dentro de `CategoryCarousel.jsx`: bucle
  continuo; con ratón se para al pasar el cursor y agranda ese icono; en táctil
  se desliza con inercia y se agranda el del centro (lupa). `CalendarIcon`
  (violeta, misma piel) sustituye al emoji 🗓️ en estados vacíos.
* **Encabezado:** en móvil `[avatar | ←] [logo centrado] [dashboard, +]`. En
  pantallas secundarias (`SUB_VIEWS` en HostApp) la flecha de volver ocupa el
  sitio del avatar; no poner flechas de volver dentro del contenido.
* **Portada:** encuadre `imagePos` {x,y} % + `imageZoom` (≥1). Pintar SIEMPRE con
  `coverImgStyle(pos, zoom)` de `src/lib/images.js` (editor, página pública,
  entrada, tarjetas). El zoom máximo lo limita la resolución real de la foto.
  En táctil la foto solo se mueve en "modo encuadre" (se entra tocándola); fuera
  de él, deslizar sobre la foto desplaza la página. No volver a poner
  `touch-action: none` permanente en la portada.
* **Ubicación:** `LocationSearch.jsx` (pantalla completa, campo ≥16 px para que
  iOS no haga zoom) + `searchEventPlaces` (`src/lib/geocoding.js`): busca en la
  zona de la ciudad elegida (`getCityZone`, con su área metropolitana) y solo
  amplía a toda Colombia si hay <3 resultados y no es una calle: máximo dos
  consultas por búsqueda. Solo resultados con `countrycode` CO (el rectángulo
  de Colombia cubre Venezuela). **El navegador no llama a los proveedores:**
  va a `GET /api/places` (`server/places.js`, con caché), que usa Photon para
  autocompletar y, si Photon cae (dic 2026 rechazaba conexiones y Safari decía
  "Load failed"), Nominatim SOLO al pulsar "Buscar"/Enter (`submit=1`): su
  política prohíbe autocompletar y limita a 1 consulta/s (fila en el
  servidor). No llamar a Nominatim tecla a tecla. Photon directo desde el
  navegador queda solo como último recurso.
  Direcciones colombianas ("Cra 7 # 72-41", "Cl 85 No. 12-30 Sur") las lee
  `parseColombianAddress` y salen primero; llevan punto en el mapa solo si OSM
  tiene algo en ESA cuadra (misma vía y cruce). Si no, se guardan sin
  coordenadas y "Cómo llegar" busca la dirección por texto (`DirectionsChip`
  en la página pública): no inventar un punto aproximado. Calcular el cruce
  de calles con Photon falla por cientos de metros y Overpass bloquea (dic
  2026). Lugares destacados en `CITY_LANDMARKS` (`colombia.js`), con su punto ya
  comprobado: tocar uno lo pone directamente, sin buscar ni confirmar.
  **Mapa** (`LocationMap.jsx`, el único de la app): `MapaVectorial.jsx` con
  MapLibre 4 (fijada: la 6 pesa el doble; ~210 KB que se bajan solo al acercarse
  el mapa) y teselas de OpenFreeMap, sin clave. Colores del modo oscuro de Mapas
  de Apple en `src/lib/estiloMapa.js`. Mostrar siempre la atribución. Si falla,
  queda el incrustado de OpenStreetMap con filtro oscuro.
  **Ubicación obligatoria** para publicar (`shared/ubicacion.js`): lugar o
  dirección, o evento virtual con enlace; lo exigen formulario, Publicación y
  `POST /api/events` (no el PUT: hay eventos antiguos sin lugar).
* **Entrada (ticket):** UNA sola vista, `TicketWallet.jsx` (boleta clara con
  portada + QR, acciones Ver evento / Cancelar o Revender / "+" con calendario,
  cómo llegar, compartir, PDF y contacto). La usan Mis tickets, la página del
  evento ("Ver entrada" y tras inscribirse) y `/t/:id`. En ordenador va en dos
  columnas. No crear otra vista de entrada: añadir props a esta. Bajo el QR va
  "A nombre de" quien reservó (`holderName` en `shared/profileFields.js`), también
  en el PDF, el correo y `/t/:id` (único dato del formulario que sale por ahí).
* **Menús desplegables:** se abren EN la página (empujan el contenido), sin
  ventana ni fondo: `MenuFila` + `Chevron` de `ui.jsx` (catálogo de campos con
  "+", opciones de Inscritos, idioma). Compartir evento: `ShareEventModal` con logos; cada red copia
  el enlace y se abre.
  Excepción en Crear evento (dic 2026): Capacidad y Color del evento flotan
  junto a su fila en `GlassPopover.jsx` (vidrio, sin mover la página ni ocupar
  la pantalla); Precio y Visibilidad son interruptores en la propia fila, y el
  valor del precio se escribe ahí mismo. No volver a ponerles ventana. En táctil
  nada enfoca un campo solo (el teclado desplaza la página) y Capacidad usa su
  propio teclado de números.
  **Organizador** (Crear evento) es un menú desplegable: se elige un dato (nombre
  o red) y esa fila se vuelve campo; con valor lleva una "x" para borrarlo, y
  tocar fuera lo repliega sin que se mueva lo tocado. "Ilimitada" en Capacidad
  cierra la ventana. Precio = "Precio entrada" con `IcoBoleta` (`brand.jsx`).
  Las aclaraciones van en una "i" (`InfoTip.jsx`), no como texto en la tarjeta.
  En Publicación (Builder) la visibilidad es una fila que abre un menú flotante
  (`GlassPopover` con `menu`; elegir cierra). El precio NO va ahí: solo en Crear
  evento.
* **Fecha y hora (Crear evento):** `EventDateSheet.jsx`, una hoja con dos mitades
  (Inicio / Fin) y pastilla que se desliza; "Listo" en el inicio pasa al fin.
  Nada se elige solo: "Listo" va gris hasta tocar día Y hora, en cada mitad. La
  página de debajo no se mueve (`useScrollLock`). La duración (`duracionEvento`, `datetime.js`)
  va sobre la línea entre Inicio y Fin y junto a "¿Cuándo termina?"; sin fila propia.
* **Categoría por defecto:** `guessCategory` (`src/lib/categoryGuess.js`) la
  deduce del nombre y la descripción en Publicación, sin IA. Nunca cambia una
  elegida a mano, por la IA de la portada o de un evento ya publicado.
* **Sombreado con el cursor:** todos los campos se aclaran al pasar el ratón
  (regla global en el bloque hover de `typeform.css`). Fila con icono + campo o
  interruptor: clase `.ef-fila`; botón con aspecto de campo: `.ef-hover-fill`.
* **Forma:** tarjetas radio 24, botones 52 px radio 14 (no píldora), campos 56 px
  radio 16. Clases: `.soft-btn-primary` (CTA), `.soft-btn-secondary` (contorno
  blanco), `.soft-btn-ghost` (superficie gris), `.tf-input-line`, `.panel-card`.
  Barras de opciones (Todos · Próximos · Pasados y periodo del Dashboard, Todos ·
  Por aprobar de Inscritos): `.dash-seg`, 48 px radio 14 como el selector de
  evento, opciones de radio 10 y la elegida en blanco; no en píldora.
* **Táctil (que se sienta app):** todo `:hover` va dentro del bloque
  `@media (hover: hover) and (pointer: fine)` al final de `typeform.css` (en el
  móvil el hover se queda pegado tras tocar); el dedo recibe `:active`. Campos
  de texto a **16 px mínimo** (con menos, el iPhone hace zoom). Barras fijas
  arriba llevan `ef-safe-top`; lo fijo abajo, `env(safe-area-inset-bottom)`
  (raya de inicio y app instalada). Botones sin selección de texto.
  Ventanas y hojas a pantalla completa: en un portal a `<body>` (el formulario
  de Crear evento crea un contexto de apilamiento por debajo del encabezado) y
  nunca más altas que lo visible, con la acción ("Listo") fuera de lo que se
  desplaza; p. ej. la hoja de fecha `.dtp-hoja`. El autorrelleno del navegador
  no pinta los campos (regla `:-webkit-autofill` en `typeform.css`); el nombre
  del evento lleva `autoComplete="off"`.
* **Móvil vs. ordenador:** mobile-first. Desde 1024 px (`src/styles/desktop.css`
  + `useIsDesktop()` de `src/lib/useMediaQuery.js`) cada pantalla usa columnas:
  Inicio (hero partido, pasos en 4 columnas), Dashboard (KPIs en fila, análisis
  a la izquierda y acciones a la derecha), Crear evento y página pública
  (portada fija a la izquierda), Mi cuenta (2 columnas), Mis tickets (rejilla),
  Login (panel de pósters). Desde 940 px se oculta la barra inferior (la cubre
  el menú superior). `<main>` lleva `app-main--<vista>` para dar anchos por
  pantalla. Al tocar estilos móviles, no romper las bases de `desktop.css`.
* **Tokens en `:root` de `src/styles/typeform.css`** (`--tf-*`, `--r-*`, `--font`)
  y espejo en `src/lib/ds.jsx` (objeto `DS`). En estilos inline usar
  `var(--tf-…)` en vez de copiar valores. CSS global solo en `typeform.css`,
  `mobile.css` e `index.css` (reset). Sin Tailwind/Sass. `theme.js` es legacy.

## 📱 App nativa (Capacitor) — preparada
* Web lista para empaquetar con Capacitor (`capacitor.config.json`, guía `CAPACITOR.md`).
* `src/lib/platform.js` (`isNative`, `publicBaseUrl`) conmuta web vs nativo
  (API absoluta, enlaces públicos). Deep links en `src/lib/useDeepLinks.js`.
  Falta el build nativo (Xcode/Android Studio) y assets de tienda (`STORE_LISTING.md`).

## 🗺️ Rutas
`/app` (host), `/e/:slug` (evento público), `/t/:ticketId` (entrada/QR público),
`/discover`, `/o/:hostId`, `/login`, `/privacidad`, `/verify-email`. El panel vive en `HostApp.jsx`.

## ⚡ Inscripción con un clic
* `shared/profileFields.js` (lo importan cliente y servidor) mapea cada campo
  del formulario a un dato de perfil (nombre, correo, teléfono, edad, ciudad,
  documento, empresa, cargo, instagram, género). Las preguntas propias del
  evento NO se guardan ni se rellenan.
* Con sesión, `/e/:slug` prellena el formulario; si cubre todos los obligatorios
  muestra "Inscripción con un clic". Al inscribirse, el servidor guarda esos
  datos en `users.profile` (solo si el correo es el de la cuenta). Se editan en
  Mi cuenta → "Datos para inscribirte".

## ✨ Sugerencias con IA (portada → datos del evento)
* Al subir la portada en Crear evento, `useAiSuggestion` llama a
  `POST /api/ai/suggest-event` y `AiSuggestPanel.jsx` muestra tipo de evento,
  categoría, título (+2 alternativas), descripción con puntos fuertes, fecha/hora
  y precio. Nada se aplica solo: "Usar" por campo o "Aplicar todo" (con Deshacer).
  Al editar no se lanza sola; se ofrece el botón "Sugerir con IA".
* `server/ai.js`: Claude (`claude-opus-5-5`, visión + salida estructurada con
  esquema JSON, esfuerzo `low`, `fallbacks: "default"`). Requiere
  `ANTHROPIC_API_KEY` en Vercel; sin ella responde 503 y el panel lo dice.
  Solo descarga imágenes de `res.cloudinary.com` (o data URL), nunca otra URL.
* **Aprendizaje = contexto, no reentrenamiento:** en cada petición se le dan
  los últimos eventos del organizador (con inscritos), sus correcciones a
  sugerencias anteriores (tabla `ai_suggestions`: `suggestion` vs `final`) y
  agregados por categoría de la plataforma (nunca datos de otros organizadores).
  `final` se escribe al publicar (POST, con `aiSuggestionId` del borrador) y se
  actualiza en cada edición (PUT, por `event_id`). `aiSuggestionId` no se
  guarda en el payload del evento.
* Precio: `isPaid` es la fuente de verdad (servidor, Builder); el formulario
  mantiene `priceType` en sincronía. No volver a usar solo `priceType`.

## ⚖️ Datos personales y legal (Ley 1581 de 2012, Colombia)
* **Roles:** datos de inscripción → el **organizador es Responsable** y Scan In
  **Encargado** (contrato de transmisión en los Términos, sección 5). Cuentas →
  Scan In Responsable. No volver a presentar a Scan In como responsable de los
  datos de asistentes.
* Textos legales completos por idioma en `src/legal/privacidad.js` y
  `terminos.js` (es rige; en/pt de cortesía), página `LegalPage.jsx`, rutas
  `/privacidad` y `/terminos`. Datos de la empresa y `LEGAL_VERSION` en
  `shared/legal.js`: **la razón social, NIT, domicilio, dirección y teléfono
  están pendientes** (null = no se muestran). Cambio sustancial → subir
  `LEGAL_VERSION`: la app vuelve a pedir la aceptación (`TermsUpdateCard`).
* Prueba del consentimiento: al crear cuenta se exige `acceptTerms` y se guardan
  `users.terms_accepted_at/terms_version`; cada inscripción guarda
  `consent_privacy`, `consent_marketing` y `policy_version`. El aviso junto a la
  casilla nombra al organizador como responsable.
* **Admin = trazabilidad:** el dueño (`SUPER_ADMIN_EMAIL`) ve los inscritos de
  todos los eventos en Mi cuenta → Administrador (`AdminView.jsx`, solo
  lectura). Toda consulta/exportación va a la tabla `audit_log`; no añadir
  rutas que lean datos de asistentes ajenos sin `auditar()`.
* Nada de terceros con datos sin motivo: el QR se genera en el dispositivo y
  en el servidor (`src/lib/qr.js`, `qrcode`; nunca qrserver.com) y Onest se
  sirve desde `public/fonts/onest` (sin Google Fonts). Un proveedor nuevo que
  reciba datos personales → añadirlo a la Política.

## 🔐 Seguridad (no romper)
* Códigos de verificación/recuperación de **6 cifras** con límite de intentos en
  base (`code_fails`/`login_fails`, ventana 30 min). En producción (`VERCEL`)
  nunca se auto-verifica una cuenta ni se devuelve un código en la respuesta.
* `verify-code`/`resend-code` **nunca** devuelven token para cuentas ya verificadas.

## ⏭️ Pendientes
* **Pagos in-app** (Stripe/Apple Pay/Google Pay, sin redirección externa) — único gran pendiente.
* Push notifications (opcional). Entregabilidad de correo: configurar SPF/DKIM/DMARC del dominio.
</content>
