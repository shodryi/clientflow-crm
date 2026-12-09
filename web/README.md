# ClientFlow Web

Frontend React, TypeScript y Vite de ClientFlow. Consume la API REST mediante
Fetch y utiliza React Router para la navegación. La descripción del producto,
la demo, los endpoints y la instalación del backend están en el
[README principal](../README.md).

## Configuración y ejecución

Se necesitan Node.js y npm. Para las pruebas, usar una versión de Node con soporte
nativo de TypeScript y de los relojes simulados de `node:test`; el entorno
verificado es **Node.js 25.8.0**.

Todos los comandos siguientes se ejecutan desde `web/`:

```sh
npm ci
```

Crear `.env` a partir de `.env.example` y definir la URL del backend:

```env
VITE_API_URL=http://localhost:3000
```

`VITE_API_URL` es obligatoria y Vite la incorpora al frontend durante la
compilación. No colocar secretos en variables `VITE_*` ni versionar `.env`,
tokens o credenciales privadas.

| Comando | Función |
|---|---|
| `npm run dev` | Inicia Vite para desarrollo, normalmente en `http://localhost:5173`. |
| `npm run build` | Ejecuta `tsc -b` y genera la compilación de producción en `dist/`. |
| `npx tsc -b` | Comprueba TypeScript por separado. |
| `npm run lint` | Ejecuta ESLint sobre todo el frontend. |
| `npm run preview` | Sirve localmente la compilación existente de `dist/`; no es el servidor de producción. |

## Organización

| Ubicación | Responsabilidad |
|---|---|
| `src/pages/` | Pantallas, estado de formularios, carga de datos y acciones. |
| `src/components/` | Layout, protección de rutas, símbolo de marca y componentes de presentación agrupados por área. |
| `src/context/` | Proveedor de autenticación, contexto y contrato compartido. |
| `src/hooks/` | Acceso a autenticación y ciclo de vida del aviso de espera. |
| `src/lib/` | Cliente HTTP, almacenamiento de sesión, etiquetas y controlador del temporizador. |
| `src/types/` | Tipos de las respuestas y entidades de la API. |
| `src/styles.css`, `src/styles/` | Tokens, estados compartidos y estilos por responsabilidad. |
| `public/` | Favicon, fuentes y licencias que Vite copia a la salida. |
| `tests/` | Pruebas deterministas del temporizador y de concurrencia. |

`DashboardPanel` y `DashboardBar` presentan los paneles y gráficos sin calcular
sus datos. `LeadPresentation` comparte paneles, etiquetas semánticas, enlaces e
iconos entre leads y clientes; `ClientFields` comparte los campos de creación y
edición de clientes. Los handlers y las validaciones permanecen en las páginas.

`BrandSymbol` contiene el símbolo geométrico compartido. `PublicIdentity` lo
reutiliza en las pantallas públicas y aporta dos patrones SVG decorativos
estáticos: **18 cuadrados en escritorio y tablet, 14 hasta 520 px**. CSS alterna
las variantes, excluidas del árbol de accesibilidad mediante `aria-hidden`.

## Estilos y accesibilidad

La aplicación utiliza exclusivamente tema claro, sin selector ni adaptación a
`prefers-color-scheme`. El documento y los controles nativos declaran el esquema
claro. La identidad combina verde bosque, marfil, blanco, carbón y arena, con
bordes finos y superficies planas.

`src/styles.css` importa los módulos y contiene los tokens generales, el foco
visible y las microinteracciones compartidas:

| Módulo en `src/styles/` | Responsabilidad |
|---|---|
| `fonts.css` | Declaraciones locales de IBM Plex Sans y Mono. |
| `lead-status.css` | Única fuente de colores semánticos para barras y etiquetas de estado. |
| `layout.css` | Sidebar, encabezado contextual y sesión. |
| `dashboard.css` | Métricas, paneles, gráficos y tabla del dashboard. |
| `leads.css` | Controles, tablas, fichas y notas compartidos bajo `.crm-page`. |
| `clients.css` | Composición específica de clientes sobre los estilos compartidos de gestión. |
| `public.css` | Login, formulario público, patrones y feedback de espera. |

El token `--color-field-border` define el borde de los controles editables por
separado de los bordes decorativos. El foco conserva el verde bosque y su anillo
exterior. Los formularios usan etiquetas asociadas y `aria-required` para los
campos obligatorios; los errores y el feedback emplean regiones `alert` o
`status` según corresponda. Las tablas con desplazamiento interno tienen foco
y nombre accesible, sin ocultar columnas para resolver el responsive.

La selección de navegación procede de `NavLink` y `aria-current="page"`, incluidas
las rutas de detalle. El indicador cuadrado es decorativo, no un checkbox.
Las transiciones especifican sus propiedades: duración general de 160 ms y
aparición de contenido de 180 ms. Los botones tienen hover y pulsación discreta;
las filas resaltan sin desplazarse y las flechas de detalle avanzan 3 px. Los
controles deshabilitados no participan de las microinteracciones.

