# IBM Plex: fuentes locales

Recursos oficiales del proyecto [IBM Plex](https://github.com/IBM/plex),
distribuidos bajo SIL Open Font License 1.1. La licencia compartida, incluido el
aviso de copyright de IBM, está en `OFL.txt`.

- IBM Plex Sans: `IBMPlexSans-Regular.woff2` (400),
  `IBMPlexSans-Medium.woff2` (500), `IBMPlexSans-SemiBold.woff2` (600) y
  `IBMPlexSans-Bold.woff2` (700).
  [Directorio oficial de WOFF2 completos](https://github.com/IBM/plex/tree/master/packages/plex-sans/fonts/complete/woff2).
- IBM Plex Mono: `IBMPlexMono-Regular.woff2` (400) e
  `IBMPlexMono-SemiBold.woff2` (600).
  [Directorio oficial de WOFF2 completos](https://github.com/IBM/plex/tree/master/packages/plex-mono/fonts/complete/woff2).

Las fuentes completas incluyen los caracteres españoles. Se sirven desde
`/fonts/` mediante `src/styles/fonts.css`, sin conexión con servidores externos.
Vite las copia a `dist/fonts/` al compilar. Conservar estos archivos y su licencia
en Git para que también estén disponibles en Vercel.
