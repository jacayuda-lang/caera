/* Selectividad: web estática. Datos en data/todo.js (window.SELECTIVIDAD), generado por build.py. */
(function () {
  "use strict";

  const DATOS = window.SELECTIVIDAD || {};
  const $main = document.getElementById("principal");

  const ASIG = window.TAXONOMIA || {};
  // Comunidades: [slug, nombre, nombre local de la prueba]. Solo Murcia tiene exámenes por ahora.
  const COMUNIDADES = [["andalucia", "Andalucía", "PEvAU"], ["aragon", "Aragón", "PAU"], ["asturias", "Asturias", "PAU"], ["baleares", "Illes Balears", "PAU"], ["canarias", "Canarias", "PAU"], ["cantabria", "Cantabria", "PAU"], ["castilla-la-mancha", "Castilla-La Mancha", "PAU"], ["castilla-y-leon", "Castilla y León", "PAU"], ["cataluna", "Cataluña", "PAU"], ["valencia", "Comunitat Valenciana", "PAU"], ["extremadura", "Extremadura", "PAU"], ["galicia", "Galicia", "PAU (antes ABAU)"], ["la-rioja", "La Rioja", "PAU"], ["madrid", "Madrid", "PAU (antes EvAU)"], ["murcia", "Región de Murcia", "PAU (antes EBAU)"], ["navarra", "Navarra", "PAU"], ["pais-vasco", "País Vasco", "PAU"]];
  const COM = "murcia";
  const B = "#/" + COM;
  const MARCA = "Caerá";
  const CONV = { junio: "Junio", julio: "Julio", septiembre: "Septiembre" };
  const ANIOS = []; for (let a = 2026; a >= 2013; a--) ANIOS.push(a);

  /* ---------- utilidades ---------- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const examenes = (a) => DATOS[a] || [];
  const nombreTema = (a, t) => { for (const [, [, ts]] of Object.entries(ASIG[a].bloques)) if (ts[t]) return ts[t]; return t; };
  const nombreBloque = (a, b) => (ASIG[a].bloques[b] || [b])[0];
  // Un «tema» de la ruta puede ser también un bloque entero (#/murcia/<asig>/tema/<bloque>/<año>)
  const esBloque = (a, t) => !!ASIG[a].bloques[t];
  const enTema = (a, ej, t) => esBloque(a, t) ? (ej.bloque === t || (ej.temas || []).some((x) => ASIG[a].bloques[t][1][x])) : (ej.temas || []).includes(t);
  const nombreTemaOBloque = (a, t) => esBloque(a, t) ? nombreBloque(a, t) : nombreTema(a, t);
  const idCorto = (ex) => `${ex.anio}-${ex.convocatoria}`;
  const tituloEx = (ex) => `${CONV[ex.convocatoria] || ex.convocatoria} ${ex.anio}`;

  function todosEjercicios(a) {
    const out = [];
    for (const ex of examenes(a)) ex.ejercicios.forEach((ej, i) => out.push({ ex, ej, clave: `${ex.id}#${i}` }));
    return out;
  }

  // Progreso guardado en este navegador
  const PROG_KEY = "selectividad-progreso";
  let progreso = {};
  try { progreso = JSON.parse(localStorage.getItem(PROG_KEY) || "{}"); } catch (e) { progreso = {}; }
  const guardar = () => { try { localStorage.setItem(PROG_KEY, JSON.stringify(progreso)); } catch (e) {} };

  /* ---------- Markdown mínimo + KaTeX ---------- */
  function tex(t, display) {
    try { return katex.renderToString(t, { displayMode: display, throwOnError: false, strict: "ignore" }); }
    catch (e) { return `<code>${esc(t)}</code>`; }
  }
  function md(src) {
    const mates = [];
    let s = String(src || "").replace(/\\\$/g, "\u0001"); // \$ = signo de dólar literal
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => { mates.push(tex(t, true)); return `\u0000${mates.length - 1}\u0000`; });
    s = s.replace(/\$([^\$\n]+?)\$/g, (_, t) => { mates.push(tex(t, false)); return `\u0000${mates.length - 1}\u0000`; });
    s = esc(s);
    const enLinea = (x) => x
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    const bloques = s.split(/\n\s*\n/);
    const html = bloques.map((b) => {
      const lineas = b.split("\n").filter((l) => l.trim() !== "");
      if (!lineas.length) return "";
      if (lineas.every((l) => l.trim().startsWith("|"))) {
        const filas = lineas.filter((l) => !/^[\s|:-]+$/.test(l));
        return "<table>" + filas.map((l, i) => {
          const celdas = l.trim().replace(/^\||\|$/g, "").split("|");
          const tag = i === 0 ? "th" : "td";
          return "<tr>" + celdas.map((c) => `<${tag}>${enLinea(c.trim())}</${tag}>`).join("") + "</tr>";
        }).join("") + "</table>";
      }
      if (lineas.every((l) => /^\s*[-*]\s+/.test(l))) {
        return "<ul>" + lineas.map((l) => `<li>${enLinea(l.replace(/^\s*[-*]\s+/, ""))}</li>`).join("") + "</ul>";
      }
      return "<p>" + lineas.map(enLinea).join("<br>") + "</p>";
    }).join("");
    return html.replace(/\u0000(\d+)\u0000/g, (_, i) => mates[+i]).replace(/\u0001/g, "$");
  }

  // Enunciado con aspecto de hoja de examen: la puntuación «(0,75 puntos)» en negrita, como en el papel
  const enun = (t) => md(String(t || "").replace(/\*\(([^()*]*?puntos?[^()*]*?)\)\*/g, "**($1)**"));

  /* ---------- piezas ---------- */
  function bloqueTexto(ej) {
    if (ej.texto) {
      return `<details class="texto-base" open><summary>Texto del examen</summary><div class="texto-cuerpo">${md(ej.texto)}${ej.texto_ref ? `<details class="fuente"><summary>Ver la fuente (autor y obra)</summary><p>${esc(ej.texto_ref)}</p></details>` : ""}</div></details>`;
    }
    if (ej.texto_ref) {
      return `<div class="texto-ref">Este ejercicio parte de un texto que tienes que leer en el PDF oficial (aquí no se copia porque tiene derechos de autor).<details class="fuente"><summary>Ver la referencia del texto</summary><p>${esc(ej.texto_ref)}</p></details></div>`;
    }
    return "";
  }
  const pts = (x) => String(x).replace(".", ",");
  function tarjetaEjercicio(a, { ex, ej, clave }, conExamen, abierto) {
    const estado = progreso[clave] || "";
    const etiquetas = (ej.temas || []).map((t) => `<a class="etiqueta" href="${B}/${a}/tema/${t}">${esc(nombreTema(a, t))}</a>`).join("");
    const origen = conExamen ? `<a class="ej-origen" href="${B}/${a}/${idCorto(ex)}" title="Ver el examen completo">${icono("examen")}${esc(tituloEx(ex))}</a>` : "";
    return `<details class="ej ${estado}" id="ej-${esc(ej.n)}" data-clave="${esc(clave)}" data-asig="${esc(a)}" data-ex="${esc(ex.id)}" data-n="${esc(ej.n)}"${abierto ? " open" : ""}>
      <summary class="ej-cab">
        <span class="chev" aria-hidden="true">${icono("sig")}</span>
        <span class="ej-num" title="Ejercicio ${esc(ej.n)}">${esc(ej.n)}</span>
        ${ej.puntos ? `<span class="ej-pts">${pts(ej.puntos)} p</span>` : ""}
        ${origen}
        ${ej.obligatorio ? `<span class="obligatorio" title="Pregunta obligatoria">${icono("estrella")}Obligatoria</span>` : ""}
        ${ej.sol ? `<span class="resuelto" title="Tiene solución paso a paso">${icono("sol")}</span>` : ""}
        <div class="etiquetas">${etiquetas}</div>
        <span class="ej-resumen">${resumenEnunciado(ej)}</span>
      </summary>
      <div class="ej-cuerpo">
      ${bloqueTexto(ej)}
      <div class="enunciado">${enun(ej.enunciado)}${ej.imagenes ? ej.imagenes.map((im) => `<figure class="img-examen"><img src="${esc(im.src)}" alt="${esc(im.pie || "Dibujo del examen")}" loading="lazy">${im.pie ? `<figcaption>${icono("examen")}${md(im.pie).replace(/^<p>|<\/p>$/g, "")}</figcaption>` : ""}${im.nota ? `<p class="img-nota">${icono("info")}<span>${md(im.nota).replace(/^<p>|<\/p>$/g, "")}</span></p>` : ""}</figure>`).join("") : ej.figura ? `<p class="figura">${icono("info")}Este ejercicio tiene un dibujo o una tabla: míralo en el PDF oficial.</p>` : ""}</div>
      ${ej.sol ? '<div class="sol" hidden></div>' : ""}
      <div class="ej-pie">
        ${ej.sol ? `<button type="button" class="b-sol" aria-expanded="false">${icono("sol")}<span>Solución paso a paso</span></button>` : `<span class="sin-sol">${icono("reloj")}Solución en preparación</span>`}
        <a class="b-icono" href="${esc(ex.pdf)}" target="_blank" rel="noopener" title="PDF oficial de la UMU${ex.pdf_tiene_soluciones ? " (con criterios de corrección)" : ""}">${icono("pdf")}<span>PDF</span></a>
        <div class="marcas" role="group" aria-label="Marcar este ejercicio">
          <button type="button" class="b-hecho" aria-pressed="${estado === "hecho"}" data-marca="hecho" title="Lo sé hacer">${icono("hecho")}<span>Lo sé</span></button>
          <button type="button" class="b-repasar" aria-pressed="${estado === "repasar"}" data-marca="repasar" title="Repasar">${icono("repasar")}<span>Repasar</span></button>
        </div>
      </div>
      </div>
    </details>`;
  }
  // Primera frase del enunciado (sin cortar una fórmula por la mitad) para la vista plegada
  function resumenEnunciado(ej) {
    let t = String(ej.enunciado || "").split(/\n\s*\n/)[0].replace(/\$\$[\s\S]*?\$\$/g, " … ").replace(/\*\(([^()]*?puntos?[^()]*?)\)\*/g, "").replace(/\s+/g, " ").trim();
    if (t.length > 170) {
      let corte = 170, dolares = 0;
      for (let i = 0; i < corte; i++) if (t[i] === "$") dolares++;
      while (dolares % 2 && corte < t.length) { if (t[corte] === "$") dolares++; corte++; }
      t = t.slice(0, corte).replace(/\s+\S*$/, "") + " …";
    }
    return md(t).replace(/^<p>|<\/p>$/g, "");
  }

  /* ---------- iconos (SVG en línea, ligeros) ---------- */
  const ICONOS = {
    sol: '<path d="M4 12.5l5 5L20 6.5"/>',
    teoria: '<path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5C4.7 20 4 19.3 4 18.5zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z"/>',
    idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    dibujo: '<path d="M3 20h18M5 20V9l7-5 7 5v11"/><circle cx="12" cy="12" r="2.5"/>',
    sig: '<path d="M9 5l7 7-7 7"/>',
    ant: '<path d="M15 5l-7 7 7 7"/>',
    todo: '<path d="M5 8l7 7 7-7"/>',
    pdf: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>',
    mapa: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    analisis: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    azar: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.2"/><circle cx="16" cy="16" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="16" cy="8" r="1.2"/><circle cx="8" cy="16" r="1.2"/>',
    examen: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    hecho: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',
    repasar: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    estrella: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    tendencia: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    enlace: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    diana: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    casa: '<path d="M3 11l9-7 9 7M5 10v10h14V10"/>',
    // asignaturas
    "matematicas-ii": '<path d="M17 4H7l6 8-6 8h10"/>',
    quimica: '<path d="M9 3h6M10 3v6L4.5 19A1.4 1.4 0 0 0 5.7 21h12.6a1.4 1.4 0 0 0 1.2-2L14 9V3"/><path d="M7 15h10"/>',
    "historia-filosofia": '<path d="M4 21h16M5 18h14M6 18V8M10 18V8M14 18V8M18 18V8M3 8l9-5 9 5z"/>',
    "historia-espana": '<path d="M4 21V9l3-2 3 2V5l2-2 2 2v4l3-2 3 2v12z"/><path d="M10 21v-4h4v4"/>',
    lengua: '<path d="M20 4L9 15l-2 5 5-2L23 7z" transform="translate(-2 0)"/><path d="M3 21h8"/>',
    ingles: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/>',
    biologia: '<path d="M7 3c0 4 10 5 10 9s-10 5-10 9M17 3c0 4-10 5-10 9s10 5 10 9M8 6h8M8 18h8M9.5 12h5"/>',
  };
  const icono = (n, cls) => `<svg class="ico${cls ? " " + cls : ""}" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n] || ""}</svg>`;

  /* ---------- soluciones paso a paso (se cargan solo al abrirlas) ---------- */
  const cargadas = {};
  function cargarSoluciones(a, exid) {
    if (window.SOLUCIONES && window.SOLUCIONES[exid]) return Promise.resolve(window.SOLUCIONES[exid]);
    if (!cargadas[exid]) cargadas[exid] = new Promise((ok, mal) => {
      const s = document.createElement("script");
      s.src = `data/sol/${a}/${exid}.js?v=${window.VERSION_DATOS || 1}`;
      s.onload = () => ok((window.SOLUCIONES || {})[exid] || {});
      s.onerror = () => { delete cargadas[exid]; mal(new Error("no se pudo cargar")); };
      document.head.appendChild(s);
    });
    return cargadas[exid];
  }
  function htmlSolucion(s) {
    const sinP = (h) => h.replace(/^<p>|<\/p>$/g, "");
    const pts = (x) => String(+x.toFixed(2)).replace(".", ",");
    const formulas = (f) => (Array.isArray(f) ? f : [f]).map((x) => `<div class="teo-f">${tex(x, true)}</div>`).join("");
    const teoria = (s.teoria || []).map((t) => `<details class="teo"><summary><b>${esc(t.titulo)}</b></summary>${t.md ? `<p>${sinP(md(t.md))}</p>` : ""}${t.f ? formulas(t.f) : ""}</details>`).join("");
    const fig = s.figura && s.figura.codigo ? `<figure class="sol-fig">${s.figura.codigo}${s.figura.pie ? `<figcaption>${sinP(md(s.figura.pie))}</figcaption>` : ""}</figure>` : "";
    const aps = (s.apartados || []).map((ap) => {
      const total = (ap.criterio || []).reduce((x, [, p]) => x + p, 0);
      const varios = ap.pasos.length > 1;
      return `
      <details class="sol-ap" data-visibles="1"${(s.apartados || []).length === 1 ? " open" : ""}>
        <summary class="ap-cab"><span class="chev" aria-hidden="true">${icono("sig")}</span><span class="letra">${esc(ap.letra)})</span><span class="ap-tit">${sinP(md(ap.titulo || ""))}</span><span class="ap-npasos">${ap.pasos.length} ${ap.pasos.length === 1 ? "paso" : "pasos"}</span>${total ? `<span class="ap-pts">${pts(total)} p</span>` : ""}</summary>
        <div class="ap-cuerpo">
          <div class="ap-pasos">
            <ol class="pasos">${ap.pasos.map((p, i) => `<li${i ? " hidden" : ""}>${p.t ? `<div class="paso-t">${md(p.t)}</div>` : ""}${p.m ? `<div class="paso-m">${tex(p.m, true)}</div>` : ""}</li>`).join("")}</ol>
            ${varios ? `<div class="sol-botones"><button type="button" class="b-sig">${icono("sig")}Siguiente paso <small>1 de ${ap.pasos.length}</small></button><button type="button" class="b-todo">${icono("todo")}Ver todo</button></div>` : ""}
          </div>
          <aside class="ap-lado">
            ${ap.criterio ? `<div class="criterio"><span class="res-et">Lo que puntúa la UMU</span><ul>${ap.criterio.map(([q, p]) => `<li><span>${sinP(md(q))}</span><b>${pts(p)} p</b></li>`).join("")}</ul></div>` : ""}
            <div class="sol-fin"${varios ? " hidden" : ""}>
              ${ap.resultado ? `<div class="resultado"><span class="res-et">Resultado</span>${tex(ap.resultado, true)}</div>` : ""}
              ${ap.nota ? `<p class="sol-nota">${md(ap.nota).replace(/^<p>|<\/p>$/g, "")}</p>` : ""}
            </div>
            ${varios ? `<p class="lado-espera">${ap.respuesta ? "La respuesta modelo" : "El resultado"} aparece al terminar los pasos.</p>` : ""}
          </aside>
        </div>
        ${ap.respuesta ? `<div class="sol-fin respuesta-modelo"${varios ? " hidden" : ""}><span class="res-et">${icono("estrella")}Respuesta modelo</span>${md(ap.respuesta)}</div>` : ""}
      </details>`;
    }).join("");
    const izq = `${s.idea ? `<p class="sol-idea">${icono("idea")}<span>${sinP(md(s.idea))}</span></p>` : ""}
      ${teoria ? `<h4 class="sol-h">${icono("teoria")}Lo que vas a usar <small>pulsa cada ficha para verla</small></h4><div class="teoria">${teoria}</div>` : ""}`;
    return `<div class="sol-top${fig ? " con-fig" : ""}">
        <div class="sol-izq">${izq}</div>
        ${fig ? `<div class="sol-der"><h4 class="sol-h">${icono("dibujo")}Dibujo</h4>${fig}</div>` : ""}
      </div>
      ${extrasSolucion(s)}
      <div class="sol-aps"><div class="sol-aps-cab"><h4 class="sol-h">${icono("examen")}Apartados</h4><button type="button" class="b-mini b-abrir-aps">${icono("todo")}Abrir todos</button></div>${aps}</div>`;
  }
  function extrasSolucion(s) {
    const citas = (s.citas || []).length ? `<details class="extra extra-citas"><summary>${icono("idea")}Citas que pueden encajar <small>${s.citas.length} ideas para enriquecer la disertación</small></summary><ul>${s.citas.map((c) => `<li><q>${esc(c.cita)}</q> <span class="autor">— ${esc(c.autor)}</span>${c.encaje ? `<p>${md(c.encaje).replace(/^<p>|<\/p>$/g, "")}</p>` : ""}</li>`).join("")}</ul></details>` : "";
    const alt = (s.alternativas || []).length ? `<details class="extra extra-alt"><summary>${icono("enlace")}Otras posturas posibles <small>${s.alternativas.length} enfoques distintos para tu opinión</small></summary><ul>${s.alternativas.map((x) => `<li>${md(x).replace(/^<p>|<\/p>$/g, "")}</li>`).join("")}</ul></details>` : "";
    return citas + alt;
  }
  function activarPasos(caja) {
    caja.querySelectorAll(".sol-ap").forEach((ap) => {
      const lis = ap.querySelectorAll(".pasos li"); const fines = ap.querySelectorAll(".sol-fin"); const bt = ap.querySelector(".sol-botones");
      if (!bt) return;
      const mostrar = (n) => {
        lis.forEach((li, i) => { li.hidden = i >= n; });
        ap.dataset.visibles = n;
        const acabado = n >= lis.length;
        fines.forEach((f) => { f.hidden = !acabado; }); bt.hidden = acabado; const es = ap.querySelector('.lado-espera'); if (es) es.hidden = acabado;
        bt.querySelector("small").textContent = `${n} de ${lis.length}`;
      };
      bt.querySelector(".b-sig").addEventListener("click", () => { mostrar(+ap.dataset.visibles + 1); const li = lis[+ap.dataset.visibles - 1]; if (li) li.classList.add("nuevo"); });
      bt.querySelector(".b-todo").addEventListener("click", () => mostrar(lis.length));
    });
  }
  function activarSoluciones(raiz) {
    raiz.querySelectorAll(".b-sol").forEach((b) => b.addEventListener("click", async () => {
      const art = b.closest(".ej"); const caja = art.querySelector(".sol"); const a = art.dataset.asig;
      if (!caja.hidden) { caja.hidden = true; b.setAttribute("aria-expanded", "false"); return; }
      b.setAttribute("aria-expanded", "true"); caja.hidden = false;
      if (!caja.dataset.hecho) {
        caja.innerHTML = '<p class="nota">Cargando la solución…</p>';
        try {
          const sols = await cargarSoluciones(a, art.dataset.ex);
          const s = sols[art.dataset.n];
          caja.innerHTML = s ? htmlSolucion(s) : '<p class="nota">Este ejercicio todavía no tiene solución.</p>';
          caja.dataset.hecho = "1"; activarPasos(caja);
          const ba = caja.querySelector(".b-abrir-aps");
          if (ba) ba.addEventListener("click", () => { const aps = caja.querySelectorAll(".sol-ap"); const abrir = [...aps].some((d) => !d.open); aps.forEach((d) => (d.open = abrir)); ba.lastChild.textContent = abrir ? "Plegar todos" : "Abrir todos"; });
        } catch (e) { caja.innerHTML = '<p class="nota">No se ha podido cargar la solución. Recarga la página.</p>'; }
      }
    }));
  }

  function activarMarcas(raiz) {
    activarSoluciones(raiz);
    raiz.querySelectorAll(".marcas button").forEach((b) => b.addEventListener("click", () => {
      const art = b.closest(".ej"); const clave = art.dataset.clave; const m = b.dataset.marca;
      progreso[clave] = progreso[clave] === m ? "" : m;
      if (!progreso[clave]) delete progreso[clave];
      guardar();
      art.classList.remove("hecho", "repasar"); if (progreso[clave]) art.classList.add(progreso[clave]);
      art.querySelectorAll(".marcas button").forEach((x) => x.setAttribute("aria-pressed", String(progreso[clave] === x.dataset.marca)));
      const chip = document.querySelector(`.indice a[data-clave="${CSS.escape(clave)}"]`);
      if (chip) { chip.classList.remove("hecho", "repasar"); if (progreso[clave]) chip.classList.add(progreso[clave]); }
      pintarRail();
    }));
  }

  function stats(a) {
    const ex = examenes(a);
    const anios = new Set(ex.map((e) => e.anio));
    let ejercicios = 0, resueltos = 0, hechos = 0, repasar = 0;
    for (const e of ex) e.ejercicios.forEach((ej, i) => { ejercicios++; if (ej.sol) resueltos++; const p = progreso[`${e.id}#${i}`]; if (p === "hecho") hechos++; if (p === "repasar") repasar++; });
    return { examenes: ex.length, ejercicios, resueltos, hechos, repasar, anios: anios.size ? `${Math.min(...anios)}–${Math.max(...anios)}` : "—" };
  }

  // Tema que más años ha caído en una asignatura
  function masRepetido(a) {
    const anios = {};
    for (const { ex, ej } of todosEjercicios(a)) for (const t of ej.temas || []) (anios[t] = anios[t] || new Set()).add(ex.anio);
    let mejor = null;
    for (const [t, s] of Object.entries(anios)) if (!mejor || s.size > mejor[1]) mejor = [t, s.size];
    return mejor;
  }
  const aniosConExamen = (a) => new Set(examenes(a).map((e) => e.anio)).size;

  /* ---------- vistas ---------- */
  function vistaInicio() {
    const totalEj = Object.keys(ASIG).reduce((n, a) => n + stats(a).ejercicios, 0);
    $main.innerHTML = `
      <section class="inicio">
        <h1 class="lema">Qué cae en la PAU,<br>tema a tema.</h1>
        <p class="entradilla">Los exámenes oficiales de selectividad separados por ejercicios y ordenados por temas, para ver qué se repite cada año y practicar justo eso.</p>
      </section>
      <section class="seccion">
        <h2>¿Dónde te examinas?</h2>
        <ul class="comunidades">
          ${COMUNIDADES.slice().sort((x, y) => (y[0] === COM) - (x[0] === COM)).map(([s, n, p]) => s === COM
            ? `<li class="activa"><a href="#/${s}"><b>${esc(n)}</b><span>${esc(p)}</span><em>${totalEj.toLocaleString("es-ES")} ejercicios, 2013–2026</em></a></li>`
            : `<li><b>${esc(n)}</b><span>${esc(p)}</span><em>Próximamente</em></li>`).join("")}
        </ul>
      </section>`;
  }

  function vistaPortada() {
    const todos = Object.keys(ASIG).flatMap((a) => todosEjercicios(a).map((x) => [a, x]))
      .filter(([, x]) => !x.ej.figura && !x.ej.texto_ref && x.ej.enunciado && x.ej.enunciado.length < 600);
    const muestra = () => todos.length ? todos[Math.floor(Math.random() * todos.length)] : null;
    let m = muestra();
    const hoja = (m) => m ? `
      <div class="hoja-cab"><span>${icono(m[0])}${esc(ASIG[m[0]].nombre)} · ${esc(tituloEx(m[1].ex))} · ej. ${esc(m[1].ej.n)}</span></div>
      <div class="enunciado">${enun(m[1].ej.enunciado)}</div>
      <div class="hoja-pie"><a class="b-icono" href="${B}/${m[0]}/${idCorto(m[1].ex)}">${icono("examen")}<span>Examen entero</span></a><button type="button" class="b-icono" id="otro">${icono("azar")}<span>Otro ejercicio</span></button></div>`
      : `<p class="nota">Todavía no hay ejercicios cargados.</p>`;
    const tot = Object.keys(ASIG).map(stats).reduce((x, y) => ({ ej: x.ej + y.ejercicios, res: x.res + y.resueltos, ex: x.ex + y.examenes }), { ej: 0, res: 0, ex: 0 });
    $main.innerHTML = `
      <section class="portada">
        <div class="portada-txt">
          <p class="miga"><a href="#/">${icono("casa")}Todas las comunidades</a></p>
          <h1>PAU Región de Murcia</h1>
          <p class="entradilla">Antes EBAU. Exámenes oficiales de la Universidad de Murcia, 2013–2026, separados por temas.</p>
          <div class="pildoras"><span><b>${tot.ex}</b> exámenes</span><span><b>${tot.ej.toLocaleString("es-ES")}</b> ejercicios</span><span><b>${tot.res}</b> resueltos paso a paso</span></div>
        </div>
        <div class="hoja entra" id="hoja">${hoja(m)}</div>
      </section>
      <div class="atajos-pau"><a class="atajo" href="${B}/pau">${icono("info")}<span><b>Cómo es la PAU</b><small>Fases, exámenes, fórmula de la nota y fechas de 2027</small></span></a><a class="atajo" href="${B}/calculadora">${icono("analisis")}<span><b>Calculadora de notas</b><small>Tu nota de acceso y de admisión en cada carrera de la UM</small></span></a></div>
      <div class="asignaturas">
        ${Object.entries(ASIG).map(([a, d]) => { const s = stats(a); const top = masRepetido(a); return `
          <a class="asig" href="${B}/${a}">
            <span class="asig-ico">${icono(a)}</span>
            <span class="asig-txt"><b>${d.nombre}</b><small>${s.examenes} exámenes · ${s.ejercicios} ejercicios</small></span>
            ${top ? `<span class="asig-top" title="El tema que más años ha caído">${icono("diana")}${esc(nombreTema(a, top[0]))} <em>${top[1]}/${aniosConExamen(a)} años</em></span>` : ""}
            <span class="asig-barras">
              <span class="barrita" title="Resueltos paso a paso: ${s.resueltos} de ${s.ejercicios}"><i style="width:${(100 * s.resueltos / Math.max(1, s.ejercicios)).toFixed(1)}%"></i></span>
              <small>${s.resueltos ? `${icono("sol")}${s.resueltos === s.ejercicios ? "Todo resuelto" : `${s.resueltos} resueltos`}` : `${icono("reloj")}Soluciones en preparación`}${s.hechos ? ` · ${s.hechos} dominados` : ""}</small>
            </span>
          </a>`; }).join("")}
      </div>`;
    const enlazarOtro = () => { const b = document.getElementById("otro"); if (b) b.addEventListener("click", () => { m = muestra(); document.getElementById("hoja").innerHTML = hoja(m); enlazarOtro(); }); };
    enlazarOtro();
  }

  function mapaApariciones(a) {
    const cuenta = {}; // tema -> año -> n
    for (const { ex, ej } of todosEjercicios(a)) for (const t of ej.temas || []) {
      cuenta[t] = cuenta[t] || {}; cuenta[t][ex.anio] = (cuenta[t][ex.anio] || 0) + 1;
    }
    const anios = ANIOS.slice().reverse();
    const ultimoAnio = Math.max(...examenes(a).map((e) => e.anio), 2026);
    const totalAnios = aniosConExamen(a);
    // Resumen por bloque: ejercicios del bloque cada año (la fila plegada es la vista desde arriba)
    const porBloque = {};
    for (const { ex, ej } of todosEjercicios(a)) for (const b of Object.keys(ASIG[a].bloques)) if (enTema(a, ej, b)) { porBloque[b] = porBloque[b] || {}; porBloque[b][ex.anio] = (porBloque[b][ex.anio] || 0) + 1; }
    let filas = "";
    for (const [b, [nb, temas]] of Object.entries(ASIG[a].bloques)) {
      const cb = porBloque[b] || {}; const vb = Object.keys(cb).map(Number); const ub = vb.length ? Math.max(...vb) : null;
      filas += `<tbody class="grupo-bloque plegado" data-b="${b}"><tr class="fila-bloque">
        <th scope="row" class="tema"><button type="button" class="b-bloque" aria-expanded="false">${icono("sig", "chev")}${esc(nb)} <small>${Object.keys(temas).length} temas</small></button><a class="mini solo-ico" href="${B}/${a}/practicar/${b}" title="Practicar 5 ejercicios de ${esc(nb)}" aria-label="Practicar ${esc(nb)}">${icono("azar")}</a></th>` +
        anios.map((y) => { const n = cb[y] || 0; const cls = n === 0 ? "" : n === 1 ? "n1" : n <= 3 ? "n2" : "n3";
          const et = `${nb}, ${y}: ${n} ${n === 1 ? "ejercicio" : "ejercicios"}`;
          return `<td class="celda">${n ? `<a class="cuadro bloque ${cls}" href="${B}/${a}/tema/${b}/${y}" title="${esc(et)}. Pulsa para verlos" aria-label="${esc(et)}">${n}</a>` : `<span class="cuadro bloque" title="${esc(nb)}, ${y}: no cayó"></span>`}</td>`; }).join("") +
        `<td class="veces">${vb.length} de ${totalAnios}</td><td class="ultima">${ub ? (ub === ultimoAnio ? `${ub}` : `${ub} (hace ${ultimoAnio - ub})`) : "—"}</td></tr>`;
      for (const [t, nt] of Object.entries(temas)) {
        const c = cuenta[t] || {};
        const vistos = Object.keys(c).map(Number);
        const ultima = vistos.length ? Math.max(...vistos) : null;
        const hace = ultima == null ? null : ultimoAnio - ultima;
        const txt = ultima == null ? "no ha salido" : hace === 0 ? `${ultima}` : `${ultima} (hace ${hace} ${hace === 1 ? "año" : "años"})`;
        filas += `<tr class="fila-tema"><th scope="row" class="tema"><a href="${B}/${a}/tema/${t}">${esc(nt)}</a></th>` +
          anios.map((y) => { const n = c[y] || 0; const cls = n === 0 ? "" : n === 1 ? "n1" : n === 2 ? "n2" : "n3";
            const et = `${nt}, ${y}: ${n} ${n === 1 ? "ejercicio" : "ejercicios"}`;
            return `<td class="celda">${n ? `<a class="cuadro ${cls}" href="${B}/${a}/tema/${t}/${y}" title="${esc(et)}. Pulsa para verlo" aria-label="${esc(et)}"></a>` : `<span class="cuadro" title="${esc(nt)}, ${y}: no cayó"></span>`}</td>`; }).join("") +
          `<td class="veces">${vistos.length ? `${vistos.length} de ${totalAnios}` : "—"}</td>` +
          `<td class="ultima ${hace != null && hace >= 3 ? "lejos" : ""}">${txt}</td></tr>`;
      }
      filas += "</tbody>";
    }
    return `<div class="mapa-acciones"><button type="button" class="b-icono b-bloques">${icono("todo")}<span>Desplegar todos los temas</span></button><span class="nota">Cada fila es un bloque: el número es cuántos ejercicios suyos cayeron ese año. Púlsala para ver sus temas.</span></div>
      <div class="mapa-envoltura"><table class="mapa">
      <thead><tr><th class="col-tema" scope="col">Tema</th>${anios.map((y) => `<th scope="col">${y}</th>`).join("")}<th class="col-ultima" scope="col">Cayó en</th><th class="col-ultima" scope="col">Última vez</th></tr></thead>
      ${filas}</table></div>
      <div class="leyenda"><span><i class="l0"></i>no cayó</span><span><i class="l1"></i>1 ejercicio</span><span><i class="l2"></i>2 (bloques: 2–3)</span><span><i class="l3"></i>3 o más (bloques: 4 o más)</span><span class="l-lejos">3 años o más sin salir</span><span>${icono("enlace")}cada cuadradito abre sus ejercicios</span></div>`;
  }

  function cabAsig(a, actual) {
    const s = stats(a);
    const tab = (k, href, ico, et) => `<a class="tab${actual === k ? " activa" : ""}" href="${href}"${actual === k ? ' aria-current="page"' : ""}>${icono(ico)}<span>${et}</span></a>`;
    return `<div class="cab-asig">
        <span class="cab-ico">${icono(a)}</span>
        <div class="cab-tit"><p class="region">PAU Región de Murcia</p><h1>${ASIG[a].nombre}</h1></div>
        <div class="pildoras"><span><b>${s.examenes}</b> exámenes</span><span><b>${s.ejercicios}</b> ejercicios</span><span title="Con solución paso a paso"><b>${s.resueltos}</b> resueltos</span>${s.hechos ? `<span class="p-hecho"><b>${s.hechos}</b> dominados</span>` : ""}${s.repasar ? `<span class="p-repasar"><b>${s.repasar}</b> a repasar</span>` : ""}</div>
      </div>
      <nav class="tabs" aria-label="Secciones de ${esc(ASIG[a].nombre)}">
        ${tab("mapa", `${B}/${a}`, "mapa", "Mapa y exámenes")}${tab("analisis", `${B}/${a}/analisis`, "analisis", "Qué cae")}${tab("practicar", `${B}/${a}/practicar/todo`, "azar", "Practicar")}${ASIG[a].imprescindibles ? tab("imprescindibles", `${B}/${a}/imprescindibles`, "estrella", esc(ASIG[a].imprescindibles)) : ""}
      </nav>`;
  }

  function activarMapa() {
    const grupos = $main.querySelectorAll(".grupo-bloque");
    const poner = (g, abrir) => { g.classList.toggle("plegado", !abrir); g.querySelector(".b-bloque").setAttribute("aria-expanded", String(abrir)); };
    grupos.forEach((g) => g.querySelector(".b-bloque").addEventListener("click", () => poner(g, g.classList.contains("plegado"))));
    const bt = $main.querySelector(".b-bloques");
    if (bt) bt.addEventListener("click", () => { const abrir = [...grupos].some((g) => g.classList.contains("plegado")); grupos.forEach((g) => poner(g, abrir)); bt.querySelector("span").textContent = abrir ? "Plegar los temas" : "Desplegar todos los temas"; });
  }

  function vistaAsignatura(a) {
    const ex = examenes(a);
    const porAnio = {}; ex.forEach((e) => { (porAnio[e.anio] = porAnio[e.anio] || {})[e.tipo || (e.convocatoria === "junio" ? "ordinaria" : "extraordinaria")] = e; });
    const chip = (e) => {
      if (!e) return `<span class="chip-ex vacio">—</span>`;
      const n = e.ejercicios.length, h = e.ejercicios.filter((_, i) => progreso[`${e.id}#${i}`] === "hecho").length;
      return `<a class="chip-ex${h === n ? " completo" : ""}" href="${B}/${a}/${idCorto(e)}" title="${esc(tituloEx(e))}: ${n} ejercicios${h ? `, ${h} dominados` : ""}">${CONV[e.convocatoria].slice(0, 3)}${h ? `<i style="--p:${(100 * h / n).toFixed(0)}%"></i>` : ""}</a>`;
    };
    $main.innerHTML = `
      ${cabAsig(a, "mapa")}
      <div class="asig-grid">
        <section class="panel panel-mapa">
          <h2 class="panel-h">${icono("mapa")}Qué ha caído cada año <small>cada fila es un tema; cada columna, un año (junio + julio/septiembre)</small></h2>
          ${ex.length ? mapaApariciones(a) : '<p class="vacio-msg">Todavía no hay exámenes cargados de esta asignatura.</p>'}
        </section>
        <aside class="lado">
          <section class="panel">
            <h2 class="panel-h">${icono("examen")}Exámenes</h2>
            <div class="anios">${ANIOS.map((y) => `<div class="fila-anio"><b>${y}</b>${chip((porAnio[y] || {}).ordinaria)}${chip((porAnio[y] || {}).extraordinaria)}</div>`).join("")}</div>
            <p class="mini-nota">${icono("info")}En 2020 la ordinaria fue en julio y la extraordinaria en septiembre.</p>
          </section>
          <section class="panel">
            <h2 class="panel-h">${icono("azar")}Practicar</h2>
            <div class="practicar-bloques">
              <a class="b-icono lleno" href="${B}/${a}/practicar/todo">${icono("azar")}<span>5 al azar de todo</span></a>
              ${Object.entries(ASIG[a].bloques).map(([b, [nb]]) => `<a class="b-icono" href="${B}/${a}/practicar/${b}">${esc(nb)}</a>`).join("")}
            </div>
          </section>
        </aside>
      </div>`;
    activarMapa();
  }

  /* ---------- análisis estadístico ---------- */
  // Paleta categórica validada (skill dataviz: claridad, croma, daltonismo y separación); orden fijo por bloque
  const COLORES_BLOQUE = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948"];
  const pct = (x) => `${Math.round(x * 100)} %`;
  const TRAMOS = [["2013–2016", 2013, 2016], ["2017–2020", 2017, 2020], ["2021–2024", 2021, 2024], ["2025–2026", 2025, 2026]];

  /* ---------- estadística ---------- */
  const lfact = (() => { const f = [0]; for (let i = 1; i <= 400; i++) f[i] = f[i - 1] + Math.log(i); return f; })();
  const lcomb = (n, k) => lfact[n] - lfact[k] - lfact[n - k];
  // Prueba exacta de Fisher (bilateral) para la tabla [[a,b],[c,d]]
  function fisher(a, b, c, d) {
    const n1 = a + b, n2 = c + d, k = a + c, N = n1 + n2;
    const p = (x) => Math.exp(lcomb(n1, x) + lcomb(n2, k - x) - lcomb(N, k));
    const p0 = p(a); let s = 0;
    for (let x = Math.max(0, k - n2); x <= Math.min(k, n1); x++) { const px = p(x); if (px <= p0 * (1 + 1e-9)) s += px; }
    return Math.min(1, s);
  }
  // Intervalo de confianza del 95 % de Wilson para x de n
  function wilson(x, n) {
    const z = 1.96, ph = x / n, d = 1 + z * z / n, c = (ph + z * z / (2 * n)) / d, m = z * Math.sqrt(ph * (1 - ph) / n + z * z / (4 * n * n)) / d;
    return [Math.max(0, c - m), Math.min(1, c + m)];
  }
  // Corrección de Benjamini-Hochberg (comparaciones múltiples)
  function bh(ps) {
    const m = ps.length, orden = ps.map((p, i) => [p, i]).sort((x, y) => x[0] - y[0]), q = new Array(m); let prev = 1;
    for (let r = m; r >= 1; r--) { const [p, i] = orden[r - 1]; prev = Math.min(prev, p * m / r); q[i] = prev; }
    return q;
  }

  /* Modelo de previsión (probado con los exámenes de 2021–2026, prediciendo cada uno solo con los anteriores):
     - frecuencia ponderada: cada examen pesa la mitad cada 1,5 años de antigüedad, y los del modelo nuevo (2025 en adelante) pesan el doble;
     - memoria: el 20 % de la nota es la probabilidad de la asignatura de repetir (si cayó en la última convocatoria) o de entrar (si no cayó). */
  const MODELO = { vidaMedia: 1.5, bonusNuevo: 2, memoria: 0.2, alta: 0.75, media: 0.45 };
  const posicion = (e) => e.anio + (e.tipo === "ordinaria" ? 0 : 0.5);
  /* Corrección por estructura (probada a ciegas en Matemáticas II, 2020–2026): el examen trae tantas preguntas
     de cada bloque como la convocatoria anterior; qué tema lleva cada pregunta se estima con las preguntas pasadas
     de ese bloque (vida media 1,5 años). Se mezcla con la fórmula general según pau2027.prevision.estructura. */
  function preverEstructura(exs, temaBloque, temas, k, objetivo) {
    const m = {}; for (const ej of exs[k - 1].ejercicios) m[ej.bloque] = (m[ej.bloque] || 0) + 1;
    const num = {}, den = {};
    for (let i = 0; i < k; i++) {
      const w = Math.pow(0.5, (objetivo - posicion(exs[i])) / 1.5);
      for (const ej of exs[i].ejercicios) { den[ej.bloque] = (den[ej.bloque] || 0) + w; for (const t of new Set(ej.temas || [])) num[t] = (num[t] || 0) + w; }
    }
    const out = {};
    for (const t of temas) { const b = temaBloque[t]; const q = den[b] ? Math.min(0.97, ((num[t] || 0) + 0.05) / (den[b] + 0.5)) : 0.05; out[t] = m[b] ? 1 - Math.pow(1 - q, m[b]) : 0.03; }
    return out;
  }
  function frecuenciaSimple(pres, temas, k) { const out = {}; for (const t of temas) { let s = 0; for (let i = 0; i < k; i++) if (pres[i].has(t)) s++; out[t] = (s + 0.5) / (k + 1); } return out; }

  function preverCon(exs, pres, temas, k, objetivo, est) {
    // usa las convocatorias 0..k-1; objetivo = posición temporal a predecir
    let W = 0; const w = [];
    for (let i = 0; i < k; i++) { let wi = Math.pow(0.5, (objetivo - posicion(exs[i])) / MODELO.vidaMedia); if (exs[i].anio >= 2025) wi *= MODELO.bonusNuevo; w.push(wi); W += wi; }
    let rep = 0, crep = 0, ent = 0, cent = 0;
    for (const t of temas) for (let i = 1; i < k; i++) { if (pres[i - 1].has(t)) { crep++; if (pres[i].has(t)) rep++; } else { cent++; if (pres[i].has(t)) ent++; } }
    const pRep = (rep + 1) / (crep + 2), pEnt = (ent + 1) / (cent + 2);
    const out = {};
    for (const t of temas) {
      let s = 0; for (let i = 0; i < k; i++) if (pres[i].has(t)) s += w[i];
      const f = (s + 0.5) / (W + 1);
      out[t] = (1 - MODELO.memoria) * f + MODELO.memoria * (pres[k - 1] && pres[k - 1].has(t) ? pRep : pEnt);
    }
    // Ajuste al tamaño del examen: la suma de probabilidades debe parecerse al número de temas
    // que trajeron las dos últimas convocatorias (en 2026, por ejemplo, Filosofía pasó de 10 autores a 3 o 4).
    const previos = [k - 1, k - 2].filter((i) => i >= 0);
    const esperado = previos.reduce((s, i) => s + temas.filter((t) => pres[i].has(t)).length, 0) / Math.max(1, previos.length);
    for (let r = 0; r < 20 && esperado > 0; r++) {
      const S = Object.values(out).reduce((x, y) => x + y, 0); const fct = esperado / S;
      for (const t of temas) out[t] = Math.min(0.97, out[t] * fct);
    }
    if (est && est.peso) { const e = preverEstructura(exs, est.temaBloque, temas, k, objetivo); for (const t of temas) out[t] = (1 - est.peso) * out[t] + est.peso * e[t]; }
    // Frecuencia de los últimos 6 años (solo en las asignaturas en las que la prueba a ciegas dice que ayuda)
    if (est && est.v6) { const idx = []; for (let i = 0; i < k; i++) if (posicion(exs[i]) >= objetivo - 6) idx.push(i);
      for (const t of temas) { let c = 0; for (const i of idx) if (pres[i].has(t)) c++; out[t] = (1 - est.v6) * out[t] + est.v6 * (c + 0.5) / (idx.length + 1); } }
    return out;
  }

  function calcularAnalisis(a) {
    const exs = examenes(a).slice().sort((x, y) => x.anio - y.anio || (x.tipo === "ordinaria" ? -1 : 1));
    const bloques = Object.keys(ASIG[a].bloques);
    const temas = []; for (const [b, [, ts]] of Object.entries(ASIG[a].bloques)) for (const t of Object.keys(ts)) temas.push([t, b]);
    // Peso de cada bloque por tramo (puntos ofrecidos)
    const peso = TRAMOS.map(([et, y0, y1]) => {
      const c = {}; let tot = 0;
      for (const e of exs) if (e.anio >= y0 && e.anio <= y1) for (const ej of e.ejercicios) { const p = +ej.puntos || 1; c[ej.bloque] = (c[ej.bloque] || 0) + p; tot += p; }
      return { et, partes: bloques.map((b) => [b, tot ? (c[b] || 0) / tot : 0]) };
    });
    // Reparto de puntos por bloque y tema (los puntos de un ejercicio se reparten entre sus temas)
    const temaBloque = Object.fromEntries(temas);
    const reparto = [...TRAMOS, ["Todos los años", 2013, 2026]].map(([et, y0, y1]) => {
      const pt = {}; let tot = 0;
      for (const e of exs) if (e.anio >= y0 && e.anio <= y1) for (const ej of e.ejercicios) {
        const p = +ej.puntos || 1; tot += p;
        const ts = (ej.temas || []).filter((t) => temaBloque[t]);
        if (!ts.length) { const k = "__" + ej.bloque; pt[k] = (pt[k] || 0) + p; continue; }
        for (const t of ts) pt[t] = (pt[t] || 0) + p / ts.length;
      }
      const bl = bloques.map((b) => {
        const hijos = temas.filter(([, bb]) => bb === b).map(([t]) => [t, (pt[t] || 0) / tot]).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
        const sueltos = (pt["__" + b] || 0) / tot; if (sueltos > 0) hijos.push([null, sueltos]);
        return [b, hijos.reduce((s, [, v]) => s + v, 0), hijos];
      }).filter(([, v]) => v > 0);
      return { et, bl };
    });
    // Presencia de cada tema por convocatoria
    const pres = {}; temas.forEach(([t]) => (pres[t] = new Set()));
    exs.forEach((e, i) => e.ejercicios.forEach((ej) => (ej.temas || []).forEach((t) => pres[t] && pres[t].add(i))));
    const recientes = exs.map((e, i) => [e, i]).filter(([e]) => e.anio >= 2023).map(([, i]) => i);
    const n = exs.length;
    // Previsión para junio de 2027 y prueba del modelo con 2021–2026
    const contenidos = temas.filter(([, b]) => b !== "competencias").map(([t]) => t);
    const presPorExamen = exs.map((e, i) => new Set(temas.filter(([t]) => pres[t].has(i)).map(([t]) => t)));
    const fuera = (ASIG[a].pau2027 || {}).fuera || {};
    const cfgPrev = (ASIG[a].pau2027 || {}).prevision || {};
    const est = { peso: cfgPrev.estructura || 0, v6: cfgPrev.ventana6 || 0, temaBloque };
    const prev2027 = preverCon(exs, presPorExamen, contenidos.filter((t) => !fuera[t]), n, 2027, est);
    // Temas que la documentación oficial de 2027 da por fijos (por ejemplo, la pregunta de modelización)
    for (const [t, v] of Object.entries(cfgPrev.fijos || {})) if (t in prev2027) prev2027[t] = Math.max(prev2027[t], v.p || 0.95);
    // Prueba a ciegas: cada convocatoria de 2020 a 2026 se predice solo con las anteriores
    const prueba = { alta: [0, 0], media: [0, 0], baja: [0, 0], examenes: 0, top: [0, 0], topBase: [0, 0], desde: 2020 };
    for (let k = 4; k < n; k++) {
      if (exs[k].anio < prueba.desde) continue;
      prueba.examenes++;
      const p = preverCon(exs, presPorExamen, contenidos, k, posicion(exs[k]), est);
      const pb = frecuenciaSimple(presPorExamen, contenidos, k);
      for (const t of contenidos) { const g = p[t] >= MODELO.alta ? "alta" : p[t] >= MODELO.media ? "media" : "baja"; prueba[g][0]++; if (presPorExamen[k].has(t)) prueba[g][1]++; }
      // de los temas que la fórmula pone arriba (tantos como temas trajo el examen), cuántos cayeron
      const m = contenidos.filter((t) => presPorExamen[k].has(t)).length;
      const arriba = (q) => contenidos.slice().sort((x, y) => q[y] - q[x]).slice(0, m).filter((t) => presPorExamen[k].has(t)).length;
      prueba.top[0] += arriba(p); prueba.topBase[0] += arriba(pb); prueba.top[1] += m; prueba.topBase[1] += m;
    }
    // ¿Existe el «le toca»? Probabilidad de caer según el tiempo que lleva sin salir
    const toca = { anterior: [0, 0], uno: [0, 0], dos: [0, 0], tres: [0, 0] };
    for (let k = 6; k < n; k++) for (const t of contenidos) {
      let h = 99; for (let i = 0; i < k; i++) if (presPorExamen[i].has(t)) h = posicion(exs[k]) - posicion(exs[i]);
      const g = h <= 0.5 ? "anterior" : h <= 1 ? "uno" : h <= 2 ? "dos" : "tres"; toca[g][0]++; if (presPorExamen[k].has(t)) toca[g][1]++;
    }
    // Importancia: puntos que suele valer el tema cuando cae (exámenes del último año, que tienen el formato de 2027; las preguntas optativas cuentan la mitad)
    const ultAnio = exs[n - 1].anio, ptsTema = {}, oblTema = {};
    exs.forEach((e) => { if (e.anio < ultAnio) return; const acc = {}, obl = {};
      for (const ej of e.ejercicios) { const ts = (ej.temas || []).filter((t) => temaBloque[t]); for (const t of ts) { acc[t] = (acc[t] || 0) + (+ej.puntos || 1) * (ej.obligatorio ? 1 : 0.5); if (ej.obligatorio) obl[t] = 1; } }
      for (const [t, v] of Object.entries(acc)) { (ptsTema[t] = ptsTema[t] || []).push(v); oblTema[t] = oblTema[t] || [0, 0]; oblTema[t][1]++; if (obl[t]) oblTema[t][0]++; } });
    const filas = temas.map(([t, b]) => {
      const total = pres[t].size / n;
      const rec = recientes.filter((i) => pres[t].has(i)).length / Math.max(1, recientes.length);
      const ultima = pres[t].size ? exs[Math.max(...pres[t])] : null;
      const prevision = prev2027[t] ?? null;
      const pts = ptsTema[t] ? ptsTema[t].reduce((x, y) => x + y, 0) / ptsTema[t].length : null;
      const importancia = prevision != null && pts != null ? prevision * pts : null;
      const obligatoria = oblTema[t] ? oblTema[t][0] / oblTema[t][1] >= 0.5 : false;
      const idx6 = exs.map((e, i) => [e, i]).filter(([e]) => e.anio >= ultAnio - 6 && e.anio < ultAnio).map(([, i]) => i);
      const seis = [idx6.filter((i) => pres[t].has(i)).length, idx6.length];
      const idxU = exs.map((e, i) => [e, i]).filter(([e]) => e.anio === ultAnio).map(([, i]) => i);
      const ultAn = [idxU.filter((i) => pres[t].has(i)).length, idxU.length];
      // Prueba de tendencia: 2023–2026 frente a 2013–2022 (Fisher exacto)
      const x2 = recientes.filter((i) => pres[t].has(i)).length, n2 = recientes.length;
      const x1 = pres[t].size - x2, n1 = n - n2;
      const p = pres[t].size ? fisher(x2, n2 - x2, x1, n1 - x1) : 1;
      return { t, b, total, rec, ultima, prevision, pts, importancia, obligatoria, seis, ultAn, x: pres[t].size, ic: wilson(pres[t].size, n), x1, n1, x2, n2, p, dir: x2 / n2 > x1 / n1 ? "sube" : "baja" };
    }).sort((x, y) => y.total - x.total || y.rec - x.rec);
    // Corrección por comparaciones múltiples entre los temas que han caído alguna vez
    const conDatos = filas.filter((f) => f.x > 0); const qs = bh(conDatos.map((f) => f.p));
    conDatos.forEach((f, i) => { f.q = qs[i]; f.tendencia = f.q < 0.1 ? f.dir + "-seguro" : f.p < 0.05 ? f.dir + "-indicio" : "estable"; });
    filas.forEach((f) => { if (!f.tendencia) f.tendencia = "estable"; });
    // Junio y julio del mismo año
    const ord = {}, ext = {};
    exs.forEach((e, i) => { (e.tipo === "ordinaria" ? ord : ext)[e.anio] = i; });
    let jj = [0, 0, 0, 0];
    for (const y of Object.keys(ord)) if (ext[y] != null) for (const [t] of temas) {
      const enJ = pres[t].has(ord[y]), enX = pres[t].has(ext[y]);
      jj[enJ ? (enX ? 0 : 1) : (enX ? 2 : 3)]++;
    }
    const junioJulio = { si: jj[0] / Math.max(1, jj[0] + jj[1]), no: jj[2] / Math.max(1, jj[2] + jj[3]), p: fisher(...jj) };
    // Parejas de temas que caen juntos o se excluyen (al menos 6 apariciones cada uno, p < 0,01)
    const parejas = [];
    const cand = temas.filter(([t]) => pres[t].size >= 6 && pres[t].size <= n - 4).map(([t]) => t);
    for (let i = 0; i < cand.length; i++) for (let j = i + 1; j < cand.length; j++) {
      const A1 = pres[cand[i]], A2 = pres[cand[j]]; let a11 = 0, a10 = 0, a01 = 0;
      for (let k = 0; k < n; k++) { const u = A1.has(k), v = A2.has(k); if (u && v) a11++; else if (u) a10++; else if (v) a01++; }
      const a00 = n - a11 - a10 - a01, den = Math.sqrt((a11 + a10) * (a01 + a00) * (a11 + a01) * (a10 + a00));
      const phi = den ? (a11 * a00 - a10 * a01) / den : 0, p = fisher(a11, a10, a01, a00);
      if (p < 0.01 && Math.abs(phi) >= 0.6) parejas.push({ t1: cand[i], t2: cand[j], phi, p, a11, a10, a01 });
    }
    parejas.sort((x, y) => Math.abs(y.phi) - Math.abs(x.phi));
    // Memoria: si cae en una convocatoria, ¿cae en la siguiente?
    let cayo = 0, repite = 0, ocupadas = 0;
    for (const [t] of temas) { ocupadas += pres[t].size; for (let k = 0; k < n - 1; k++) if (pres[t].has(k)) { cayo++; if (pres[t].has(k + 1)) repite++; } }
    return { exs, n, bloques, peso, reparto, filas, prueba, toca, junioJulio, ultAnio, cfgPrev, parejas, recientes: recientes.length, repite: cayo ? repite / cayo : 0, base: ocupadas / (n * temas.length) };
  }

  // Esfera del reparto: anillo interior = bloques, anillo exterior = temas de cada bloque
  function esferaSVG(a, R, col) {
    const C = 160, r0 = 58, r1 = 104, r2 = 108, r3 = 150, gap = 0.012;
    const pto = (r, ang) => [C + r * Math.cos(ang), C + r * Math.sin(ang)];
    const sector = (ra, rb, a0, a1) => {
      if (a1 - a0 <= 0) return "";
      const g = Math.min(gap, (a1 - a0) / 3); a0 += g / 2; a1 -= g / 2;
      const L = a1 - a0 > Math.PI ? 1 : 0;
      const [x0, y0] = pto(rb, a0), [x1, y1] = pto(rb, a1), [x2, y2] = pto(ra, a1), [x3, y3] = pto(ra, a0);
      return `M${x0.toFixed(2)},${y0.toFixed(2)} A${rb},${rb} 0 ${L} 1 ${x1.toFixed(2)},${y1.toFixed(2)} L${x2.toFixed(2)},${y2.toFixed(2)} A${ra},${ra} 0 ${L} 0 ${x3.toFixed(2)},${y3.toFixed(2)}Z`;
    };
    let ang = -Math.PI / 2, piezas = "", etiquetas = "";
    for (const [b, v, hijos] of R.bl) {
      const a0 = ang, a1 = ang + v * 2 * Math.PI, c = col(b), nb = nombreBloque(a, b);
      piezas += `<path class="seg seg-bloque" d="${sector(r0, r1, a0, a1)}" fill="${c}" data-info="${esc(`${nb}: ${pct(v)} de los puntos`)}" tabindex="0"><title>${esc(nb)}: ${pct(v)}</title></path>`;
      if (v >= 0.07) { const [x, y] = pto((r0 + r1) / 2, (a0 + a1) / 2); etiquetas += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="seg-cifra">${Math.round(v * 100)}</text>`; }
      let s = a0;
      for (const [t, vt] of hijos) {
        const e = s + vt * 2 * Math.PI; const nt = t ? nombreTema(a, t) : "Otros";
        const d = sector(r2, r3, s, e);
        const info = esc(`${nb} › ${nt}: ${pct(vt)} de los puntos`);
        piezas += t
          ? `<a href="${B}/${a}/tema/${t}" aria-label="${info}"><path class="seg seg-tema" d="${d}" fill="${c}" data-info="${info}"><title>${esc(nt)}: ${pct(vt)}</title></path></a>`
          : `<path class="seg seg-tema" d="${d}" fill="${c}" data-info="${info}"><title>${esc(nt)}</title></path>`;
        s = e;
      }
      ang = a1;
    }
    return `<svg viewBox="0 0 320 320" class="esfera-svg" role="img" aria-label="Reparto de los puntos del examen por bloques y temas, ${esc(R.et)}">
      <defs><radialGradient id="brillo" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0b2236" stop-opacity=".16"/></radialGradient></defs>
      ${piezas}
      <circle cx="${C}" cy="${C}" r="${r3}" fill="url(#brillo)" pointer-events="none"/>
      ${etiquetas}
      <text x="${C}" y="${C - 6}" class="esfera-centro">${esc(R.et)}</text>
      <text x="${C}" y="${C + 14}" class="esfera-centro-sub">100 % de los puntos</text>
    </svg>`;
  }

  function vistaImprescindibles(a) {
    $main.innerHTML = `${cabAsig(a, "imprescindibles")}<p class="nota">Cargando…</p>`;
    const pintar = (I) => {
      const ref = (r) => { const m = /^(\d{4})-(\w+)\s+(.+)$/.exec(r || ""); return m ? `<a class="chip-anio" href="${B}/${a}/${m[1]}-${m[2]}/${encodeURIComponent(m[3])}">${esc(CONV[m[2]] ? CONV[m[2]].slice(0, 3) : m[2])} ${m[1]} · ${esc(m[3])}</a>` : `<span class="chip-anio">${esc(r)}</span>`; };
      $main.innerHTML = `${cabAsig(a, "imprescindibles")}
        ${I.intro ? `<p class="nota">${md(I.intro).replace(/^<p>|<\/p>$/g, "")}</p>` : ""}
        <div class="imp-acciones">${botonAbrirTodo()}</div>
        ${(I.secciones || []).map((sec) => `<section class="imp-sec"><h2 class="panel-h">${icono(sec.icono || "estrella")}${esc(sec.titulo)} <small>${sec.items.length}</small></h2>
          ${sec.intro ? `<p class="nota">${md(sec.intro).replace(/^<p>|<\/p>$/g, "")}</p>` : ""}
          <div class="imp-items">${sec.items.map((it) => `<details class="ej imp-item"><summary class="ej-cab"><span class="chev" aria-hidden="true">${icono("sig")}</span><b>${esc(it.titulo)}</b>${it.f ? `<span class="imp-f">${tex(it.f, false)}</span>` : ""}${it.veces ? `<span class="ej-pts" title="Veces que ha salido">${esc(String(it.veces))}×</span>` : ""}</summary>
            <div class="ej-cuerpo">${it.md ? md(it.md) : ""}${(it.formulas || []).map((x) => `<div class="paso-m">${tex(x, true)}</div>`).join("")}${(it.ejemplos || []).length ? `<div class="imp-ej">${icono("examen")}Ha salido en: ${it.ejemplos.map(ref).join("")}</div>` : ""}</div></details>`).join("")}</div></section>`).join("")}`;
    };
    if (window.IMPRESCINDIBLES && window.IMPRESCINDIBLES[a]) return pintar(window.IMPRESCINDIBLES[a]);
    const sc = document.createElement("script");
    sc.src = `data/sol/${a}/_imprescindibles.js?v=${window.VERSION_DATOS || 1}`;
    sc.onload = () => { if (location.hash.endsWith("/imprescindibles")) pintar(window.IMPRESCINDIBLES[a]); };
    sc.onerror = () => { $main.innerHTML = `${cabAsig(a, "imprescindibles")}<p class="vacio-msg">No se ha podido cargar.</p>`; };
    document.head.appendChild(sc);
  }

  function vistaAnalisis(a) {
    const d = ASIG[a]; const A = calcularAnalisis(a);
    const col = (b) => COLORES_BLOQUE[A.bloques.indexOf(b) % COLORES_BLOQUE.length];
    const grupo = (f) => f.total >= 0.85 ? "fijo" : f.total >= 0.6 ? "muy" : f.total >= 0.35 ? "frec" : f.total > 0 ? "ocas" : "nunca";
    const GRUPOS = { fijo: "Fijos (en el 85 % o más de los exámenes)", muy: "Muy frecuentes (60–85 %)", frec: "Frecuentes (35–60 %)", ocas: "Ocasionales (menos del 35 %)", nunca: "No han caído nunca" };
    const pTxt = (p) => p < 0.001 ? "menos de 0,001" : p.toFixed(3).replace(".", ",");
    const flecha = (f) => {
      if (f.tendencia === "estable") return "";
      const [dir, fuerza] = f.tendencia.split("-");
      const tip = `${f.x1} de ${f.n1} exámenes en 2013–2022 frente a ${f.x2} de ${f.n2} en 2023–2026. Prueba exacta de Fisher: p = ${pTxt(f.p)}${fuerza === "seguro" ? "; se mantiene tras corregir por comparar muchos temas a la vez" : "; no basta tras corregir por comparar muchos temas a la vez"}.`;
      return `<span class="tend ${dir} ${fuerza}" title="${esc(tip)}">${dir === "sube" ? "▲ sube" : "▼ baja"}${fuerza === "indicio" ? " (indicio)" : ""}</span>`;
    };
    const P27 = ASIG[a].pau2027 || { fuera: {}, aviso: {} };
    const filaTema = (f) => `<li class="rk${P27.fuera[f.t] ? " rk-fuera" : ""}">
        <a class="rk-nombre" href="${B}/${a}/tema/${f.t}"><i style="background:${col(f.b)}"></i>${esc(nombreTema(a, f.t))}${P27.fuera[f.t] ? ' <small title="' + esc(P27.fuera[f.t]) + '">no entra en 2027</small>' : ""}</a>
        <div class="rk-barra" role="img" title="${f.x} de ${A.n} exámenes. Margen de error (95 %): entre ${pct(f.ic[0])} y ${pct(f.ic[1])}" aria-label="${esc(nombreTema(a, f.t))}: ${pct(f.total)} de todos los exámenes (entre ${pct(f.ic[0])} y ${pct(f.ic[1])}), ${pct(f.rec)} en 2023–2026">
          <span class="rk-ic" style="left:${f.ic[0] * 100}%;width:${(f.ic[1] - f.ic[0]) * 100}%"></span><span class="rk-total" style="width:${f.total * 100}%"></span><span class="rk-rec" style="left:${f.rec * 100}%"></span>
        </div>
        <span class="rk-cifra">${pct(f.total)}</span>${flecha(f)}
      </li>`;
    const porGrupo = {}; A.filas.forEach((f) => (porGrupo[grupo(f)] = porGrupo[grupo(f)] || []).push(f));
    const prev = { alta: [], media: [], baja: [] };
    A.filas.filter((f) => f.prevision != null && f.total > 0).sort((x, y) => y.prevision - x.prevision)
      .forEach((f) => prev[f.prevision >= MODELO.alta ? "alta" : f.prevision >= MODELO.media ? "media" : "baja"].push(f));
    // Ranking por tipo de pregunta (según dónde salió cada tema el último año, que tiene el formato de 2027)
    const imp = A.filas.filter((f) => f.prevision != null && f.total > 0).sort((x, y) => y.prevision - x.prevision);
    const nivel = (q) => q >= 0.85 ? ["Casi seguro", "n5"] : q >= 0.7 ? ["Muy probable", "n4"] : q >= 0.5 ? ["Probable", "n3"] : q >= 0.3 ? ["Puede caer", "n2"] : q >= 0.15 ? ["Poco probable", "n1"] : ["Muy poco probable", "n0"];
    const filaRk = (f) => { const [nv, c] = nivel(f.prevision); return `<li><a href="${B}/${a}/tema/${f.t}">${esc(nombreTema(a, f.t))}</a><span class="rk-nivel ${c}">${nv}</span><b class="rk-pct">${pct(f.prevision)}</b>${f.importancia == null && f.seis[0] ? `<small title="Salió en ${f.seis[0]} de las ${f.seis[1]} convocatorias de ${A.ultAnio - 6} a ${A.ultAnio - 1}">antes: ${f.seis[0]} de ${f.seis[1]}</small>` : "<small></small>"}</li>`; };
    const gObl = imp.filter((f) => f.importancia != null && f.obligatoria), gEli = imp.filter((f) => f.importancia != null && !f.obligatoria), gNo = imp.filter((f) => f.importancia == null);
    const grupoRk = (lista, titulo, expl, ic) => lista.length ? `<div class="rk-grupo"><h4>${icono(ic)}${titulo} <small>${expl}</small></h4><ol class="importancia">${lista.map(filaRk).join("")}</ol></div>` : "";
    // Tipos de ejercicio (comentario de texto, disertación…): no son temas, se muestra si salen siempre
    const tipos = A.filas.filter((f) => f.b === "competencias" && f.x > 0);
    const tiposRk = tipos.length ? `<div class="rk-grupo"><h4>${icono("examen")}Tipo de ejercicio <small>la forma de la pregunta, salga el autor o tema que salga</small></h4><ol class="importancia">${tipos.sort((x, y) => y.ultAn[0] / y.ultAn[1] - x.ultAn[0] / x.ultAn[1] || y.x - x.x).map((f) => {
        const todas = f.ultAn[0] === f.ultAn[1], ninguna = f.ultAn[0] === 0;
        const [nv, c] = todas && f.x === A.n ? ["Sale siempre", "n5"] : todas ? [`Salió en ${A.ultAnio}`, "n4"] : ninguna ? [`No salió en ${A.ultAnio}`, "n0"] : [`A veces`, "n2"];
        return `<li><a href="${B}/${a}/tema/${f.t}">${esc(nombreTema(a, f.t))}</a><span class="rk-nivel ${c}">${nv}</span><b class="rk-pct"></b><small>en ${f.x} de ${A.n} convocatorias</small></li>`; }).join("")}</ol></div>` : "";
    const ranking = imp.length ? `<h3 class="grupo">Qué estudiar primero</h3>
        <p class="nota">Probabilidad de que caiga cada tema en 2027, separada según el tipo de pregunta en la que suele salir. Empieza por los de arriba de las preguntas obligatorias: si caen, no te puedes librar. La probabilidad combina lo que ha salido en todos los años (pesa más lo reciente), lo que cayó en la última convocatoria y cómo es el examen de 2027.${A.cfgPrev && A.cfgPrev.ranking ? " " + esc(A.cfgPrev.ranking) : ""}</p>
        ${P27.reparto ? `<p class="rk-reparto">${icono("examen")}<span>${md(P27.reparto).replace(/^<p>|<\/p>$/g, "")}</span></p>` : ""}
        ${tiposRk}
        ${grupoRk(gObl, "En preguntas obligatorias", "hay que hacerlas sí o sí", "diana")}
        ${grupoRk(gEli, "En preguntas que eliges", "puedes cambiarla por la otra opción", "azar")}
        ${gNo.length ? `<details class="imp-resto"><summary>${icono("sig", "chev")}No salieron en ${A.ultAnio} (${gNo.length} temas)</summary><p class="nota">«Antes» es en cuántas convocatorias de ${A.ultAnio - 6} a ${A.ultAnio - 1} salió.</p><ol class="importancia">${gNo.map(filaRk).join("")}</ol></details>` : ""}` : "";
    const fijos = (A.cfgPrev && A.cfgPrev.fijos) || {};
    const pctToca = (g) => A.toca[g][0] ? pct(A.toca[g][1] / A.toca[g][0]) : "—";
    const acierto = (g) => A.prueba[g][0] ? `${pct(A.prueba[g][1] / A.prueba[g][0])}` : "—";
    const cambios = (dir, fuerza) => A.filas.filter((f) => f.tendencia === `${dir}-${fuerza}`).sort((x, y) => x.p - y.p);
    const lista = (fs) => fs.map((f) => `«${esc(nombreTema(a, f.t))}» (${f.x1}/${f.n1} → ${f.x2}/${f.n2})`).join(", ");
    const frasesTend = [["sube", "seguro", "Suben con seguridad estadística"], ["baja", "seguro", "Bajan con seguridad estadística"], ["sube", "indicio", "Hay indicios de que suben"], ["baja", "indicio", "Hay indicios de que bajan"]]
      .map(([d, f, et]) => { const l = cambios(d, f); return l.length ? `<li><strong>${et}:</strong> ${lista(l)}.</li>` : ""; }).join("");
    const parejaTxt = (pj) => `<li><span class="pj ${pj.phi > 0 ? "juntos" : "separados"}">${pj.phi > 0 ? "Van juntos" : "Se excluyen"}</span> <a href="${B}/${a}/tema/${pj.t1}">${esc(nombreTema(a, pj.t1))}</a> y <a href="${B}/${a}/tema/${pj.t2}">${esc(nombreTema(a, pj.t2))}</a>: ${pj.phi > 0 ? `juntos en ${pj.a11} exámenes, por separado solo ${pj.a10 + pj.a01}` : `juntos solo en ${pj.a11} exámenes, por separado ${pj.a10 + pj.a01}`}.</li>`;
    const ordenUlt = A.peso[A.peso.length - 1].partes.slice().sort((x, y) => y[1] - x[1]);
    const empatados = ordenUlt.filter(([, v]) => Math.round(v * 100) === Math.round(ordenUlt[0][1] * 100));
    const textoPeso = empatados.length > 1
      ? `En 2025 y 2026 empatan en cabeza ${empatados.map(([b]) => `<strong>${esc(nombreBloque(a, b))}</strong>`).join(", ").replace(/, ([^,]*)$/, " y $1")}, con el ${pct(ordenUlt[0][1])} de los puntos cada uno.`
      : `En 2025 y 2026 el bloque con más peso es <strong>${esc(nombreBloque(a, ordenUlt[0][0]))}</strong>, con el ${pct(ordenUlt[0][1])} de los puntos.`;
    const hayCompetencias = A.bloques.includes("competencias");

    $main.innerHTML = `
      <div class="vista-analisis">
      ${cabAsig(a, "analisis")}
      <nav class="analisis-nav" aria-label="Apartados del análisis">
        <a href="#peso" data-ir="peso">${icono("diana")}Peso de cada bloque</a><a href="#temas" data-ir="temas">${icono("analisis")}Tema a tema</a><a href="#patrones" data-ir="patrones">${icono("enlace")}Patrones</a><a href="#p2027" data-ir="p2027">${icono("estrella")}Previsión 2027</a>
      </nav>
      <p class="nota">Lectura estadística de los ${A.n} exámenes oficiales de 2013 a 2026 (junio y julio o septiembre). «Caer» quiere decir que el tema aparece en el examen, aunque sea en una pregunta optativa.</p>

      <details class="seccion" id="peso" open>
        <summary><h2>${icono("diana")}Cuánto pesa cada bloque</h2><span class="sec-res">${textoPeso.replace(/<[^>]+>/g, "")}</span></summary>
        <p class="nota">La esfera reparte los puntos del examen. El anillo de dentro son los bloques; el de fuera, los temas de cada bloque. Pasa por encima para ver cada trozo y pulsa un tema para ir a sus ejercicios. Cambia de periodo para ver cómo se ha movido el examen.</p>
        <div class="filtro periodos" role="group" aria-label="Periodo">
          ${A.reparto.map((R, i) => `<button type="button" data-i="${i}" aria-pressed="${i === A.reparto.length - 2}">${esc(R.et)}</button>`).join("")}
        </div>
        <div class="esfera">
          <div class="esfera-dibujo" id="esfera"></div>
          <div class="esfera-lado">
            <p class="esfera-info" id="esfera-info" aria-live="polite">Pasa por encima de la esfera.</p>
            <table class="esfera-tabla" id="esfera-tabla"></table>
          </div>
        </div>
        <p class="lectura">${textoPeso}</p>
      </details>

      <details class="seccion" id="temas">
        <summary><h2>${icono("analisis")}Cada tema, de más a menos frecuente</h2><span class="sec-res">Lo que más cae: ${A.filas.filter((f) => f.x > 0).slice(0, 3).map((f) => esc(nombreTema(a, f.t)) + " " + pct(f.total)).join(" · ")}</span></summary>
        <p class="nota">La barra amarilla es el porcentaje de exámenes en los que ha caído el tema; la franja gris clara detrás es su margen de error (con 28 exámenes, un 50 % puede ser en realidad entre un 33 % y un 67 %). La raya vertical marca el porcentaje solo en 2023–2026 (${A.recientes} exámenes). «Sube» o «baja» solo aparece si una prueba estadística lo confirma; «indicio» quiere decir que apunta en esa dirección pero aún no es seguro.</p>
        <div class="grupos-rk">${Object.keys(GRUPOS).filter((g) => porGrupo[g]).map((g) => `<div><h3 class="grupo">${GRUPOS[g]}</h3><ul class="ranking">${porGrupo[g].map(filaTema).join("")}</ul></div>`).join("")}</div>
        ${frasesTend ? `<ul class="lectura lista-lectura">${frasesTend}</ul>` : `<p class="lectura">Ningún tema ha cambiado lo bastante entre 2013–2022 y 2023–2026 como para asegurar que sube o baja.</p>`}
      </details>

      <details class="seccion" id="patrones">
        <summary><h2>${icono("enlace")}Patrones: qué va con qué</h2><span class="sec-res">Lo que cae en junio se repite en julio el ${pct(A.junioJulio.si)} de las veces (si no cae en junio, ${pct(A.junioJulio.no)})</span></summary>
        <div class="dos-col"><div>
        <div class="memoria">
          <div><b>${pct(A.junioJulio.si)}</b><span>de los temas que caen en junio vuelven a caer en julio o septiembre del mismo año</span></div>
          <div><b>${pct(A.junioJulio.no)}</b><span>de los que no caen en junio salen en julio o septiembre</span></div>
        </div>
        <p class="lectura">${A.junioJulio.p < 0.01 && A.junioJulio.si > A.junioJulio.no
          ? "Junio y julio no se reparten el temario: lo que cae en junio tiene muchas más opciones de repetirse en julio (diferencia comprobada estadísticamente). Si te presentas a la extraordinaria, repasa primero lo que cayó en la ordinaria."
          : "No hay una relación clara entre lo que cae en junio y lo que cae en julio del mismo año."}</p>
        </div><div>
        <h3 class="grupo">¿Se repite lo que acaba de caer?</h3>
        <div class="memoria">
          <div><b>${pct(A.repite)}</b><span>probabilidad de que un tema que ha caído vuelva a caer en la convocatoria siguiente</span></div>
          <div><b>${pct(A.base)}</b><span>probabilidad media de que caiga un tema cualquiera</span></div>
        </div>
        <p class="lectura">${A.repite - A.base >= 0.15
          ? "Que un tema haya caído en la última convocatoria <strong>no</strong> lo descarta: en esta asignatura lo que cae tiende a repetirse. Descartar un tema «porque ya salió» es mala estrategia."
          : "La diferencia es pequeña: aquí haber caído hace poco apenas cambia las opciones de que vuelva a caer."}</p>
        <h3 class="grupo">¿Existe el «le toca»?</h3>
        <div class="memoria toca">
          <div><b>${pctToca("anterior")}</b><span>cae si salió en la convocatoria anterior</span></div>
          <div><b>${pctToca("dos")}</b><span>si lleva unos 2 años sin salir</span></div>
          <div><b>${pctToca("tres")}</b><span>si lleva 3 años o más sin salir</span></div>
        </div>
        <p class="lectura">${A.toca.tres[0] && A.toca.anterior[0] && A.toca.tres[1] / A.toca.tres[0] < A.toca.anterior[1] / A.toca.anterior[0] - 0.15
          ? "No: lo que lleva tiempo sin salir tiene <strong>menos</strong> opciones, no más. Un tema que desaparece del examen suele seguir sin salir; no lo dejes para el final pensando que «le toca»."
          : "Aquí no se ve un efecto claro del tiempo que lleva un tema sin salir."}</p>
        </div></div>
        ${A.parejas.length ? `<h3 class="grupo">Temas que van juntos o que se excluyen</h3>
        <ul class="parejas">${A.parejas.slice(0, 6).map(parejaTxt).join("")}</ul>
        <p class="nota">Solo se muestran relaciones fuertes y comprobadas (prueba de Fisher, p &lt; 0,01). Dos temas pueden «ir juntos» porque forman una pregunta o porque los dos se pusieron de moda en la misma época; «se excluyen» suele indicar que el tribunal elige uno u otro.</p>` : ""}
      </details>

      <details class="seccion" id="p2027">
        <summary><h2>${icono("estrella")}Orientación para 2027</h2><span class="sec-res">Probabilidad alta: ${prev.alta.slice(0, 4).map((f) => esc(nombreTema(a, f.t))).join(", ") || "ninguno"}</span></summary>
        ${P27.estructura ? `<div class="examen-2027"><h3>Cómo será el examen de 2027</h3><p>${esc(P27.estructura)}</p><p class="nota"><a href="${esc(P27.fuente)}" target="_blank" rel="noopener">Documento oficial de la UMU</a> (coordinación de septiembre de 2026).</p></div>` : ""}
        ${ranking}
        <h3 class="grupo">Probabilidad de cada tema</h3>
        <p class="nota">Probabilidad de que cada tema aparezca en el examen de junio de 2027. Cuenta más lo reciente (un examen pesa la mitad cada año y medio), el modelo nuevo de 2025–2026 pesa el doble y se tiene en cuenta si el tema cayó en la última convocatoria.${A.cfgPrev && A.cfgPrev.estructura ? " Además se tiene en cuenta la estructura del examen: cuántas preguntas trae de cada bloque y qué temas suelen llevar esas preguntas." : ""}${A.cfgPrev && A.cfgPrev.ventana6 ? " En esta asignatura también suma lo que ha salido en los últimos 6 años, porque la prueba con exámenes pasados dice que así acierta más." : ""} Es una orientación estadística, no una predicción segura.${hayCompetencias ? " Aquí solo entran los contenidos: el tipo de pregunta (comentario, desarrollo, definiciones…) se ve en la lista de arriba." : ""}</p>
        <div class="prevision">
          ${[["alta", "Probabilidad alta"], ["media", "Probabilidad media"], ["baja", "Probabilidad baja"]].map(([k, et]) => `
            <div class="prev-col prev-${k}"><h3>${et}</h3><ol>${prev[k].map((f) => `<li><a href="${B}/${a}/tema/${f.t}">${esc(nombreTema(a, f.t))}</a><span>${pct(f.prevision)}</span>${fijos[f.t] ? `<em>${esc(fijos[f.t].motivo)}</em>` : ""}${P27.aviso[f.t] ? `<em>${esc(P27.aviso[f.t])}</em>` : ""}</li>`).join("") || "<li>Ninguno</li>"}</ol></div>`).join("")}
        </div>
        ${Object.keys(P27.fuera).length ? `<div class="fuera-2027"><h3>No entra en 2027</h3><p>${Object.entries(P27.fuera).map(([t, m]) => `<span title="${esc(m)}">${esc(nombreTema(a, t))}</span>`).join("")}</p><p class="nota">Según la documentación oficial de la UMU para 2027. No se cuentan en la previsión aunque hayan caído antes.</p></div>` : ""}
        <h3 class="grupo">¿Funciona?</h3>
        <p class="nota">Se ha probado igual que si estuviéramos en el pasado: se ha «predicho» cada uno de los ${A.prueba.examenes} exámenes de ${A.prueba.desde} a ${A.ultAnio} usando solo los anteriores, y se ha mirado qué cayó de verdad.</p>
        ${A.prueba.top[1] ? `<div class="memoria">
          <div><b>${pct(A.prueba.top[0] / A.prueba.top[1])}</b><span>de los temas que la fórmula ponía arriba cayeron de verdad</span></div>
          <div><b>${pct(A.prueba.topBase[0] / A.prueba.topBase[1])}</b><span>si se cuentan todos los años por igual, sin dar más peso a lo reciente</span></div>
        </div>` : ""}
        <div class="memoria">
          <div><b>${acierto("alta")}</b><span>de los temas marcados con probabilidad alta cayeron</span></div>
          <div><b>${acierto("media")}</b><span>de los de probabilidad media</span></div>
          <div><b>${acierto("baja")}</b><span>de los de probabilidad baja</span></div>
        </div>
      </details>
      </div>`;
    $main.querySelectorAll(".analisis-nav a[data-ir]").forEach((l) => l.addEventListener("click", (ev) => { ev.preventDefault(); const d = document.getElementById(l.dataset.ir); if (d) { d.open = true; } if (d) d.scrollIntoView({ behavior: "smooth", block: "start" }); }));
    // Esfera interactiva
    const pintarEsfera = (i) => {
      const R = A.reparto[i];
      document.getElementById("esfera").innerHTML = esferaSVG(a, R, col);
      document.getElementById("esfera-tabla").innerHTML = `<thead><tr><th scope="col">Bloque</th><th scope="col">Puntos</th><th scope="col">Tema con más peso</th></tr></thead><tbody>` +
        R.bl.slice().sort((x, y) => y[1] - x[1]).map(([b, v, h]) => { const top = h.find(([t]) => t);
          return `<tr><th scope="row"><i style="background:${col(b)}"></i>${esc(nombreBloque(a, b))}</th><td>${pct(v)}</td><td>${top ? `<a href="${B}/${a}/tema/${top[0]}">${esc(nombreTema(a, top[0]))}</a> <span>${pct(top[1])}</span>` : "—"}</td></tr>`; }).join("") + "</tbody>";
      const info = document.getElementById("esfera-info");
      document.querySelectorAll("#esfera .seg").forEach((s) => {
        const ver = () => { info.textContent = s.dataset.info; document.querySelectorAll("#esfera .seg").forEach((x) => x.classList.toggle("apagado", x !== s)); };
        const quitar = () => { document.querySelectorAll("#esfera .seg").forEach((x) => x.classList.remove("apagado")); };
        s.addEventListener("mouseenter", ver); s.addEventListener("focus", ver);
        s.addEventListener("mouseleave", quitar); s.addEventListener("blur", quitar);
      });
    };
    document.querySelectorAll(".periodos button").forEach((b) => b.addEventListener("click", () => {
      document.querySelectorAll(".periodos button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      pintarEsfera(+b.dataset.i);
    }));
    pintarEsfera(A.reparto.length - 2);
  }

  function indiceLateral(items, titulo) {
    return `<nav class="indice" aria-label="${esc(titulo)}"><p class="indice-h">${esc(titulo)}</p><div class="indice-chips">${items.map((x) => `<a href="#ej-${esc(x.ej.n)}" data-ir="ej-${esc(x.ej.n)}" data-clave="${esc(x.clave)}" class="${progreso[x.clave] || ""}" title="Ejercicio ${esc(x.ej.n)}${x.ej.temas ? ": " + esc(x.ej.temas.map((t) => nombreTema(x.a || "", t)).join(", ")) : ""}">${esc(x.ej.n)}${x.ej.sol ? icono("sol", "ico-mini") : ""}</a>`).join("")}</div>
      <p class="indice-ley">${icono("sol", "ico-mini")} resuelto · <i class="ley-hecho"></i> lo sé · <i class="ley-repasar"></i> repasar</p></nav>`;
  }
  // Los enlaces del índice no cambian la ruta: desplazan hasta el ejercicio
  const botonAbrirTodo = () => `<button type="button" class="b-icono b-abrir-todo">${icono("todo")}<span>Abrir todos</span></button>`;
  // Un solo manejador para todos los botones «Abrir todos / Plegar todos» de la página
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest(".b-abrir-todo"); if (!b) return;
    const ejs = $main.querySelectorAll("details.ej"); const abrir = [...ejs].some((d) => !d.open);
    ejs.forEach((d) => (d.open = abrir)); b.querySelector("span").textContent = abrir ? "Plegar todos" : "Abrir todos";
  });
  function activarIndice() {
    $main.querySelectorAll(".indice a[data-ir]").forEach((l) => l.addEventListener("click", (ev) => {
      ev.preventDefault(); const d = document.getElementById(l.dataset.ir); if (d) { d.open = true; d.scrollIntoView({ behavior: "smooth", block: "start" }); d.classList.add("resalta"); setTimeout(() => d.classList.remove("resalta"), 1200); }
    }));
  }

  function vistaExamen(a, corto, irA) {
    const lista = examenes(a);
    const k = lista.findIndex((e) => idCorto(e) === corto);
    const ex = lista[k];
    if (!ex) return vistaNoEncontrado();
    const items = ex.ejercicios.map((ej, i) => ({ a, ex, ej, clave: `${ex.id}#${i}` }));
    const ant = lista[k + 1], sig = lista[k - 1]; // la lista va de más reciente a más antiguo
    $main.innerHTML = `
      ${cabAsig(a, "")}
      <div class="cab-examen">
        ${ant ? `<a class="b-icono" href="${B}/${a}/${idCorto(ant)}" title="Examen anterior">${icono("ant")}<span>${esc(tituloEx(ant))}</span></a>` : "<span></span>"}
        <h2>${icono("examen")}${esc(tituloEx(ex))} <small>${esc(ex.nombre_prueba || "PAU")}, ${esc(ex.tipo || "")}</small></h2>
        ${sig ? `<a class="b-icono" href="${B}/${a}/${idCorto(sig)}" title="Examen siguiente"><span>${esc(tituloEx(sig))}</span>${icono("sig")}</a>` : "<span></span>"}
      </div>
      <div class="con-indice">
        <aside class="lado-indice">
          ${indiceLateral(items, "Ejercicios")}
          ${botonAbrirTodo()}
          <a class="b-icono lleno ancho" href="${esc(ex.pdf)}" target="_blank" rel="noopener">${icono("pdf")}<span>PDF oficial${ex.pdf_tiene_soluciones ? " + criterios" : ""}</span></a>
          ${ex.instrucciones ? `<details class="instrucciones"><summary>${icono("info")}Instrucciones</summary>${md(ex.instrucciones)}</details>` : ""}
        </aside>
        <div class="lista-ej">${items.map((x) => tarjetaEjercicio(a, x, false)).join("")}</div>
      </div>`;
    activarMarcas($main); activarIndice();
    if (irA) setTimeout(() => { const d = document.getElementById("ej-" + irA); if (d) { d.open = true; d.scrollIntoView({ block: "start" }); d.classList.add("resalta"); setTimeout(() => d.classList.remove("resalta"), 1500); } }, 50);
  }

  function chipsAnios(a, t, actual) {
    const c = {}; todosEjercicios(a).forEach((x) => { if (enTema(a, x.ej, t)) c[x.ex.anio] = (c[x.ex.anio] || 0) + 1; });
    return `<div class="chips-anios" role="navigation" aria-label="Años en los que cayó">
      <a class="chip-anio${!actual ? " activa" : ""}" href="${B}/${a}/tema/${t}">Todos</a>
      ${ANIOS.slice().reverse().map((y) => c[y] ? `<a class="chip-anio${actual === y ? " activa" : ""}" href="${B}/${a}/tema/${t}/${y}" title="${c[y]} ${c[y] === 1 ? "ejercicio" : "ejercicios"}">${y}<i>${c[y]}</i></a>` : `<span class="chip-anio vacio" title="No cayó en ${y}">${y}</span>`).join("")}
    </div>`;
  }
  function cabTema(a, t) {
    const nb = (() => { for (const [b, [n, ts]] of Object.entries(ASIG[a].bloques)) if (ts[t]) return [b, n]; return [null, ""]; })();
    return `${cabAsig(a, "")}
      <div class="cab-tema">
        <h2>${icono("diana")}${esc(nombreTemaOBloque(a, t))}${esBloque(a, t) ? ' <small class="es-bloque">bloque completo</small>' : ""}</h2>
        ${nb[0] ? `<a class="etiqueta" href="${B}/${a}/practicar/${nb[0]}" title="Practicar el bloque">${esc(nb[1])}</a>` : ""}
        <a class="b-icono" href="${B}/${a}/practicar/${t}">${icono("azar")}<span>5 al azar</span></a>
      </div>`;
  }

  function vistaTema(a, t, anio) {
    if (anio) return vistaTemaAnio(a, t, +anio);
    const items = todosEjercicios(a).filter((x) => enTema(a, x.ej, t)).map((x) => ({ ...x, a }));
    let filtro = "todos";
    const pintar = () => {
      const lista = items.filter((x) => filtro === "todos" || (filtro === "pendientes" ? progreso[x.clave] !== "hecho" : filtro === "resueltos" ? x.ej.sol : progreso[x.clave] === "repasar"));
      document.getElementById("lista").innerHTML = lista.length ? lista.map((x) => tarjetaEjercicio(a, x, true)).join("")
        : `<p class="vacio-msg">${filtro === "repasar" ? "No tienes ejercicios marcados para repasar en este tema." : filtro === "pendientes" ? "Ya has marcado todos los ejercicios de este tema como sabidos." : "No hay ejercicios con este filtro."}</p>`;
      activarMarcas(document.getElementById("lista"));
    };
    $main.innerHTML = `
      ${cabTema(a, t)}
      ${items.length ? `${chipsAnios(a, t, null)}
      <div class="barra">
        <span class="nota">${items.length} ${items.length === 1 ? "ejercicio" : "ejercicios"}, del más reciente al más antiguo</span>
        ${botonAbrirTodo()}
        <div class="filtro" role="group" aria-label="Filtrar">
          <button type="button" data-f="todos" aria-pressed="true">Todos</button>
          <button type="button" data-f="resueltos" aria-pressed="false">${icono("sol")}Resueltos</button>
          <button type="button" data-f="pendientes" aria-pressed="false">${icono("hecho")}Sin dominar</button>
          <button type="button" data-f="repasar" aria-pressed="false">${icono("repasar")}Para repasar</button>
        </div>
      </div>
      <div class="lista-ej" id="lista"></div>` : `<p class="vacio-msg">Este tema no ha caído en ningún examen de Murcia entre 2013 y 2026.</p>`}`;
    if (!items.length) return;
    $main.querySelectorAll(".filtro button").forEach((b) => b.addEventListener("click", () => {
      filtro = b.dataset.f; $main.querySelectorAll(".filtro button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); pintar();
    }));
    pintar();
  }

  // Un cuadradito del mapa: los ejercicios de un tema en un año concreto
  function vistaTemaAnio(a, t, anio) {
    const items = todosEjercicios(a).filter((x) => x.ex.anio === anio && enTema(a, x.ej, t))
      .sort((x, y) => (x.ex.tipo === "ordinaria" ? 0 : 1) - (y.ex.tipo === "ordinaria" ? 0 : 1));
    $main.innerHTML = `
      ${cabTema(a, t)}
      ${chipsAnios(a, t, anio)}
      <p class="nota">${items.length ? `${items.length} ${items.length === 1 ? "ejercicio" : "ejercicios"} de este tema en ${anio}.` : `Este tema no cayó en ${anio}.`}</p>
      <div class="lista-ej" id="lista">${items.map((x) => tarjetaEjercicio(a, x, true, items.length <= 2)).join("")}</div>`;
    activarMarcas($main);
  }

  function vistaPracticar(a, que) {
    const d = ASIG[a];
    let pool = todosEjercicios(a);
    let nombre = "Todos los temas";
    if (que !== "todo") {
      if (d.bloques[que]) { pool = pool.filter((x) => enTema(a, x.ej, que)); nombre = d.bloques[que][0]; }
      else { pool = pool.filter((x) => (x.ej.temas || []).includes(que)); nombre = nombreTema(a, que); }
    }
    const sinDominar = pool.filter((x) => progreso[x.clave] !== "hecho");
    const base = sinDominar.length >= 5 ? sinDominar : pool;
    const tanda = () => base.slice().sort(() => Math.random() - 0.5).slice(0, 5);
    const pintar = () => {
      const t = tanda();
      document.getElementById("lista").innerHTML = t.length ? t.map((x) => tarjetaEjercicio(a, x, true)).join("") : `<p class="vacio-msg">No hay ejercicios de este tema todavía.</p>`;
      activarMarcas(document.getElementById("lista"));
      window.scrollTo({ top: 0 });
    };
    $main.innerHTML = `
      ${cabAsig(a, "practicar")}
      <div class="barra">
        <h2 class="panel-h">${icono("azar")}${esc(nombre)}</h2>
        <span class="nota">5 al azar entre ${pool.length}${sinDominar.length >= 5 ? ", primero los que no has marcado como sabidos" : ""}</span>
        <button type="button" class="b-icono lleno" id="nueva">${icono("azar")}<span>Otra tanda</span></button>
        ${botonAbrirTodo()}
      </div>
      <div class="filtro filtro-bloques">${["todo", ...Object.keys(d.bloques)].map((b) => `<a class="chip-anio${b === que ? " activa" : ""}" href="${B}/${a}/practicar/${b}">${b === "todo" ? "Todo" : esc(d.bloques[b][0])}</a>`).join("")}</div>
      <div class="lista-ej" id="lista"></div>`;
    document.getElementById("nueva").addEventListener("click", pintar);
    pintar();
  }

  const UMU = { "matematicas-ii": "matematicas-ii", quimica: "quimica", "historia-filosofia": "historia-de-la-filosofia", "historia-espana": "historia-de-espana", lengua: "lengua-castellana-y-literatura-ii", ingles: "ingles", biologia: "biologia" };
  function vistaAviso() {
    $main.innerHTML = `
      <div class="aviso-legal">
        <h1>Aviso y fuentes</h1>
        <p>Caerá es una web personal de estudio. No es oficial y no está vinculada a la Universidad de Murcia ni a ninguna otra universidad o consejería.</p>
        <p>Los enunciados proceden de los exámenes de la Prueba de Acceso a la Universidad publicados por la Universidad de Murcia en su web, en las páginas «Exámenes de convocatorias anteriores» de cada materia. Cada ejercicio enlaza al PDF oficial del que se ha copiado, que es la versión que manda si hay alguna diferencia.</p>
        <p>La clasificación por temas y el mapa de lo que ha caído cada año son trabajo propio. Las soluciones que se añadan más adelante también serán propias; los criterios oficiales de corrección se consultan en el PDF de la UMU.</p>
        <p>Si eres titular de algún contenido y quieres que se retire o se cambie la forma de citarlo, escríbenos y se hará de inmediato.</p>
        <h2 style="margin-top:2rem">Dónde están los originales</h2>
        <ul>
          ${Object.entries(UMU).map(([a, s]) => `<li><a href="https://www.um.es/web/estudios/acceso/estudiantes-bachillerato-y-ciclos-formativos/materias-y-coordinadores/${s}/examenes-anteriores" target="_blank" rel="noopener">${esc(ASIG[a] ? ASIG[a].nombre : a)}: exámenes anteriores (UMU)</a></li>`).join("")}
        </ul>
        <p>Cuando un ejercicio parte de un texto de prensa, literario o una traducción con derechos de autor, aquí solo se cita su referencia y se remite al PDF oficial. Se copian enteros únicamente los documentos oficiales y los textos de dominio público.</p>
        <p>Tu progreso («Lo sé hacer», «Repasar») se guarda solo en este navegador. No se envía a ningún sitio.</p>
      </div>`;
  }

  function vistaNoEncontrado() {
    $main.innerHTML = `<h1>No encuentro esa página</h1><p class="nota">Puede que el enlace esté mal escrito. <a href="#/">Volver a la portada</a></p>`;
  }

  /* ---------- Cómo es la PAU (comprobado en el BOE y en la web de la UM, 29/11/2026) ---------- */
  const BOE_PAU = "https://www.boe.es/buscar/act.php?id=BOE-A-2024-11858";
  const UM_PAU = "https://www.um.es/web/estudios/acceso/estudiantes-bachillerato-y-ciclos-formativos";
  const UM_POND = "https://www.um.es/web/estudios/utilidades/ponderaciones";
  const art = (n) => `<a class="fuente-art" href="${BOE_PAU}" target="_blank" rel="noopener">RD 534/2024, art. ${n}</a>`;
  function vistaPAU() {
    $main.innerHTML = `
      <div class="pau-info">
        <p class="miga"><a href="${B}">${icono("casa")}PAU Región de Murcia</a></p>
        <h1>Cómo es la PAU</h1>
        <p class="entradilla">La prueba de acceso a la universidad (antes EBAU) tiene dos partes: una <strong>obligatoria</strong>, que da la nota de acceso, y otra <strong>voluntaria</strong>, para subir nota según la carrera. En Murcia la organiza la Universidad de Murcia.</p>
        <p><a class="b-icono b-prim" href="${B}/calculadora">${icono("analisis")}<span>Calcula tu nota con la calculadora</span></a></p>

        <div class="pau-fases">
          <section class="pau-fase">
            <h2>${icono("diana")}1. Fase de acceso <small>obligatoria</small></h2>
            <p>Cuatro exámenes ${art("12.1")}:</p>
            <ol>
              <li>Lengua Castellana y Literatura II.</li>
              <li>Historia de España <strong>o</strong> Historia de la Filosofía, a elegir.</li>
              <li>Lengua Extranjera II: inglés, francés, alemán, italiano o portugués.</li>
              <li>La materia obligatoria de tu modalidad ${art("12.2")}: Matemáticas II o Matemáticas Aplicadas a las CCSS II (Ciencias y Tecnología); Latín II o Matemáticas Aplicadas a las CCSS II (Humanidades y CCSS); Ciencias Generales (General); Dibujo Artístico II, Análisis Musical II o Artes Escénicas II (Artes).</li>
            </ol>
            <ul class="pau-datos">
              <li>Cada examen dura <strong>90 minutos</strong>, con al menos 30 minutos de descanso entre uno y otro ${art("13.4")}.</li>
              <li>Cada examen se puntúa de 0 a 10 con dos decimales. La nota de esta fase es la media de los cuatro y tiene que ser <strong>4 o más</strong> ${art("14")}.</li>
            </ul>
          </section>
          <section class="pau-fase">
            <h2>${icono("estrella")}2. Fase de admisión <small>voluntaria, para subir nota</small></h2>
            <ul class="pau-datos">
              <li>Puedes examinarte de <strong>hasta tres materias</strong> de 2.º de Bachillerato distintas de las de la fase de acceso, y además de una segunda lengua extranjera ${art("22.1")}.</li>
              <li>Cada carrera da a cada materia un peso de <strong>0,1 o 0,2</strong>. Solo cuenta si sacas <strong>5 o más</strong> en esa materia, y se suman como mucho <strong>las dos que más te suban</strong> (<a class="fuente-art" href="${UM_POND}" target="_blank" rel="noopener">ponderaciones de la UM</a>; ${art("22.3")}).</li>
              <li>En la UM la tabla de pesos incluye también materias de modalidad como Matemáticas II o Latín II, así que la materia de modalidad de la fase de acceso también puede sumar si tu carrera la pondera.</li>
              <li>Estas notas valen el curso siguiente y los dos posteriores ${art("22.5")}.</li>
            </ul>
          </section>
        </div>

        <section class="pau-formula">
          <h2>${icono("analisis")}Cómo se calcula la nota</h2>
          <div class="formula-caja">
            <p><b>Nota de acceso</b> = 60 % de la media de Bachillerato + 40 % de la nota de la fase de acceso</p>
            <p class="nota">Hay que llegar a <strong>5</strong> para aprobar. No caduca, y si repites la prueba para subir nota se queda la más alta ${art("15 y 16")}.</p>
          </div>
          <div class="formula-caja">
            <p><b>Nota de admisión</b> = nota de acceso + (nota materia A × 0,1 o 0,2) + (nota materia B × 0,1 o 0,2)</p>
            <p class="nota">Como máximo, 10 + 2 + 2 = <strong>14</strong>. Es la nota con la que se reparten las plazas de cada carrera.</p>
          </div>
        </section>

        <section class="pau-formula">
          <h2>${icono("examen")}Cómo son los exámenes</h2>
          <ul class="pau-datos">
            <li>Tienen <strong>diseño competencial</strong>: preguntas con situaciones y contextos reales ${art("13.1")}.</li>
            <li>Al menos el <strong>70 %</strong> de la nota de cada examen sale de preguntas de respuesta abierta o semiabierta, no de tipo test ${art("13.6")}.</li>
            <li>En las preguntas en las que hay que escribir un texto, al menos el <strong>10 %</strong> de la nota es por coherencia, cohesión, gramática y ortografía ${art("13.10")}.</li>
            <li>Hay dos convocatorias cada año: ordinaria y extraordinaria ${art("16.1")}.</li>
          </ul>
        </section>

        <section class="pau-formula">
          <h2>${icono("reloj")}Fechas de la PAU 2027 en la Universidad de Murcia</h2>
          <table class="tabla-fechas">
            <thead><tr><th></th><th>Ordinaria (junio)</th><th>Extraordinaria (julio)</th></tr></thead>
            <tbody>
              <tr><th>Exámenes</th><td>1, 2 y 3 de junio</td><td>29 y 30 de junio y 1 de julio</td></tr>
              <tr><th>Notas</th><td>8 de junio, 13:00 h</td><td>6 de julio, 15:00 h</td></tr>
              <tr><th>Pedir revisión</th><td>del 8 al 11 de junio</td><td>del 6 al 9 de julio</td></tr>
            </tbody>
          </table>
          <p class="nota">Tal como aparecen en el calendario «PAU 2027» de la <a href="${UM_PAU}" target="_blank" rel="noopener">web de la UM</a>. Confírmalas allí antes de la matrícula, porque pueden cambiar.</p>
        </section>

        <p class="nota fuentes">Fuentes: <a href="${BOE_PAU}" target="_blank" rel="noopener">Real Decreto 534/2024 (texto consolidado, BOE)</a>, <a href="${UM_PAU}" target="_blank" rel="noopener">página de la PAU de la UM</a> y <a href="${UM_POND}" target="_blank" rel="noopener">ponderaciones PAU 2027 de la UM</a>. Comprobado el 29 de noviembre de 2026.</p>
      </div>`;
  }

  /* ---------- Calculadora de notas ---------- */
  const IDIOMAS = ["Inglés", "Francés", "Alemán", "Italiano", "Portugués"];
  const MODALIDAD = ["Matemáticas II", "Matemáticas Aplicadas a las CCSS II", "Latín II", "Ciencias Generales", "Dibujo Artístico II", "Análisis Musical II", "Artes Escénicas II"];
  const CLAVE_CALC = "caera-calculadora";
  function vistaCalculadora() {
    $main.innerHTML = `<p class="nota">Cargando…</p>`;
    if (!window.PONDERACIONES) {
      const sc = document.createElement("script"); sc.src = `data/ponderaciones.js?v=${window.VERSION_DATOS || 1}`;
      sc.onload = () => { if (location.hash.endsWith("/calculadora")) vistaCalculadora(); };
      sc.onerror = () => { $main.innerHTML = `<p class="vacio-msg">No se han podido cargar las ponderaciones.</p>`; };
      document.head.appendChild(sc); return;
    }
    const P = window.PONDERACIONES;
    const grados = P.ramas.flatMap((r) => r.grados.map((g) => ({ ...g, rama: r.rama })));
    const optMaterias = P.materias.filter((m) => m !== "Segunda lengua extranjera");
    let E = {}; try { E = JSON.parse(localStorage.getItem(CLAVE_CALC) || "{}"); } catch (e) { E = {}; }
    const v = (k, d = "") => esc(E[k] ?? d);
    const sel = (id, ops, val, vacio) => `<select id="${id}">${vacio ? `<option value="">${vacio}</option>` : ""}${ops.map((o) => `<option${o === val ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
    const nota = (id) => `<input type="number" id="${id}" min="0" max="10" step="0.01" inputmode="decimal" placeholder="0–10" value="${v(id)}">`;
    const n3 = (x) => x.toFixed(3).replace(".", ",");
    $main.innerHTML = `
      <div class="calc">
        <p class="miga"><a href="${B}">${icono("casa")}PAU Región de Murcia</a> · <a href="${B}/pau">Cómo es la PAU</a></p>
        <h1>Calculadora de notas</h1>
        <p class="entradilla">Pon tus notas (reales o las que esperas) y te dice tu nota de acceso y tu nota de admisión en cada carrera de la Universidad de Murcia, con las ponderaciones oficiales de la PAU 2027.</p>
        <div class="calc-rejilla">
          <div class="calc-datos">
            <section class="calc-paso">
              <h2><span class="calc-n">1</span>Bachillerato <small>cuenta el 60 %</small></h2>
              <label class="calc-fila"><span>Nota media de 1.º y 2.º de Bachillerato (sin Religión)</span>${nota("nmb")}</label>
            </section>
            <section class="calc-paso">
              <h2><span class="calc-n">2</span>Fase de acceso <small>obligatoria · cuenta el 40 %</small></h2>
              <label class="calc-fila"><span>Lengua Castellana y Literatura II</span>${nota("lengua")}</label>
              <label class="calc-fila"><span>Lengua Extranjera II: ${sel("idioma", IDIOMAS, E.idioma || "Inglés")}</span>${nota("extranjera")}</label>
              <label class="calc-fila"><span>${sel("historia", ["Historia de España", "Historia de la Filosofía"], E.historia || "Historia de España")}</span>${nota("hist")}</label>
              <label class="calc-fila"><span>Materia de modalidad: ${sel("modalidad", MODALIDAD, E.modalidad || "Matemáticas II")}</span>${nota("mod")}</label>
            </section>
            <section class="calc-paso">
              <h2><span class="calc-n">3</span>Fase de admisión <small>voluntaria · para subir nota</small></h2>
              <p class="nota">Hasta tres materias más y, si quieres, una segunda lengua extranjera.</p>
              ${[1, 2, 3].map((i) => `<label class="calc-fila"><span>Optativa ${i}: ${sel("om" + i, optMaterias, E["om" + i] || "", "— elige materia —")}</span>${nota("on" + i)}</label>`).join("")}
              <label class="calc-fila"><span>Segunda lengua extranjera</span>${nota("l2")}</label>
            </section>
            <section class="calc-paso">
              <h2><span class="calc-n">4</span>Carrera</h2>
              <label class="calc-fila calc-grado"><span>Grado de la Universidad de Murcia</span><select id="grado">${P.ramas.map((r) => `<optgroup label="${esc(r.rama)}">${r.grados.map((g) => `<option${g.nombre === E.grado ? " selected" : ""}>${esc(g.nombre)}</option>`).join("")}</optgroup>`).join("")}</select></label>
            </section>
            <button type="button" class="b-mini" id="calc-borrar">${icono("repasar")}Borrar mis notas</button>
          </div>
          <div class="calc-resultado" id="calc-res" aria-live="polite"></div>
        </div>
        <details class="calc-todos" id="calc-todos"><summary>${icono("sig", "chev")}Tu nota de admisión en todas las carreras de la UM</summary><div id="calc-lista"></div></details>
        <p class="nota fuentes">Cálculo según el <a href="${BOE_PAU}" target="_blank" rel="noopener">Real Decreto 534/2024</a> (arts. 14, 15 y 22) y la <a href="${esc(P.fuente)}" target="_blank" rel="noopener">tabla de ponderaciones PAU 2027 de la Universidad de Murcia</a>. Es una ayuda orientativa: la nota oficial es la que publica la UM. Tus notas se guardan solo en este navegador.</p>
      </div>`;
    const $ = (id) => document.getElementById(id);
    const num = (id) => { const x = parseFloat(String($(id).value).replace(",", ".")); return isNaN(x) ? null : Math.max(0, Math.min(10, x)); };
    const pesosDe = (g) => grados.find((x) => x.nombre === g) || grados[0];
    function calcular() {
      // guardar
      ["nmb", "lengua", "extranjera", "hist", "mod", "on1", "on2", "on3", "l2", "idioma", "historia", "modalidad", "om1", "om2", "om3", "grado"].forEach((k) => (E[k] = $(k).value));
      try { localStorage.setItem(CLAVE_CALC, JSON.stringify(E)); } catch (e) {}
      const nmb = num("nmb"), fa = ["lengua", "extranjera", "hist", "mod"].map(num);
      const faCompleta = fa.every((x) => x != null);
      const mediaFA = faCompleta ? Math.round(fa.reduce((s, x) => s + x, 0) / 4 * 1000) / 1000 : null;
      const acceso = nmb != null && mediaFA != null ? Math.round((0.6 * nmb + 0.4 * mediaFA) * 1000) / 1000 : null;
      // materias que pueden ponderar: la de modalidad, las optativas y la segunda lengua
      const cand = [];
      if (num("mod") != null) cand.push([$("modalidad").value, num("mod"), "fase de acceso"]);
      [1, 2, 3].forEach((i) => { if ($("om" + i).value && num("on" + i) != null) cand.push([$("om" + i).value, num("on" + i), "optativa " + i]); });
      if (num("l2") != null) cand.push(["Segunda lengua extranjera", num("l2"), "segunda lengua"]);
      const repetidas = cand.map((c) => c[0]).filter((m, i, a) => a.indexOf(m) !== i);
      const admision = (g) => {
        const filas = cand.map(([m, n, origen]) => { const w = g.pesos[m] || 0; return { m, n, origen, w, aporta: n >= 5 && w ? n * w : 0, motivo: !w ? "no pondera en este grado" : n < 5 ? "menos de 5: no cuenta" : "" }; });
        // dos materias distintas que más suban
        const usadas = new Set(); const mejores = filas.filter((f) => f.aporta > 0).sort((x, y) => y.aporta - x.aporta).filter((f) => !usadas.has(f.m) && usadas.add(f.m)).slice(0, 2);
        mejores.forEach((f) => (f.cuenta = true));
        const suma = mejores.reduce((s, f) => s + f.aporta, 0);
        return { filas, suma, total: acceso != null ? Math.round((acceso + suma) * 1000) / 1000 : null };
      };
      const g = pesosDe($("grado").value), A = admision(g);
      const aviso = [];
      if (mediaFA != null && mediaFA < 4) aviso.push(`La media de la fase de acceso es ${n3(mediaFA)}: hace falta un 4 como mínimo para que cuente.`);
      if (acceso != null && acceso < 5) aviso.push(`La nota de acceso es ${n3(acceso)}: hace falta un 5 para aprobar la PAU.`);
      if (repetidas.length) aviso.push(`Has puesto dos veces ${esc(repetidas[0])}: solo cuenta una vez.`);
      const ok = acceso != null && acceso >= 5 && mediaFA >= 4;
      $("calc-res").innerHTML = `
        <div class="calc-total">
          <div><span>Nota de acceso</span><b>${acceso != null ? n3(acceso) : "—"}</b><small>${nmb != null && mediaFA != null ? `60 % de ${n3(nmb)} + 40 % de ${n3(mediaFA)}` : "Rellena Bachillerato y los cuatro exámenes de la fase de acceso"}</small></div>
          <div class="calc-adm"><span>Nota de admisión en ${esc(g.nombre)}</span><b>${A.total != null && ok ? n3(A.total) : "—"}</b><small>sobre 14 · acceso + ${n3(A.suma)} de ponderaciones</small></div>
        </div>
        ${aviso.length ? `<div class="calc-aviso">${icono("info")}<div>${aviso.map((x) => `<p>${x}</p>`).join("")}</div></div>` : ""}
        <h3 class="grupo">Qué te sube en ${esc(g.nombre)}</h3>
        ${A.filas.length ? `<table class="calc-tabla"><thead><tr><th>Materia</th><th>Nota</th><th>Peso</th><th>Suma</th></tr></thead><tbody>
          ${A.filas.map((f) => `<tr class="${f.cuenta ? "cuenta" : ""}"><td>${esc(f.m)}<small>${esc(f.origen)}${f.motivo ? " · " + f.motivo : f.cuenta ? " · cuenta" : " · no entra entre las dos mejores"}</small></td><td>${n3(f.n).replace(/0$/, "")}</td><td>${f.w ? String(f.w).replace(".", ",") : "—"}</td><td>${f.aporta ? "+" + n3(f.aporta) : "0"}</td></tr>`).join("")}
        </tbody></table>` : `<p class="nota">Pon la nota de la materia de modalidad o de alguna optativa para ver lo que suma.</p>`}
        <p class="nota">Materias que pesan 0,2 en ${esc(g.nombre)}: ${Object.entries(g.pesos).filter(([, w]) => w === 0.2).map(([m]) => esc(m)).join(", ") || "ninguna"}.</p>`;
      // todas las carreras
      const lista = grados.map((x) => ({ x, t: admision(x).total })).sort((p, q) => (q.t ?? 0) - (p.t ?? 0));
      $("calc-lista").innerHTML = ok ? `<ol class="calc-lista">${lista.map(({ x, t }) => `<li><span>${esc(x.nombre)}<small>${esc(x.rama)}</small></span><b>${n3(t)}</b></li>`).join("")}</ol>` : `<p class="nota">Completa la fase de acceso para ver la lista.</p>`;
    }
    $main.querySelectorAll(".calc input, .calc select").forEach((el) => el.addEventListener("input", calcular));
    $("calc-borrar").addEventListener("click", () => { localStorage.removeItem(CLAVE_CALC); E = {}; vistaCalculadora(); });
    calcular();
  }

  /* ---------- rutas ---------- */
  const CORTO = { "matematicas-ii": "Matemáticas II", quimica: "Química", "historia-filosofia": "Filosofía", "historia-espana": "Historia", lengua: "Lengua", ingles: "Inglés", biologia: "Biología" };
  function pintarRail() {
    const rail = document.querySelector(".rail-asig"); if (!rail) return;
    rail.innerHTML = Object.keys(ASIG).map((a) => { const s = stats(a);
      return `<a href="${B}/${a}" data-asig="${a}" title="${esc(ASIG[a].nombre)}">${icono(a)}<span class="r-nom">${esc(CORTO[a] || ASIG[a].nombre)}</span><span class="r-bar" title="Resueltos ${s.resueltos}/${s.ejercicios}"><i style="width:${(100 * s.resueltos / Math.max(1, s.ejercicios)).toFixed(0)}%"></i></span></a>`; }).join("")
      + `<span class="r-sep" aria-hidden="true"></span><a href="${B}/pau" data-asig="pau" title="Cómo es la PAU">${icono("info")}<span class="r-nom">Cómo es la PAU</span></a><a href="${B}/calculadora" data-asig="calculadora" title="Calculadora de notas">${icono("analisis")}<span class="r-nom">Calculadora</span></a>`;
    const actual = (location.hash.split("/")[2] || "");
    rail.querySelectorAll("a").forEach((x) => x.classList.toggle("activa", x.dataset.asig === actual));
  }
  pintarRail();

  function vistaProximamente(s) {
    const c = COMUNIDADES.find((x) => x[0] === s);
    $main.innerHTML = `<p class="miga"><a href="#/">Todas las comunidades</a></p><h1>PAU ${esc(c[1])}</h1>
      <p class="vacio-msg">Los exámenes de ${esc(c[1])} todavía no están cargados. De momento está completa la Región de Murcia.</p>`;
  }

  function ruta() {
    let partes = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    // Enlaces antiguos sin comunidad (#/quimica/...) se llevan a Murcia
    if (partes[0] && ASIG[partes[0]]) { location.replace(B + "/" + partes.join("/")); return; }
    const com = partes[0];
    const otra = com && com !== COM && COMUNIDADES.some((x) => x[0] === com);
    if (com === COM) partes = partes.slice(1);
    const [a, p1, p2, p3] = com === COM ? partes : [];
    document.body.classList.toggle("con-rail", com === COM);
    document.querySelectorAll(".rail-asig a").forEach((x) => x.classList.toggle("activa", x.dataset.asig === a));
    if (!com) vistaInicio();
    else if (com === "aviso") vistaAviso();
    else if (otra) vistaProximamente(com);
    else if (com !== COM) vistaNoEncontrado();
    else if (!a) vistaPortada();
    else if (a === "pau") vistaPAU();
    else if (a === "calculadora") vistaCalculadora();
    else if (!ASIG[a]) vistaNoEncontrado();
    else if (!p1) vistaAsignatura(a);
    else if (p1 === "analisis") vistaAnalisis(a);
    else if (p1 === "imprescindibles") vistaImprescindibles(a);
    else if (p1 === "tema" && p2) vistaTema(a, p2, p3);
    else if (p1 === "practicar" && p2) vistaPracticar(a, p2);
    else vistaExamen(a, p1, p2);
    const t = $main.querySelector(".cab-examen h2, .cab-tema h2") || $main.querySelector("h1");
    document.title = !com ? `${MARCA} · Exámenes de la PAU por temas`
      : com === COM && !a ? `${MARCA} · Exámenes de la PAU de Murcia por temas (2013–2026)`
      : `${t ? t.textContent.trim().replace(/\s+/g, " ") + ($main.querySelector(".cab-examen") && a ? " · " + (CORTO[a] || "") : "") + " · " : ""}PAU Murcia · ${MARCA}`;
    window.scrollTo(0, 0);
    if (com) $main.focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", ruta);
  ruta();
})();
