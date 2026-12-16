<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# NODUS ECOSYSTEM — Guía para Agentes

Web bilingüe (es/en) del growth partner de marketing y estrategia digital **NODUS ECOSYSTEM** (descriptor: «digital strategy»). Mercado: Latinoamérica y Norteamérica, base en Colombia. Usa siempre `SITE_NAME` (`NODUS ECOSYSTEM`) como nombre de entidad; no reintroduzcas variantes («nodus: digital strategy», «Nodus»). Vocabulario de marca: **growth partner** (no «agencia») en todo texto visible; «agencia» solo vive en campos para máquinas (`RELATED_SEARCH_TERMS`: `knowsAbout` y `llms.txt`), nunca como texto oculto al usuario (Google lo penaliza). El asistente de IA del CRM se llama **Mar-IA**; la asistente de WhatsApp (número de contacto del sitio) es **Andrea**; el chat del sitio no tiene nombre propio («Asistente de IA»). No se ofrece edición de video. Landing page de conversión en Next.js 16 (App Router) + TypeScript strict + Tailwind CSS v4.

## Comandos

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción (validación final) |
| `npm run lint` | ESLint (flat config, eslint-config-next) |
| `npm run typecheck` | `tsc --noEmit` (strict + noUnusedLocals/Parameters) |
| `npm test` | Vitest + React Testing Library (jsdom) |
| `npm run test:watch` | Vitest en modo watch |

**Regla de oro:** ningún PR/entrega queda cerrado sin pasar `npm run lint`, `npm run typecheck` y `npm test` con **cero errores y cero warnings**. Además, `npm run build` debe completar sin errores.

## Stack y versiones

- **Next.js 16.x** (App Router, Turbopack) — leer `node_modules/next/dist/docs/` antes de tocar APIs de Next. Hay cambios breaking respecto a versiones anteriores.
- React 19, TypeScript 5 (strict), Tailwind CSS v4 (CSS-first, sin `tailwind.config.ts`).
- `lucide-react` (iconos), `gsap` (efectos reactbits), `ogl` (WebGL), `zustand` (booking store), `@emailjs/browser` (envío del formulario; con hora elegida, antes se reserva en el CRM), `@anthropic-ai/sdk` (solo servidor: asistente de IA en `/api/chat`), `clsx` + `tailwind-merge` (utility `cn`).
- **i18n sin librerías**: diccionarios en `src/lib/i18n/{es,en}.json`, lectura con `lang()` de `next/root-params` y redirección por `Accept-Language` en `src/proxy.ts`.
- Vitest + React Testing Library + jest-dom.

## Arquitectura

