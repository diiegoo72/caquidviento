# Caquiviento — contexto para Claude

Calendario de Adviento web, regalo de Diego para su novia Andrea ("Caqui"). Ya está publicado (aún sin enviar a ella):
**https://diiegoo72.github.io/caquidviento/** (GitHub Pages, rama `main`, raíz). Cada push a `main` se publica en 1–2 min y ella lo ve sin hacer nada.

## Reglas
- **Nunca hagas `git push` sin preguntar a Diego.** Commits sí, con mensajes claros en español.
- Todo el texto visible va en **español**, tono cariñoso y algo gracioso; firma **Diego**.
- El contenido de los regalos se edita **solo en `js/regalos.js`** (array `REGALOS` + `MENSAJES_BLOQUEO`). No metas contenido en la lógica.
- **Cuidado con los días ya desbloqueados** (día N se abre el N/12/2026 a las 00:00 hora de España): si un cambio afecta a un día que ella ya puede ver, avisa a Diego antes. Los cambios de un día deben estar subidos antes de su medianoche.
- Sin frameworks ni build: HTML + CSS + JS puro. Ilustraciones en SVG propio (nada de imágenes con copyright). `referencia.png` es solo referencia visual y no se commitea.
- Mobile-first (ella usa Android/Chrome): nada debe desbordar a 360 px, áreas táctiles ≥ 44 px, respetar `prefers-reduced-motion`.

## Vocabulario nuestro (úsalo en todo texto nuevo)
Diego irá diciendo más motes y expresiones: añádelos aquí, al array `MOTES` de `js/regalos.js` si es un mote, y úsalos en los textos. Repártelos con **mucha moderación**: como mucho un mote y una expresión por texto, no en cada frase (Diego lo ha pedido expresamente).

**Motes de Andrea:** Caqui, Caquiñotérreo, Caquiñoterrenal, Al-Caquet, Caq, Caquet, Caquiño, Cagarro, Anotop, Andriu, Gordiño. En `MENSAJES_BLOQUEO`, `{MOTE}` se sustituye por uno al azar (y `{N}` por el día). El saludo de la pantalla de espera también usa un mote al azar.

**Expresiones:**
- «Escolta!» → para decir «escucha» u «oye».
- «Tah como ilipollah» → para decirle que está tonta, que espabile (en broma).
- «Promete» → para prometer algo de forma muy cursi, en broma.
- «Iug» → de broma, justo después de decir algo demasiado empalagoso.
- «Onichan» → comodín, vale en cualquier contexto.
- «Añe-a-se-o» → para decir «¡bien!».
- Otras que usa Diego al escribir: «mi shica», «de to un poco vaya», «JOH!», «hacer el mangurrián», «nos lo merecemoishhh», «Besos de fresa» (despedida).

## Pantalla del contador (antes del 1/12)
Textos fijos en `index.html` (`#espera`). En `js/regalos.js`: `FRASES_FALTA` (línea bajo el contador según las noches que quedan / última hora) y `FRASES_ESPERA` (frases que rotan cada 6 s). Tocar el mote del saludo lo cambia por otro; el saludo se encoge solo para caber en una línea (`ajustarSaludo` en `app.js`).