`prefers-reduced-motion: reduce` elimina las transiciones, animaciones y
transformaciones interactivas, conservando los estados visuales. Esta preferencia
es independiente del tema claro.

## Autenticación y conexión

`context/AuthContext.tsx` exporta el proveedor; `context/auth-context.ts` contiene
el contexto y su tipo. Los consumidores usan `hooks/useAuth.ts`. La sesión se
persiste en almacenamiento local y `ProtectedRoute` protege las pantallas
privadas.

`AppLayout` comprueba `/health` inicialmente, cuando cambia la ruta, al recuperar
el foco y cada diez segundos. Su efecto retira el intervalo y el listener al
limpiarse. El resultado alimenta el indicador de conexión del encabezado.

### Aviso de conexión lenta

El login y el formulario público muestran un spinner durante su solicitud. Si
sigue pendiente después de **5000 ms**, aparece un aviso informativo sobre el
posible arranque del servidor de la demo en Render Free.

`usePendingNotice` vincula el controlador `lib/pending-notice.ts` al ciclo de vida
de React. Cada intento reinicia el temporizador, la finalización lo cancela y
oculta el aviso, y el desmontaje descarta avisos tardíos. `PendingFeedback`
comparte el spinner y el mensaje accesible con `role="status"`.

El aviso no cambia la autenticación ni el envío, no modifica los tiempos de
espera HTTP y no introduce reintentos, solicitudes adicionales o mecanismos para
mantener despierto el backend.

## Concurrencia de leads

El efecto de carga de `LeadsPage.tsx` depende de la página, cantidad de resultados,
búsqueda, estado, cliente y ordenamiento. Su limpieza invalida la carga anterior
cuando cambian esas dependencias o se desmonta la pantalla.

Sólo la carga vigente puede actualizar los leads, la paginación —incluido el
total—, el error y el indicador de carga. Una respuesta anterior, exitosa o
fallida, no puede sobrescribir esos estados ni finalizar prematuramente la carga
actual. Las solicitudes HTTP anteriores no se abortan: se descartan sus efectos
sobre el estado. Se mantienen la query, los valores predeterminados y la
frecuencia de solicitudes, sin debounce, caché ni reintentos. La carga de
clientes es independiente.

## Pruebas automatizadas

Con las dependencias de `web/` instaladas y el Node indicado anteriormente:

```sh
node --test tests/pending-notice.test.mjs tests/leads-concurrency.test.mjs
```

El comando ejecuta **22 pruebas** con el runner nativo de Node; no existe un
script `npm test` ni se necesita una biblioteca adicional de pruebas.

- **Ocho pruebas del temporizador:** importan directamente el controlador
  TypeScript y usan relojes simulados. Cubren el umbral de 5000 ms, finalización
  rápida y lenta, éxito/error, reinicio de intentos, cancelación antes y después
  del aviso y el ciclo de limpieza inicial de StrictMode. Los casos de
  éxito/error llaman a la finalización compartida del controlador; no simulan
  respuestas HTTP ni montan los formularios o el hook.
- **Catorce pruebas de concurrencia:** usan el compilador TypeScript existente
  para extraer y ejecutar el efecto real de carga de `LeadsPage`, su constructor
  de query y `ApiError` en un entorno controlado de `node:vm`. Las promesas
  controladas y los setters instrumentados comprueban parámetros, resultados,
  paginación, errores y carga: respuesta normal, orden inverso, cuatro cargas
  consecutivas, respuestas y errores obsoletos, errores vigentes, recuperación,
  invalidación/desmontaje, StrictMode y limpieza de filtros.

Las suites no necesitan API, base de datos ni navegador y no escriben datos
reales. No son pruebas de extremo a extremo ni una verificación visual, de
autenticación completa o de producción. Las acciones funcionales de escritura
deben verificarse en un entorno aislado o con una API simulada.

## Fuentes y despliegue

Las seis fuentes WOFF2 proceden del proyecto oficial IBM Plex: Sans en pesos
400, 500, 600 y 700, y Mono en 400 y 600. Se sirven desde `/fonts/` mediante
`styles/fonts.css`, sin solicitudes a proveedores externos. El bloque de marca
tiene su propia pila tipográfica.

Los orígenes y variantes están documentados en
[`public/fonts/README.md`](public/fonts/README.md); la licencia SIL Open Font
License 1.1 y el copyright de IBM se conservan en
[`public/fonts/OFL.txt`](public/fonts/OFL.txt).

En Vercel, configurar `web/` como raíz, `npm run build` como comando de
compilación y `dist/` como salida. Definir `VITE_API_URL` con la URL pública de la
API antes de compilar. `vercel.json` reescribe las rutas a `index.html` para que
funcione la navegación directa de React Router.

Vite copia `public/` a `dist/`, incluido el favicon SVG, las fuentes y sus
licencias. Estos recursos deben permanecer en Git; `.env`, `node_modules`,
`dist` y `.tmp` quedan excluidos. `npm run preview` permite revisar la salida
local después de compilar.