```
src/
├── app/
│   ├── [lang]/              # Rutas bilingües: /, /about, /services, /services/[slug], /contact,
│   │   │                    # /aviso-legal, /politica-de-privacidad, /politica-de-cookies, /onboarding (noindex)
│   │   └── layout.tsx       # Metadata global, Header, Footer, ChatLauncher, ScrollToTop
│   ├── api/chat/route.ts    # Asistente de IA: stream NDJSON con Claude (Haiku), límites y herramientas de UI
│   ├── robots.ts, sitemap.ts, llms.txt/, llms-full.txt/, global-not-found.tsx
├── components/
│   ├── ui/                  # Button, GlassButton, Card, Container, Section, Badge, Input, Textarea,
│   │   │                    # Logo, FAQSection, TechStack, ScrollToTop,
│   │   │                    # BookingCalendar, GlowCursor, ServicesGrid, ChatDemo
│   │   ├── brand/           # IsotipoLogo, HorizontalLogo, LogoFull (SVG inline)
│   │   └── reactbits/       # Efectos GSAP/WebGL (StrokeText, CursorGrid, GlassSurface, BorderGlow…)
│   ├── animations/          # 'use client' — AnimatedHeading, AnimatedCounter, HeroBackground; server: ScrollReveal, PageTransition
│   ├── chat/                # 'use client' — ChatLauncher (botón flotante; carga ChatPanel al abrir), ChatPanel,
│   │                        # ChatBooking (agendador dentro del chat), ChatCtas (abrir chat / Andrea)
│   ├── layout/              # Header ('use client'), Footer (server), LanguageLinks ('use client')
│   └── seo/                 # JsonLd (script ld+json escapado)
├── views/                   # Secciones complejas (Hero, Services, ContactForm…) — siempre Server Components
├── lib/
│   ├── i18n/                # es.json, en.json, dictionaries.ts (getDictionary, LOCALES, Locale)
│   ├── constants/           # site.ts (marca, contacto, área de servicio), services.ts (landings: ids, slugs por idioma, alternateLocalePath), contact.ts, icons.ts, tech-stack.ts
│   ├── seo/                 # metadata.ts (buildPageMetadata: canonical, hreflang, OG, Twitter), breadcrumbs.ts
│   ├── schema.ts            # JSON-LD como @graph enlazado por @id
│   ├── llms.ts              # llms.txt y llms-full.txt
│   ├── legal.ts             # Rutas + metadata de las páginas legales
│   ├── fonts.ts             # Modica + Century Gothic (next/font/local), compartidas por layout y global-not-found
│   ├── booking-actions.ts   # 'use server': franjas libres y reserva contra el CRM (/api/web/agenda/*, WEB_BOOKING_SECRET)
│   ├── booking-slots.ts     # Franjas en hora de Colombia (UTC-5 fijo) y respaldo si el CRM no responde
│   ├── chat/                # protocol.ts (contrato cliente/servidor y validación), prompt.ts (reglas + conocimiento
│   │                        # cacheado + herramientas), rate-limit.ts, use-chat.ts, use-chat-playback.ts, chat-store.ts
│   └── cn.ts, format.ts (format, localePath), types.ts, validation.ts, emailjs.ts, booking-store.ts, use-mobile.ts,
│                            # use-reduced-motion.ts, use-presence.ts (montaje durante la salida CSS)
├── proxy.ts                 # Redirección a /es o /en
└── styles/                  # globals.css (tokens @theme), glass-button.css, fonts/ (WOFF2 de marca)
```

## Reglas de React y Rendimiento

1. **Server Components por defecto.** `'use client'` solo en hojas finales interactivas: `Header`, `ContactForm`, `BookingCalendar`, `GlowCursor`, `ChatDemo`, los componentes de `chat/` y los wrappers de `animations/`/`reactbits/`.
2. **Las vistas (views/) SIEMPRE son Server Components.** Las animaciones se aplican anidando wrappers (`ScrollReveal`, solo CSS) o clases de animación — nunca marques una vista entera como `'use client'`.
3. Componentes pequeños, sin lógica compleja en el render. Complejidad cognitiva baja (Sonar).
4. Los enlaces internos se construyen con `localePath(locale, path)`; `GlassButton` renderiza `next/link` para rutas internas y `<a>` para externas/anclas.

### Botones (GlassButton)

`Button` delega en `GlassButton` (`components/ui/`): vidrio esmerilado con borde refractado, brillo que sigue al puntero, inclinación 3D y ripple, **solo CSS + JS mínimo** (`styles/glass-button.css`), sin WebGL/GSAP. Variantes `solid` (CTA teal), `outline` (vidrio oscuro, tinta teal) y `ghost` (vidrio claro, tinta dark), tamaños `sm|md|lg`. No reintroducir efectos canvas en botones: eran el mayor coste de JS por página.

- **Tilt 3D**: `--rx/--ry` (máx. 9°) las fija `useGlassPointer` desde el puntero; `--ty/--s` vienen de CSS (hover/active). Se combinan en un solo `transform` para que JS y CSS no compitan. Con `prefers-reduced-motion` no se inclina.
- **Sin filtros SVG en `backdrop-filter`**: el vidrio es solo `blur()` + `saturate()`. La refracción con `url(#filtro)` (botones y `GlassSurface` de las Card) se eliminó: sobre fondos lisos no se veía y se recalculaba en cada frame (GPU). No reintroducirla.
- **`backdrop-filter` solo donde se ve**: los botones `solid` son opacos y no lo llevan; la nav del header lo quita (`on-panel`) cuando el panel `glass-panel-strong` ya desenfoca. Cada `backdrop-filter` visible se recalcula en cada frame de scroll o animación.

