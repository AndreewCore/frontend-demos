# AndreewCodes — frontend demos

A dependency-free personal dev site, published under the pseudonym
**AndreewCodes**: it shows projects only — no legal name, résumé or education
history (those are shared privately with clients). No build step, no framework —
plain HTML, CSS and JS. Aimed at **remote international roles**, bilingual
(ES/EN) with light/dark themes in every design.

An interactive, bold portfolio: the home page is a vinyl record that picks one
of seven designs, each one a frontend demo of its own, around the same
projects and contact details.

## Routes

```
/                        index.html                 inicio: el disco que elige diseño
/styles/<diseño>/        styles/<diseño>/index.html portada de cada diseño
/styles/<diseño>/proyectos/                         sus proyectos
/styles/<diseño>/contacto/                          su contacto
/404.html                404.html                   error, con la estética de inicio
```

Diseños (carpeta → nombre ES / EN): `bento` Bento · `factory` Fábrica /
Factory · `dashboard` Dashboard · `showcase` Showcase · `stars` Estrellas /
Stars · `platformer` Plataformero / Platformer · `papers` Papeles / Papers.
La carpeta es también el prefijo de las claves propias del diseño en el
diccionario (`factory.*`, `disenos.factory`…). El orden de la rueda vive en
`styles/comun/opciones.js`.

```
styles/comun/            módulos compartidos (solo JS y piezas comunes):
  opciones.js            lista de diseños (orden de la rueda y del disco)
  textos.js + textos/    diccionario común: es.json y en.json
  preferencias.js/.css   tema claro/oscuro e idioma
  rueda.js/.css          rueda de diseños de cada página
  marca.js/.css          disco AC (logo) y transición de disco entre páginas
  cinta.js/.css          bucle de logos · avance.js scroll · videos.js vídeos perezosos
  disco.js · fondo.css   dibujo del vinilo, compartido por inicio y el 404
styles/<diseño>/         cada diseño con su propio estilo.css (no se comparte CSS
                         entre diseños)
assets/brand/            favicon y og-image (identidad)
assets/logos/            logos del stack que recorren las cintas
assets/fonts/            fuentes servidas desde el sitio: <familia>.css + sus .woff2
assets/demos/            demos de proyectos: .mp4/.webm/-poster.jpg servidos
assets/demos/originales/ grabaciones sin comprimir (fuera de git y del deploy)
```

Las rutas internas son **relativas** (cada `<body>` lleva `data-raiz` hasta
`styles/`), así que el sitio se puede servir en cualquier carpeta. El 404 es la
excepción: usa rutas absolutas porque se sirve en cualquier profundidad.

## Run it

```bash
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Maintaining it

1. **Text** — every visible text and label lives in
   `styles/comun/textos/es.json` and `en.json` (same keys in both). In the HTML,
   `data-t="clave"` fills the text and `data-ta="atributo:clave"` an attribute;
   the Spanish written in the HTML is the no-JS / search-engine fallback, so
   keep it in sync. Check everything with
   `http://localhost:8000/styles/comun/textos/verificar.html` (not published).
   After editing the dictionaries, bump `VERSION` in `styles/comun/textos.js`.
2. **Projects** — demos go in `assets/demos/` as `<proyecto>.mp4`, `.webm` and
   `-poster.jpg`; the original goes in `assets/demos/originales/`. Export at
   16:9 (the containers are 16:9):

   ```bash
   ffmpeg -i assets/demos/originales/x.gif -vf "fps=20,scale=854:480:flags=lanczos,setsar=1" \
     -c:v libx264 -pix_fmt yuv420p -crf 26 -preset slow -movflags +faststart -an assets/demos/x.mp4
   ffmpeg -i assets/demos/originales/x.gif -vf "fps=20,scale=854:480:flags=lanczos,setsar=1,format=yuv420p" \
     -c:v libvpx-vp9 -crf 38 -b:v 0 -row-mt 1 -an assets/demos/x.webm
   ffmpeg -ss 12 -i assets/demos/x.mp4 -frames:v 1 -q:v 4 assets/demos/x-poster.jpg
   ```

   When a file is re-exported under the same name, bump its `?v=` in the pages
   so browsers don't keep the old one.
3. **Cache** — every CSS/JS link carries `?v=N`: bump it whenever the file changes.
4. **Colors / fonts** — each design's tokens are at the top of its `estilo.css`.
   To add a font family, download its latin/latin-ext woff2 from Google Fonts
   into `assets/fonts/<family>/` and write its `<family>.css`.
5. **Pseudonym** — keep everything under the AndreewCodes name: no legal name,
   résumé, education or LinkedIn.

## SEO

- Only inicio (`/`) is indexed. Every page under `/styles/` and the 404 carry
  `noindex, follow`.
- `canonical`, `og:url` and `og:image` point to the GitHub Pages URL; the
  official site, [andreewcodes.dev](https://andreewcodes.dev), is a separate project.

## Deploy

GitHub Pages from `main` (root): https://andreewcore.github.io/frontend-demos/

The site lives under `/frontend-demos/`, so every path is relative. The only
exception is `404.html`, which Pages serves from any depth: its links use the
full Pages URL.