## Juegos del día
`js/juego.js`. Los juegos están en el array `JUEGOS` de `js/regalos.js`: cada uno con `fecha`, `tipo`, textos (`titulo`, `intro`, `premioIntro`, `perder[]`, `ganar`), `premioTitulo` y `premio` (línea en blanco = párrafo nuevo; si hay varios párrafos se pinta como carta). Tipos:
- `'atrapa'` — saco con el dedo, regalos +1, carbón −2 (`objetivo`, `segundos`).
- `'memory'` — 6 u 8 parejas con iconos del calendario (`parejas`, `intentos`).
- `'corta'` — cortar papeletas deslizando el dedo: PP/Vox +1, izquierdas −2 (`objetivo`, `segundos`).
- `'rescata'` — tocar los recuerdos que salen volando de un disco duro roto +1, virus −2 (`objetivo`, `segundos`).
Opcional en cualquier juego: `escrutinio` (barras `[nombre, %, color]` antes del premio) y `escrutinioTitulo` (por defecto «Escrutinio al 100 %»).
Sale **siempre** al abrir o recargar la web el día de su `fecha` (hora España); no se guarda nada, puede jugar las veces que quiera. Ese día aparece «🎮 Jugar otra vez» bajo el contador (`#jugar-otra`). Para programar otro día basta con añadir una entrada. Prueba: `?prueba=caqui&fecha=2026-11-28T20:00` o `&juego=1`. Usa `window.CAQUI` (expuesto al final de `app.js`).
Historial: 27/11 atrapa → pista del día 1 (vale por un masaje relajante). 28/11 memory → cartita de Diego. 29/11 (elecciones) corta papeletas → escrutinio + carta de broma «de Pedro Sánchez». 4/12 rescata (Diego estuvo 1–4/12 sin ordenador por el disco duro) → carta de disculpa.

Regalos ya puestos: día 1 vale masaje, día 2 vídeo biblioteca + cena en el Minutejo (`assets/dia2-minutejo.mp4`), día 3 canción de Quevedo, día 4 invitación a una tarde en El Corte Inglés (semana del 7/12).

**Caché:** `index.html` carga CSS/JS con `?v=N`. Al cambiar cualquier CSS/JS, sube ese número en todos los enlaces para que el móvil no use versiones viejas.

## Estructura
- `index.html` — página, metas Open Graph (URL absoluta de GitHub Pages).
- `css/styles.css` — estilos. Paleta: rojo `#C0393B`, rosa `#F2A3A3`, crema `#F3E5CF`, verde `#1F9B57`, oro `#E8B64C`. Fuentes: Great Vibes (título), Fredoka (números/UI), Dancing Script (firma), Caveat (cartas).
- `js/regalos.js` — regalos. Tipos: `vale`, `invitacion`, `foto`, `carta`, `cancion` (Spotify), `video` (mp4 local o `youtube`; los mp4 verticales del móvil se adaptan solos con la clase `.vertical`); combinables con `imagen`/`spotify`/`video`/`youtube`. Cualquier regalo puede llevar `quiz` (preguntas tipo test, pleno o nada, antes de ver el regalo; se pinta en `pintarQuiz` de `app.js` y el pleno se guarda en localStorage `caquiviento-quiz`). El día 25 tiene modal especial.
- `js/app.js` — lógica: `LAYOUT` (posición, tamaño, color e ilustración de cada casilla en la rejilla de 4 columnas), fechas con `Intl` en Europe/Madrid, estados (espera / adviento / navidad), localStorage (`caquiviento-abiertas`), modal, confeti, nieve, música (mp3 o «Noche de paz» con Web Audio).
- `js/iconos.js` — ilustraciones SVG y patrones.
- `assets/` — `preview.png` (1200×630, se regenera desde `tools/preview.html`), `favicon.svg`, `fotos/`, y opcionalmente `video25.mp4` y `musica.mp3`. Archivos < 100 MB (límite de GitHub); fotos idealmente < 500 KB.

## Cómo verificar cambios
1. Servidor local: `python -m http.server 8765 --bind 127.0.0.1` en la raíz.
2. Modo prueba (no guarda nada): `?prueba=caqui&fecha=2026-12-14T18:00`, más `&abiertas=1,2,3` (marcar abiertas) y `&abrir=N` (abrir un regalo directamente). `?prueba=caqui&reset=1` borra el progreso.
3. Capturas en móvil real (390×844, `is_mobile`) con Playwright para Python (venv en el scratchpad, no en el repo; ya no hay Node tras cambiar el disco) usando el Chrome instalado (`executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe'`). Chrome headless por línea de comandos no baja de ~500 px de ancho, así que no sirve para capturas móviles.
4. Revisa las capturas, comprueba que no hay errores de consola ni scroll horizontal y corrige antes de hacer commit.