### Core Web Vitals (medido con Lighthouse)

- **El contenido nunca llega oculto en el HTML.** Los heros no usan reveal: la columna de texto se pinta directa (LCP) y la secundaria entra con `motion-safe:animate-fade-in-up` (CSS, al cargar).
- **Scroll reveal** (`ScrollReveal` + `.scroll-reveal` en `globals.css`): animación scroll-driven nativa (`animation-timeline: view()`), ligada al scroll y reversible, también en móvil. Se anima el contenido, nunca la `<section>` (sus fondos alternos se verían desplazarse). Cascada: pasar `index` a cada item y declarar en el grid las columnas por breakpoint con `--reveal-cols` (p. ej. `md:[--reveal-cols:2] lg:[--reveal-cols:3]`); el retraso solo se aplica dentro de la fila. Sin soporte o con `prefers-reduced-motion`, el contenido se ve sin animación.
- `AnimatedHeading` reserva la altura de línea en SSR con `md:h-[var(--heading-line-height)]` y `minHeight` en cliente, para que el swap a `StrokeText` (canvas/SVG) no produzca CLS. En móvil el texto se renderiza natural.
- Los efectos de canvas/WebGL (`CursorGrid`, `GlowCursorFx`) solo se montan en desktop (`useIsMobile`) y tras idle/visibilidad; `HeroBackground` los difiere.
- **Ningún loop de `requestAnimationFrame` corre en reposo**: `CursorGrid` y `GlowCursorFx` duermen cuando no hay nada visible que pintar (sin puntero, apagado o fuera de pantalla) y despiertan con el puntero o un `IntersectionObserver`.
- `Section` usa `content-visibility: auto` con `contain-intrinsic-size`.
- **LCP móvil (Lighthouse simulado, ~3,0–3,5 s en la home): ya no hay palancas baratas.** El elemento LCP es texto del hero y el LCP real medido sin throttling es ≈ FCP (~1,4 s en producción); lo simulado lo domina el runtime del App Router (~200 KiB gz) y el documento (~49 KiB gz: ~27 de marcado + ~21 de payload RSC). Probado y descartado, no repetir: `experimental.inlineCss` (el CSS se duplica en el payload RSC: HTML 49 → 71 KiB, sin mejora de LCP), quitar el preload de Modica y diferir `GlowCursorFx` (sin efecto medible en LCP), `browserslist` más moderno (los polyfills de Next son 1,4 KB; el "JS heredado" de Lighthouse es una estimación inflada) y diferir el JSON-LD (1,2 KiB gz, y debe estar en el HTML). Las pasadas de Lighthouse en local son bimodales (3,2 / 3,5 / 3,8 s): comparar con ≥4 pasadas y mirar mínimos, no una sola medición.
- **Sin framer-motion** (eliminado: ~44 KB gz en el bundle). Entradas/salidas/reveals con CSS; efectos con inercia con `createSpringAnimator` (`lib/spring.ts`, mismos parámetros físicos que `useSpring`), que solo corre mientras hay movimiento. Entradas con la variante `starting:` (`@starting-style`) y salidas con `usePresence` + clase de salida; `prefers-reduced-motion` con `usePrefersReducedMotion` (`lib/use-reduced-motion.ts`).
- **Efectos ligados al puntero sin `setState` por frame**: escribir variables CSS en el nodo (`style.setProperty`), como `useGlassPointer` y `BorderGlow`.
- SDKs que solo se usan en una acción (p. ej. `@emailjs/browser`) se importan con `import()` en esa acción. `gtag.js` va con `lazyOnload`; el init (consentimiento + cola en `dataLayer`) con `afterInteractive`.

### Transición de página (wipe)

`PageTransition` (`components/animations/`) usa la View Transitions API vía `<ViewTransition>` de React (lo incluye Next, 0 kB extra). Reglas:

