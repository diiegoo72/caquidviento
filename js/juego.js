/* =========================================================
   Caquiviento — Juegos del día
   Los juegos (fecha, tipo, textos y premio) están en js/regalos.js (JUEGOS).
   Tipos: 'atrapa' (saco + regalos que caen), 'memory' (parejas),
   'corta' (papeletas) y 'rescata' (tocar recuerdos del disco roto).
   Usa utilidades de app.js expuestas en window.CAQUI.
   Modo prueba: ?prueba=caqui&fecha=2026-11-28T20:00  (o &juego=1 para forzarlo)
   No se guarda nada: se puede jugar las veces que quiera y al recargar empieza de cero.
   ========================================================= */
(function () {
  'use strict';

  const C = window.CAQUI;
  if (!C || typeof JUEGOS === 'undefined' || !JUEGOS.length || typeof ICONOS === 'undefined') return;

  const $ = sel => document.querySelector(sel);
  const dos = n => String(n).padStart(2, '0');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const p = C.partesMadrid(C.ahora());
  const hoy = `${p.y}-${dos(p.mo)}-${dos(p.d)}`;
  const forzar = C.PRUEBA && C.params.get('juego') === '1';
  const J = JUEGOS.find(j => j.fecha === hoy) || (forzar ? JUEGOS[JUEGOS.length - 1] : null);
  if (!J) return;

  const elJuego = $('#juego');
  const elMarcador = $('#juego-marcador');
  const elPanel = $('#juego-panel');
  const elTitulo = $('#juego-titulo');
  const elCuerpo = $('#juego-cuerpo');
  const elBoton = $('#juego-boton');
  const jugarOtra = $('#jugar-otra');

  let ganado = false;
  let premioHTML = '';
  // Un mismo mote para el título de victoria y el premio de esta visita
  const moteVisita = C.rellenar('{MOTE}');
  const conMote = t => String(t || '').replace(/\{MOTE\}/g, moteVisita);

  /* ---------- Paneles comunes (intro / perder / ganar) ---------- */
  let accionBoton = null;
  function mostrarPanel(titulo, cuerpoHTML, boton, accion) {
    elTitulo.textContent = titulo;
    elCuerpo.innerHTML = cuerpoHTML;
    elBoton.textContent = boton;
    accionBoton = accion;
    elPanel.hidden = false;
    elMarcador.hidden = true;
    setTimeout(() => elBoton.focus({ preventScroll: true }), 50);
  }
  elBoton.addEventListener('click', () => accionBoton && accionBoton());

  // El premio se genera una vez por visita (así el mote no cambia al volver a verlo)
  function htmlPremio() {
    if (!premioHTML) {
      const parrafos = C.rellenar(conMote(J.premio)).split(/\n{2,}/);
      const carta = parrafos.length > 1 ? ' carta' : '';
      premioHTML = `<div class="juego-pista${carta}">${parrafos.map(t => `<p>${esc(t).replace(/\n/g, '<br>')}</p>`).join('')}</div>`;
      // Barras opcionales tipo «escrutinio» antes del premio
      if (Array.isArray(J.escrutinio) && J.escrutinio.length) {
        premioHTML = `<div class="escrutinio"><p class="escrutinio-titulo">${esc(J.escrutinioTitulo || 'Escrutinio al 100 %')}</p>${J.escrutinio.map(([nombre, pct, color]) => `
          <div class="escrutinio-fila">
            <span class="escrutinio-nombre">${esc(nombre)}</span>
            <span class="escrutinio-barra"><i style="--pct:${Math.max(0, Math.min(100, +pct || 0))}%;--color:${esc(color || '#C0393B')}"></i></span>
            <span class="escrutinio-pct">${esc(pct)} %</span>
          </div>`).join('')}</div>` + premioHTML;
      }
    }
    return premioHTML;
  }

  function abrir() {
    elJuego.hidden = false;
    elJuego.classList.remove('saliendo');
    juego.preparar();
  }
  function cerrar() {
    juego.parar();
    elJuego.classList.add('saliendo');
    setTimeout(() => { elJuego.hidden = true; elJuego.classList.remove('saliendo'); }, 450);
  }

  function intro() {
    // Si ya ha ganado en esta visita, el premio se queda visible en la intro
    const premio = ganado ? `<p class="juego-premio">${esc(J.premioTitulo || 'Tu premio')}</p>${htmlPremio()}`
      : `<p class="juego-premio">${esc(J.premioIntro || '')}</p>`;
    mostrarPanel(J.titulo, `<p>${esc(juego.texto(J.intro))}</p>${premio}`, '¡A jugar!', empezar);
  }

  function empezar() {
    elPanel.hidden = true;
    elMarcador.hidden = false;
    juego.empezar();
  }

  function perder(extra) {
    mostrarPanel('¡Casi!', `<p>${esc(juego.texto(C.azar(J.perder), extra))}</p>`, 'Otra vez', empezar);
  }

  function ganar() {
    ganado = true;
    C.lanzarConfeti(window.innerWidth / 2, window.innerHeight / 3, 140);
    mostrarPanel(juego.texto(conMote(J.ganar)), htmlPremio(), 'Ver mi calendario 🎄', cerrar);
  }

  /* =========================================================
     Tipo «atrapa»: atrapar regalos con el saco
     ========================================================= */
  function juegoAtrapa() {
    const OBJETIVO = J.objetivo || 15;
    const SEGUNDOS = J.segundos || 30;
    const lienzo = $('#juego-lienzo');
    const ctx = lienzo.getContext('2d');
    lienzo.hidden = false;
    elMarcador.innerHTML = `<span>🎁 <strong id="juego-puntos">0</strong>/${OBJETIVO}</span><span>⏱️ <strong id="juego-tiempo">${SEGUNDOS}</strong></span>`;
    const elPuntos = $('#juego-puntos');
    const elTiempo = $('#juego-tiempo');

    function imagen(svg) {
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg width="100" height="100" '));
      return img;
    }
    const IMG = {
      regalo: imagen(ICONOS.regalo), caqui: imagen(ICONOS.caqui), estrella: imagen(ICONOS.estrella),
      bola: imagen(ICONOS.bola), carbon: imagen(ICONOS.carbon), saco: imagen(ICONOS.saco)
    };
    const BUENOS = ['regalo', 'caqui', 'estrella', 'bola', 'regalo', 'caqui'];

    let W = 0, H = 0;
    const saco = { x: 0, objetivo: 0, y: 0, tam: 100 };
    let cosas = [], textos = [], puntos = 0, transcurrido = 0, proxima = 0, temblor = 0, jugando = false, ultimo = 0;

    function ajustar() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      saco.tam = Math.min(W * 0.26, 120);
      saco.y = H - saco.tam - 22;
      if (!saco.x) saco.x = saco.objetivo = W / 2;
    }
    window.addEventListener('resize', () => { if (!elJuego.hidden) ajustar(); });

    function moverA(clientX) { saco.objetivo = Math.max(saco.tam / 2, Math.min(W - saco.tam / 2, clientX)); }
    lienzo.addEventListener('pointerdown', e => { moverA(e.clientX); });
    lienzo.addEventListener('pointermove', e => { if (jugando) moverA(e.clientX); });
    window.addEventListener('keydown', e => {
      if (!jugando) return;
      if (e.key === 'ArrowLeft') moverA(saco.objetivo - 40);
      if (e.key === 'ArrowRight') moverA(saco.objetivo + 40);
    });

    function soltar(progreso) {
      const malo = Math.random() < 0.28 + progreso * 0.16;
      const tam = Math.min(W * 0.14, 62) * (0.85 + Math.random() * 0.3);
      cosas.push({
        tipo: malo ? 'carbon' : BUENOS[Math.floor(Math.random() * BUENOS.length)],
        x: tam / 2 + Math.random() * (W - tam),
        y: -tam,
        tam,
        v: H * (0.44 + progreso * 0.38) * (0.85 + Math.random() * 0.3),
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 2.4
      });
    }

    function paso(t) {
      if (!jugando) return;
      const dt = Math.min((t - ultimo) / 1000, 0.05);
      ultimo = t;
      if (!document.hidden) actualizar(dt);
      dibujar();
      if (jugando) requestAnimationFrame(paso);
    }

    function actualizar(dt) {
      transcurrido += dt;
      const progreso = Math.min(transcurrido / SEGUNDOS, 1);
      const resto = Math.max(0, Math.ceil(SEGUNDOS - transcurrido));
      if (elTiempo.textContent !== String(resto)) elTiempo.textContent = resto;

      proxima -= dt;
      if (proxima <= 0) { soltar(progreso); proxima = 0.62 - progreso * 0.27; }

      saco.x += (saco.objetivo - saco.x) * Math.min(1, dt * 16);
      temblor = Math.max(0, temblor - dt);

      const boca = saco.y + saco.tam * 0.32;
      for (const c of cosas) {
        c.y += c.v * dt;
        c.rot += c.vr * dt;
        if (!c.fin && c.y + c.tam * 0.3 >= boca && c.y < boca + saco.tam * 0.35 && Math.abs(c.x - saco.x) < saco.tam * 0.38) {
          c.fin = true;
          if (c.tipo === 'carbon') {
            puntos = Math.max(0, puntos - 2);
            temblor = 0.35;
            if (navigator.vibrate) navigator.vibrate(120);
            textos.push({ x: c.x, y: boca, t: '-2', color: '#3A2A22', vida: 0 });
          } else {
            puntos++;
            textos.push({ x: c.x, y: boca, t: '+1', color: '#1F9B57', vida: 0 });
          }
          elPuntos.textContent = puntos;
        }
      }
      cosas = cosas.filter(c => !c.fin && c.y < H + c.tam);
      for (const x of textos) { x.vida += dt; x.y -= 50 * dt; }
      textos = textos.filter(x => x.vida < 0.7);

      if (puntos >= OBJETIVO) { jugando = false; cosas = []; dibujar(); return ganar(); }
      if (transcurrido >= SEGUNDOS) { jugando = false; return perder({ puntos, faltan: OBJETIVO - puntos }); }
    }

    function dibujar() {
      ctx.save();
      ctx.clearRect(0, 0, W, H);
      if (temblor > 0) ctx.translate((Math.random() - 0.5) * 12 * temblor / 0.35, 0);
      for (const c of cosas) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.drawImage(IMG[c.tipo], -c.tam / 2, -c.tam / 2, c.tam, c.tam);
        ctx.restore();
      }
      ctx.drawImage(IMG.saco, saco.x - saco.tam / 2, saco.y, saco.tam, saco.tam);
      ctx.font = '700 24px Fredoka, system-ui, sans-serif';
      ctx.textAlign = 'center';
      for (const x of textos) {
        ctx.globalAlpha = 1 - x.vida / 0.7;
        ctx.fillStyle = x.color;
        ctx.strokeStyle = '#FFF8EE';
        ctx.lineWidth = 4;
        ctx.strokeText(x.t, x.x, x.y);
        ctx.fillText(x.t, x.x, x.y);
      }
      ctx.restore();
    }

    return {
      texto: (t, extra = {}) => C.rellenar(String(t)
        .replace(/\{OBJETIVO\}/g, OBJETIVO).replace(/\{SEGUNDOS\}/g, SEGUNDOS)
        .replace(/\{PUNTOS\}/g, extra.puntos ?? 0).replace(/\{FALTAN\}/g, extra.faltan ?? OBJETIVO)),
      preparar() { ajustar(); ctx.clearRect(0, 0, W, H); },
      empezar() {
        ajustar();
        cosas = []; textos = []; puntos = 0; transcurrido = 0; proxima = 0.4; temblor = 0;
        saco.x = saco.objetivo = W / 2;
        elPuntos.textContent = '0';
        elTiempo.textContent = SEGUNDOS;
        jugando = true;
        ultimo = performance.now();
        requestAnimationFrame(paso);
      },
      parar() { jugando = false; }
    };
  }

  /* =========================================================
     Tipo «memory»: encontrar las parejas (6 u 8)
     ========================================================= */
  function juegoMemory() {
    const INTENTOS = J.intentos || 18;
    const FIGURAS = ['caqui', 'regalo', 'reno', 'bola', 'muneco', 'estrella', 'jengibre', 'arbol'].slice(0, J.parejas === 8 ? 8 : 6);
    const PAREJAS = FIGURAS.length;
    const elTablero = $('#juego-memory');
    elTablero.classList.toggle('grande', PAREJAS === 8);
    elTablero.hidden = false;
    elMarcador.innerHTML = `<span>🃏 <strong id="mem-parejas">0</strong>/${PAREJAS}</span><span>Intentos <strong id="mem-intentos">0</strong>/${INTENTOS}</span>`;
    const elParejas = $('#mem-parejas');
    const elIntentos = $('#mem-intentos');

    let abiertas = [], parejas = 0, intentos = 0, bloqueado = false, activo = false;

    function barajar(lista) {
      for (let i = lista.length - 1; i > 0; i--) {
        const k = Math.floor(Math.random() * (i + 1));
        [lista[i], lista[k]] = [lista[k], lista[i]];
      }
      return lista;
    }

    function repartir() {
      elTablero.innerHTML = barajar([...FIGURAS, ...FIGURAS]).map(f => `
        <button type="button" class="mem-carta" data-figura="${f}" aria-label="Carta boca abajo">
          <span class="mem-interior">
            <span class="mem-cara mem-dorso" aria-hidden="true">${ICONOS.copo}</span>
            <span class="mem-cara mem-frente" aria-hidden="true">${ICONOS[f]}</span>
          </span>
        </button>`).join('');
    }

    elTablero.addEventListener('click', e => {
      const carta = e.target.closest('.mem-carta');
      if (!carta || !activo || bloqueado || carta.classList.contains('volteada')) return;
      carta.classList.add('volteada');
      carta.setAttribute('aria-label', 'Carta: ' + carta.dataset.figura);
      abiertas.push(carta);
      if (abiertas.length < 2) return;

      intentos++;
      elIntentos.textContent = intentos;
      const [a, b] = abiertas;
      abiertas = [];
      if (a.dataset.figura === b.dataset.figura) {
        a.classList.add('acertada'); b.classList.add('acertada');
        parejas++;
        elParejas.textContent = parejas;
        if (parejas === PAREJAS) { activo = false; setTimeout(ganar, 600); return; }
      } else {
        bloqueado = true;
        setTimeout(() => {
          [a, b].forEach(c => { c.classList.remove('volteada'); c.setAttribute('aria-label', 'Carta boca abajo'); });
          bloqueado = false;
        }, 800);
      }
      if (intentos >= INTENTOS && parejas < PAREJAS) {
        activo = false;
        setTimeout(() => perder({ parejas }), 900);
      }
    });

    return {
      texto: (t, extra = {}) => C.rellenar(String(t)
        .replace(/\{INTENTOS\}/g, INTENTOS).replace(/\{TOTAL\}/g, PAREJAS).replace(/\{PAREJAS\}/g, extra.parejas ?? 0)),
      preparar() { if (!elTablero.children.length) repartir(); },
      empezar() {
        abiertas = []; parejas = 0; intentos = 0; bloqueado = false; activo = true;
        elParejas.textContent = '0';
        elIntentos.textContent = '0';
        repartir();
      },
      parar() { activo = false; }
    };
  }

  /* =========================================================
     Tipo «corta»: cortar papeletas deslizando el dedo
     Malas (suman al cortarlas): PP y Vox. Buenas (restan): izquierdas.
     ========================================================= */
  function juegoCorta() {
    const OBJETIVO = J.objetivo || 18;
    const SEGUNDOS = J.segundos || 30;
    const PARTIDOS = [
      { nombre: 'PP', color: '#1D84CE', malo: true },
      { nombre: 'VOX', color: '#5BAE24', malo: true },
      { nombre: 'PSOE', color: '#E30613', malo: false },
      { nombre: 'SUMAR', color: '#E5007E', malo: false },
      { nombre: 'PODEMOS', color: '#6B2C6E', malo: false }
    ];
    const MALOS = PARTIDOS.filter(x => x.malo), BUENOS = PARTIDOS.filter(x => !x.malo);

    const lienzo = $('#juego-lienzo');
    const ctx = lienzo.getContext('2d');
    lienzo.hidden = false;
    elMarcador.innerHTML = `<span>✂️ <strong id="juego-puntos">0</strong>/${OBJETIVO}</span><span>⏱️ <strong id="juego-tiempo">${SEGUNDOS}</strong></span>`;
    const elPuntos = $('#juego-puntos');
    const elTiempo = $('#juego-tiempo');

    let W = 0, H = 0, G = 0;
    let papeletas = [], trozos = [], chispas = [], textos = [], estela = [];
    let puntos = 0, transcurrido = 0, proxima = 0, temblor = 0, jugando = false, ultimo = 0, dedo = null;

    function ajustar() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      G = H * 1.05; // gravedad (px/s²)
    }
    window.addEventListener('resize', () => { if (!elJuego.hidden) ajustar(); });

    /* --- Dedo: estela y cortes --- */
    function punto(e) { return { x: e.clientX, y: e.clientY, t: performance.now() }; }
    lienzo.addEventListener('pointerdown', e => {
      if (!jugando) return;
      lienzo.setPointerCapture?.(e.pointerId);
      dedo = punto(e);
      estela.push({ ...dedo, corte: false });
    });
    lienzo.addEventListener('pointermove', e => {
      if (!jugando || !dedo) return;
      const p2 = punto(e);
      cortar(dedo, p2);
      estela.push(p2);
      dedo = p2;
    });
    const soltarDedo = () => { dedo = null; estela.push(null); };
    lienzo.addEventListener('pointerup', soltarDedo);
    lienzo.addEventListener('pointercancel', soltarDedo);

    // Distancia de un punto al segmento a–b
    function distSegmento(px, py, a, b) {
      const dx = b.x - a.x, dy = b.y - a.y;
      const l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l2));
      return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
    }

    function cortar(a, b) {
      for (const p of papeletas) {
        if (p.cortada || distSegmento(p.x, p.y, a, b) > p.radio) continue;
        p.cortada = true;
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        // Dos mitades que salen despedidas en perpendicular al corte
        for (const s of [-1, 1]) {
          trozos.push({ ...p, mitad: s, vx: p.vx + Math.cos(ang + Math.PI / 2) * 120 * s, vy: p.vy - 60, vr: p.vr + 3 * s, vida: 0 });
        }
        if (p.partido.malo) {
          puntos++;
          textos.push({ x: p.x, y: p.y, t: '+1', color: '#1F9B57', vida: 0 });
          for (let i = 0; i < 10; i++) {
            const an = Math.random() * Math.PI * 2, v = 80 + Math.random() * 160;
            chispas.push({ x: p.x, y: p.y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 80, c: Math.random() < 0.5 ? '#FFF8EE' : p.partido.color, vida: 0 });
          }
        } else {
          puntos = Math.max(0, puntos - 2);
          temblor = 0.35;
          if (navigator.vibrate) navigator.vibrate(120);
          textos.push({ x: p.x, y: p.y, t: '-2', color: '#3A2A22', vida: 0 });
        }
        elPuntos.textContent = puntos;
      }
    }

    /* --- Papeletas --- */
    function lanzar(progreso) {
      const malo = Math.random() < 0.5;
      const partido = (malo ? MALOS : BUENOS)[Math.floor(Math.random() * (malo ? MALOS : BUENOS).length)];
      const ancho = Math.min(W * 0.24, 104);
      const x = W * 0.15 + Math.random() * W * 0.7;
      // Velocidad para que suba hasta el 25–55 % superior de la pantalla
      const alturaMax = H * (0.25 + Math.random() * 0.3);
      const vy = -Math.sqrt(2 * G * (H - alturaMax));
      const vx = (W / 2 - x) * (0.4 + Math.random() * 0.5) + (Math.random() - 0.5) * 60;
      papeletas.push({
        partido, x, y: H + ancho * 0.7, vx, vy: vy * (1 + progreso * 0.08),
        rot: (Math.random() - 0.5) * 0.8, vr: (Math.random() - 0.5) * 3,
        ancho, alto: ancho * 1.3, radio: ancho * 0.62
      });
    }

    function dibujarPapeleta(p, mitad) {
      const w = p.ancho, h = p.alto;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (mitad) { // recorta la mitad izquierda o derecha
        ctx.beginPath();
        ctx.rect(mitad < 0 ? -w / 2 - 2 : 0, -h / 2 - 2, w / 2 + 2, h + 4);
        ctx.clip();
        ctx.translate(mitad * 6, 0);
      }
      ctx.shadowColor = 'rgba(60, 5, 8, .35)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = p.partido.color;
      ctx.fillRect(-w / 2, -h / 2, w, h * 0.34);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(w * (p.partido.nombre.length > 5 ? 0.17 : 0.24))}px Fredoka, system-ui, sans-serif`;
      ctx.fillText(p.partido.nombre, 0, -h / 2 + h * 0.17);
      // Líneas de "candidatos"
      ctx.fillStyle = 'rgba(58, 42, 34, .28)';
      for (let i = 0; i < 4; i++) ctx.fillRect(-w * 0.34, -h / 2 + h * (0.46 + i * 0.13), w * (0.68 - (i % 2) * 0.2), Math.max(2, h * 0.035));
      ctx.strokeStyle = 'rgba(58, 42, 34, .25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1);
      ctx.restore();
    }

    /* --- Bucle --- */
    function paso(t) {
      if (!jugando) return;
      const dt = Math.min((t - ultimo) / 1000, 0.05);
      ultimo = t;
      if (!document.hidden) actualizar(dt);
      dibujar();
      if (jugando) requestAnimationFrame(paso);
    }

    function actualizar(dt) {
      transcurrido += dt;
      const progreso = Math.min(transcurrido / SEGUNDOS, 1);
      const resto = Math.max(0, Math.ceil(SEGUNDOS - transcurrido));
      if (elTiempo.textContent !== String(resto)) elTiempo.textContent = resto;

      proxima -= dt;
      if (proxima <= 0) {
        lanzar(progreso);
        if (Math.random() < 0.25 + progreso * 0.35) lanzar(progreso);
        proxima = 0.95 - progreso * 0.4;
      }

      for (const p of papeletas) { p.vy += G * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
      papeletas = papeletas.filter(p => !p.cortada && !(p.vy > 0 && p.y > H + p.alto));
      for (const q of trozos) { q.vida += dt; q.vy += G * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; }
      trozos = trozos.filter(q => q.y < H + q.alto);
      for (const c of chispas) { c.vida += dt; c.vy += G * 0.6 * dt; c.x += c.vx * dt; c.y += c.vy * dt; }
      chispas = chispas.filter(c => c.vida < 0.8);
      for (const x of textos) { x.vida += dt; x.y -= 50 * dt; }
      textos = textos.filter(x => x.vida < 0.7);
      const ahora = performance.now();
      estela = estela.filter(e => e === null || ahora - e.t < 160);
      temblor = Math.max(0, temblor - dt);

      if (puntos >= OBJETIVO) { jugando = false; papeletas = []; dibujar(); return ganar(); }
      if (transcurrido >= SEGUNDOS) { jugando = false; return perder({ puntos, faltan: OBJETIVO - puntos }); }
    }

    function dibujar() {
      ctx.save();
      ctx.clearRect(0, 0, W, H);
      if (temblor > 0) ctx.translate((Math.random() - 0.5) * 12 * temblor / 0.35, 0);
      for (const q of trozos) dibujarPapeleta(q, q.mitad);
      for (const p of papeletas) dibujarPapeleta(p, 0);
      for (const c of chispas) {
        ctx.globalAlpha = 1 - c.vida / 0.8;
        ctx.fillStyle = c.c;
        ctx.fillRect(c.x - 3, c.y - 2, 6, 4);
      }
      ctx.globalAlpha = 1;
      // Estela del dedo
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const ahora = performance.now();
      for (let i = 1; i < estela.length; i++) {
        const a = estela[i - 1], b = estela[i];
        if (!a || !b) continue;
        const vida = 1 - (ahora - b.t) / 160;
        ctx.strokeStyle = `rgba(255, 248, 238, ${Math.max(0, vida)})`;
        ctx.lineWidth = 2 + 6 * Math.max(0, vida);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.font = '700 26px Fredoka, system-ui, sans-serif';
      ctx.textAlign = 'center';
      for (const x of textos) {
        ctx.globalAlpha = 1 - x.vida / 0.7;
        ctx.fillStyle = x.color;
        ctx.strokeStyle = '#FFF8EE';
        ctx.lineWidth = 4;
        ctx.strokeText(x.t, x.x, x.y);
        ctx.fillText(x.t, x.x, x.y);
      }
      ctx.restore();
    }

    return {
      texto: (t, extra = {}) => C.rellenar(String(t)
        .replace(/\{OBJETIVO\}/g, OBJETIVO).replace(/\{SEGUNDOS\}/g, SEGUNDOS)
        .replace(/\{PUNTOS\}/g, extra.puntos ?? 0).replace(/\{FALTAN\}/g, extra.faltan ?? OBJETIVO)),
      preparar() { ajustar(); ctx.clearRect(0, 0, W, H); },
      empezar() {
        ajustar();
        papeletas = []; trozos = []; chispas = []; textos = []; estela = [];
        puntos = 0; transcurrido = 0; proxima = 0.3; temblor = 0; dedo = null;
        elPuntos.textContent = '0';
        elTiempo.textContent = SEGUNDOS;
        jugando = true;
        ultimo = performance.now();
        requestAnimationFrame(paso);
      },
      parar() { jugando = false; },
      // Para pruebas automáticas
      _estado: () => ({ papeletas: papeletas.map(p => ({ x: p.x, y: p.y, malo: p.partido.malo })), puntos })
    };
  }

  /* =========================================================
     Tipo «rescata»: tocar los recuerdos que salen volando de un
     disco duro roto (+1). Los virus restan 2.
     ========================================================= */
  function juegoRescata() {
    const OBJETIVO = J.objetivo || 20;
    const SEGUNDOS = J.segundos || 30;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lienzo = $('#juego-lienzo');
    const ctx = lienzo.getContext('2d');
    lienzo.hidden = false;
    lienzo.setAttribute('aria-label', 'Juego: rescata los recuerdos');
    elMarcador.innerHTML = `<span>💾 <strong id="juego-puntos">0</strong>/${OBJETIVO}</span><span>⏱️ <strong id="juego-tiempo">${SEGUNDOS}</strong></span>`;
    const elPuntos = $('#juego-puntos');
    const elTiempo = $('#juego-tiempo');

    function imagen(svg) {
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg width="100" height="100" '));
      return img;
    }
    const BUENOS = ['corazon', 'foto', 'regalo', 'caqui', 'estrella', 'corazon', 'foto'];
    const IMG = {};
    for (const n of [...new Set(BUENOS), 'bicho', 'disco']) IMG[n] = imagen(ICONOS[n]);
    const COLORES = ['#FFF8EE', '#E8B64C', '#F2A3A3', '#1F9B57'];

    let W = 0, H = 0, G = 0;
    const disco = { x: 0, y: 0, tam: 110, sacudida: 0 };
    let cosas = [], chispas = [], textos = [];
    let puntos = 0, transcurrido = 0, proxima = 0, temblor = 0, proximaChispa = 0, jugando = false, ultimo = 0;

    function ajustar() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      G = H * 0.9;
      disco.tam = Math.min(W * 0.3, 130);
      disco.x = W / 2;
      disco.y = H - disco.tam - 22;
    }
    window.addEventListener('resize', () => { if (!elJuego.hidden) ajustar(); });

    // Un recuerdo (o un virus) sale disparado del disco
    function lanzar(progreso) {
      const malo = Math.random() < 0.24 + progreso * 0.14;
      const tam = Math.min(W * 0.16, 70) * (0.9 + Math.random() * 0.2);
      const x = disco.x + (Math.random() - 0.5) * disco.tam * 0.5;
      const y = disco.y + disco.tam * 0.2;
      const alturaMax = H * (0.12 + Math.random() * 0.38);
      const vy = -Math.sqrt(2 * G * (y - alturaMax));
      const tVuelo = 2 * -vy / G;
      const destino = tam / 2 + Math.random() * (W - tam); // dónde caería, dentro de la pantalla
      cosas.push({
        tipo: malo ? 'bicho' : BUENOS[Math.floor(Math.random() * BUENOS.length)],
        x, y, tam, vx: (destino - x) / tVuelo, vy,
        rot: (Math.random() - 0.5) * 0.6, vr: (Math.random() - 0.5) * 2.5
      });
      disco.sacudida = 0.2;
    }

    function chisporroteo(x, y, n, colores, fuerza = 160) {
      for (let i = 0; i < n; i++) {
        const an = Math.random() * Math.PI * 2, v = fuerza * (0.5 + Math.random());
        chispas.push({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 60, c: colores[Math.floor(Math.random() * colores.length)], vida: 0 });
      }
    }

    // Tocar: rescata el recuerdo más cercano al dedo (radio generoso)
    lienzo.addEventListener('pointerdown', e => {
      if (!jugando) return;
      let mejor = null, dMejor = Infinity;
      for (const c of cosas) {
        const d = Math.hypot(c.x - e.clientX, c.y - e.clientY);
        if (d < Math.max(c.tam * 0.7, 30) && d < dMejor) { mejor = c; dMejor = d; }
      }
      if (!mejor) return;
      mejor.fin = true;
      if (mejor.tipo === 'bicho') {
        puntos = Math.max(0, puntos - 2);
        if (!reducido) temblor = 0.35;
        if (navigator.vibrate) navigator.vibrate(120);
        textos.push({ x: mejor.x, y: mejor.y, t: '-2', color: '#3A2A22', vida: 0 });
        chisporroteo(mejor.x, mejor.y, 8, ['#6BBF3A', '#3D7A2A']);
      } else {
        puntos++;
        textos.push({ x: mejor.x, y: mejor.y, t: '+1', color: '#1F9B57', vida: 0 });
        chisporroteo(mejor.x, mejor.y, reducido ? 4 : 10, COLORES);
      }
      elPuntos.textContent = puntos;
    });

    function paso(t) {
      if (!jugando) return;
      const dt = Math.min((t - ultimo) / 1000, 0.05);
      ultimo = t;
      if (!document.hidden) actualizar(dt);
      dibujar();
      if (jugando) requestAnimationFrame(paso);
    }

    function actualizar(dt) {
      transcurrido += dt;
      const progreso = Math.min(transcurrido / SEGUNDOS, 1);
      const resto = Math.max(0, Math.ceil(SEGUNDOS - transcurrido));
      if (elTiempo.textContent !== String(resto)) elTiempo.textContent = resto;

      proxima -= dt;
      if (proxima <= 0) {
        lanzar(progreso);
        if (Math.random() < 0.15 + progreso * 0.3) lanzar(progreso);
        proxima = 0.75 - progreso * 0.3;
      }
      // El disco echa chispas de vez en cuando
      proximaChispa -= dt;
      if (!reducido && proximaChispa <= 0) {
        chisporroteo(disco.x + (Math.random() - 0.5) * disco.tam * 0.6, disco.y + disco.tam * 0.3, 4, ['#FFE38A', '#E8B64C', '#FFF8EE'], 110);
        proximaChispa = 0.4 + Math.random() * 0.6;
      }

      for (const c of cosas) { c.vy += G * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; }
      cosas = cosas.filter(c => !c.fin && !(c.vy > 0 && c.y > H + c.tam));
      for (const c of chispas) { c.vida += dt; c.vy += G * 0.6 * dt; c.x += c.vx * dt; c.y += c.vy * dt; }
      chispas = chispas.filter(c => c.vida < 0.7);
      for (const x of textos) { x.vida += dt; x.y -= 50 * dt; }
      textos = textos.filter(x => x.vida < 0.7);
      temblor = Math.max(0, temblor - dt);
      disco.sacudida = Math.max(0, disco.sacudida - dt);

      if (puntos >= OBJETIVO) { jugando = false; cosas = []; dibujar(); return ganar(); }
      if (transcurrido >= SEGUNDOS) { jugando = false; return perder({ puntos, faltan: OBJETIVO - puntos }); }
    }

    function dibujar() {
      ctx.save();
      ctx.clearRect(0, 0, W, H);
      if (temblor > 0) ctx.translate((Math.random() - 0.5) * 12 * temblor / 0.35, 0);
      // Disco (detrás de lo que sale volando)
      const sx = disco.sacudida > 0 && !reducido ? (Math.random() - 0.5) * 6 : 0;
      ctx.drawImage(IMG.disco, disco.x - disco.tam / 2 + sx, disco.y, disco.tam, disco.tam);
      for (const c of cosas) {
        ctx.save();
        ctx.translate(c.x, c.y);
        if (c.tipo !== 'bicho') { // halo crema para que se vean sobre el rojo
          ctx.fillStyle = 'rgba(255, 248, 238, .8)';
          ctx.beginPath(); ctx.arc(0, 0, c.tam * 0.56, 0, Math.PI * 2); ctx.fill();
        }
        ctx.rotate(c.rot);
        ctx.drawImage(IMG[c.tipo], -c.tam / 2, -c.tam / 2, c.tam, c.tam);
        ctx.restore();
      }
      for (const c of chispas) {
        ctx.globalAlpha = 1 - c.vida / 0.7;
        ctx.fillStyle = c.c;
        ctx.fillRect(c.x - 3, c.y - 2, 6, 4);
      }
      ctx.globalAlpha = 1;
      ctx.font = '700 26px Fredoka, system-ui, sans-serif';
      ctx.textAlign = 'center';
      for (const x of textos) {
        ctx.globalAlpha = 1 - x.vida / 0.7;
        ctx.fillStyle = x.color;
        ctx.strokeStyle = '#FFF8EE';
        ctx.lineWidth = 4;
        ctx.strokeText(x.t, x.x, x.y);
        ctx.fillText(x.t, x.x, x.y);
      }
      ctx.restore();
    }

    return {
      texto: (t, extra = {}) => C.rellenar(String(t)
        .replace(/\{OBJETIVO\}/g, OBJETIVO).replace(/\{SEGUNDOS\}/g, SEGUNDOS)
        .replace(/\{PUNTOS\}/g, extra.puntos ?? 0).replace(/\{FALTAN\}/g, extra.faltan ?? OBJETIVO)),
      preparar() { ajustar(); ctx.clearRect(0, 0, W, H); },
      empezar() {
        ajustar();
        cosas = []; chispas = []; textos = [];
        puntos = 0; transcurrido = 0; proxima = 0.3; temblor = 0; proximaChispa = 0;
        elPuntos.textContent = '0';
        elTiempo.textContent = SEGUNDOS;
        jugando = true;
        ultimo = performance.now();
        requestAnimationFrame(paso);
      },
      parar() { jugando = false; },
      // Para pruebas automáticas
      _estado: () => ({ cosas: cosas.map(c => ({ x: c.x, y: c.y, malo: c.tipo === 'bicho' })), puntos })
    };
  }

  const juego = J.tipo === 'memory' ? juegoMemory() : J.tipo === 'corta' ? juegoCorta()
    : J.tipo === 'rescata' ? juegoRescata() : juegoAtrapa();
  if (C.PRUEBA) window.CAQUI.juego = juego;

  // Botón «Jugar otra vez» en la tarjeta de espera (todo el día del juego)
  jugarOtra.hidden = false;
  jugarOtra.addEventListener('click', () => { abrir(); intro(); });

  abrir();
  intro();
})();