- Envolver **todo** el contenido de cada página (JSON-LD incluido) y dejarlo como **primer hijo de `<main>`**: enter/exit exige preceder a cualquier nodo DOM del contenedor.
- El panel `dark` es un `<ViewTransition name="page-wipe-panel">` **hermano**, animado desde `globals.css`; enter/exit anidados no se activan. El panel persiste entre páginas (React reutiliza el nodo), así que el barrido va en `default="page-wipe-sweep"`, no en `share` (con `default="none"` el panel no se animaría).
- `<main>` debe ser opaco (`relative bg-white`) para ocultar el panel en reposo (`z-index: -1`).
- Sin soporte del navegador (Firefox) la navegación ocurre con normalidad, sin animación; `prefers-reduced-motion` desactiva el barrido.
- **No re-añadir `loading.tsx`**: su fallback de Suspense hace parpadear el loader y compite con el wipe; la transición es la única señal de navegación. Los enlaces internos deben usar `next/link` (nunca `<a>`), o la navegación será una recarga completa sin transición.

### Imágenes

- La UI no usa imágenes raster: los logos son SVG inline (`components/ui/brand/`) y el hero es CSS/canvas. El único raster es `public/images/og-image.jpg` (1200×630) para Open Graph/Twitter.
- Si se añade una imagen LCP: `next/image` con `width`/`height`, `sizes`, alt descriptivo y `preload` (en Next 16 `priority` está deprecado).

## Tokens de diseño (kit de marca)

Definidos en `src/styles/globals.css` (`@theme`). **No** inventar colores fuera de esta paleta:

| Token | Hex | Uso |
|---|---|---|
| `teal-light` | `#5BC7D0` | Acentos, CTAs, highlights, bordes glassmorphism |
| `dark` | `#000F13` | Fondos oscuros, texto principal, navbar |
| `white` | `#ffffff` | Fondos claros, texto sobre oscuro |

Tipografías: **Modica** (titulares → `font-display`) y **Century Gothic** (cuerpo → `font-sans`), en WOFF2 (Century Gothic subseteada a latín, hinting conservado), cargadas con `next/font/local` en `src/lib/fonts.ts` (`fontVariables`), usadas por `app/[lang]/layout.tsx` y `global-not-found.tsx`. No añadir fuentes de `next/font/google`: se cuelan en el CSS global y se precargan en todas las páginas.

Utilities custom: `text-gradient-brand`, `bg-grid-pattern` y `glass-panel*` (definidas con `@utility`).

## Contenido y datos — dónde editarlos

- **Copy bilingüe:** `src/lib/i18n/es.json` y `src/lib/i18n/en.json`. Ambos comparten claves: si añades una, añádela en los dos. Metadata de cada página en `metadata.*` y documentos legales en `legal.*` (estructura `sections: [{ heading, blocks }]`, donde cada bloque es un párrafo o `{ items: [...] }`; los datos de contacto van como `{email}`, `{phone}`, `{site}`, `{crmPrivacy}` y `{gaCookie}` y se rellenan desde las constantes con `fillLegalText`).
- **Contacto y redes:** `src/lib/constants/site.ts` (email, RRSS y `CONTACT_PHONE`, el número de Andrea). Ese número es **solo WhatsApp**: no se publica como enlace `tel:` ni como `telephone` en el JSON-LD (el `contactPoint` apunta a `wa.me`). `WHATSAPP_NUMBER` se deriva de `CONTACT_PHONE`.
- **Formulario:** `src/lib/constants/contact.ts` + `src/lib/validation.ts` (los mensajes viven en el JSON).
- **JSON-LD:** `src/lib/schema.ts`.
- **Landings de servicio:** ids y slugs en `src/lib/constants/services.ts`; copy en `servicePages.items.<id>` de ambos JSON (meta, hero, definición citable, incluye, proceso, audiencia, FAQ, relacionados, CTA). Añadir una landing = id + slugs + copy en los dos JSON.
- **Analítica y consentimiento:** GA4 en `src/components/analytics/GoogleAnalytics.tsx` (ID en `src/lib/constants/site.ts`), cargado con `next/script` (`afterInteractive`) solo en producción y con Consent Mode v2: analítica opt-out (`granted` por defecto) salvo en EEE/Reino Unido/Suiza (`OPT_IN_REGIONS`, `denied` hasta aceptar), y señales publicitarias (`AD_SIGNALS_DENIED`) siempre `denied` porque el sitio no hace publicidad. Los leads se miden con `trackLead` (`src/lib/analytics.ts`): `generate_lead` (formulario), `whatsapp_click` (botón flotante y formulario) y `schedule_call` (agendador); márcalos como eventos clave en GA4. No hay aviso de cookies automático: el panel `src/components/consent/CookieConsent.tsx` solo se abre desde «Preferencias de cookies» (footer) y guarda la decisión en `localStorage` (clave y helpers en `src/lib/consent.ts`), que prevalece sobre los valores por defecto. Textos en `cookieConsent.*` de los JSON.
- **Páginas legales:** rutas, metadata y fecha de versión (`LEGAL_UPDATED_AT`, se muestra en la página y va al sitemap: actualízala al cambiar el texto) en `src/lib/legal.ts`. Son indexables, emiten `WebPage` + `BreadcrumbList` y aparecen en sitemap y `llms.txt`. Base legal: Ley 1581 de 2012 y Decreto 1377 de 2013 (Colombia); si cambian los datos que recoge la web (formulario, proveedores, cookies), actualiza la política de privacidad y la de cookies.

Para cambiar copias, casos o datos de contacto: **editar los JSON/constants**, nunca el código de las vistas.

## Asistente de IA (chat del sitio)

- **Flujo:** `ChatLauncher` (en el layout de `(site)`) sustituye al botón flotante de WhatsApp; el panel se importa con `next/dynamic` solo al abrirlo (cero JS del chat en la carga inicial). Sus textos viven aparte, en `src/lib/i18n/chat/{es,en}.json`, para que viajen con el panel y no en el HTML de cada página; en `chat.*` de los JSON principales solo quedan los del botón. Cualquier parte de la página lo abre con `useChatStore().openChat()`.
- **Servidor:** `src/app/api/chat/route.ts` (API Route: endpoint público con streaming). Modelo `claude-haiku-5-5`, `effort: low`. El conocimiento es `buildLlmsFullTxt()` + planes, metodología y bots (`lib/chat/prompt.ts`), en un bloque de sistema cacheado (1 h); el idioma de la página va después del punto de caché. Cambiar copy en los JSON actualiza el chat.
- **Herramientas de UI (sin ejecución en servidor):** `ofrecer_andrea` → tarjeta con enlace a WhatsApp (Andrea) con un resumen prellenado; `mostrar_agenda` → `ChatBooking`, que reusa `getBookingSlots`/`bookCall`. La IA **nunca** reserva: la reserva exige que el usuario elija franja, rellene nombre/correo y marque el consentimiento.
- **Límites:** 20 mensajes del usuario por conversación, 500 caracteres por mensaje, `max_tokens` 2048, Origin = Host, 15 peticiones/min por IP en memoria (segunda capa) y la regla de rate limit del Firewall de Vercel sobre `/api/chat` (primera capa). `proxy.ts` excluye `/api/`.
- **Privacidad:** el historial vive solo en memoria del navegador; no se guarda en servidor. Anthropic figura como encargado en la política de privacidad.
- **Demos de bots (`/[lang]/demo`):** página `noindex`, fuera del menú y del sitemap; solo se llega desde la vitrina de bots y desde el asistente (herramienta `ofrecer_demo`). El visitante elige tienda online, marca personal con agenda o empresa de servicios (`DemoExperience`) y chatea con ese bot. Es el mismo `/api/chat` con `bot` en el cuerpo: prompt en `lib/chat/demos/prompts.ts` y herramientas que **sí se ejecutan en el servidor** con datos ficticios (`lib/chat/demos/{data,tools}.ts`), en un bucle acotado (`run-conversation.ts`, máx. 4 llamadas al modelo por turno). Cada herramienta emite tarjetas (`DemoCard`: productos, envío, resumen del pedido, horarios, cotización). **Las demos no cierran la venta:** la herramienta `cerrar_demo` muestra el lead tal como llegaría al CRM y abre el agendador real de NODUS (`ChatBooking`, la misma reserva del CRM con consentimiento) para que el visitante agende una llamada. Nada de los datos de prueba se guarda.
- **Vitrina de bots** (`views/BotsShowcase.tsx`, copy en `botsShowcase.*`): home (tras casos de éxito) y landing de `automatizacion-ia`. Conversaciones de ejemplo animadas por `useChatPlayback`: en SSR llegan completas en el HTML; con movimiento reducido no se animan.

## SEO Técnico

- **Toda metadata de página pasa por `buildPageMetadata`** (`src/lib/seo/metadata.ts`): Next fusiona `openGraph`/`twitter` de forma superficial, así que una página que defina `openGraph` a mano pierde la imagen, el locale y el site_name del layout. La factory genera canonical, `hreflang` (es, en, `x-default`, con slugs traducidos), OG completo (`es_LA`/`en_US`) y Twitter. Verificación de GSC/Bing por env (`GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`).
- JSON-LD: un `@graph` por página con `ProfessionalService` (`/#organization`), `WebSite` (`/#website`), `WebPage`/`AboutPage`/`ContactPage`/`CollectionPage`, `BreadcrumbList` y `Service` por landing (CRM/ARM añade `DefinedTerm` y `SoftwareApplication`). `FAQSection` emite su propio `FAQPage`. Renderizar siempre con `<JsonLd>`.
- `src/app/sitemap.ts` (home, services, 6 landings, about, contact y las 3 legales × 2 idiomas, `lastModified` fijo en `CONTENT_UPDATED_AT` y `LEGAL_UPDATED_AT`: actualízalos al cambiar contenido) y `src/app/robots.ts` (permite explícitamente los bots de IA de búsqueda y entrenamiento; no bloquea páginas `noindex` como `/onboarding`, porque el crawler tiene que poder leer esa etiqueta).
- GEO: `/llms.txt` (índice) y `/llms-full.txt` (contenido completo de las landings y FAQ) se generan desde los JSON en `src/lib/llms.ts`.
- El selector de idioma (Header) y `LanguageLinks` (footer, enlaces rastreables) usan `alternateLocalePath`, que traduce el slug de las landings.
- HTML semántico estricto: `<main>` único, **un solo `h1` por página** (incluidas `/services`, 404 y error), `<section>` con `id` para anclas, `aria-label` en navs, skip-link al inicio del `<main>`.
- El matcher de `src/proxy.ts` excluye `_next` y cualquier ruta con extensión (estáticos, `site.webmanifest`, `robots.txt`, `sitemap.xml`).

## Testing

- Tests en `__tests__/*.test.tsx` (Vitest + RTL + jest-dom).
- Imports explícitos desde `vitest` (`describe`, `it`, `expect`, `vi`) — sin globals.
- `next/root-params` se mockea en los tests de server components: `vi.mock('next/root-params', () => ({ lang: () => Promise.resolve('es') }))`.
- El setup (`vitest.setup.ts`) mockea IntersectionObserver/ResizeObserver/matchMedia y el contexto de canvas para GSAP/OGL.
- Tests de componentes críticos: Button, GlassButton, ScrollReveal, TiltedCard, Header, ContactForm, Hero, Footer, Input, Textarea, FAQSection, TechStack, ChatLauncher, ChatPanel, BotsShowcase/ChatDemo, ScrollToTop, BookingFlow, LegalPage, PageCtas, ServiceLanding; `seo.test.ts` (metadata, robots, sitemap, @graph, slugs, llms-full) y `chatProtocol`/`chatRoute` (validación, límites, stream). Añadir tests al crear UI nueva.

## Política de calidad (Sonar / ESLint)

- **Cero `any`** (explícito o implícito), cero imports/variables sin usar (`noUnusedLocals`/`noUnusedParameters`).
- Accesibilidad: contraste mínimo 4.5:1 en texto normal y 3:1 en texto grande — no usar `text-dark/40` o `/50` para texto pequeño sobre fondos claros; labels asociados; `aria-invalid`/`aria-describedby` en errores de formulario; `aria-hidden` en iconos decorativos; foco visible (`focus-visible`).
- Botones con `type` explícito; anchors con `href` real; iconos importados como `Icon` y renderizados con `aria-hidden`.
- Evitar `dangerouslySetInnerHTML` salvo el JSON-LD (patrón estándar).
- No añadir comentarios de código salvo que aporten información no deducible del propio código.
