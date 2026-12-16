(function () {
'use strict';
var D = window.DICCIONARIO;
if (!D) {
  document.body.innerHTML = '<p class="error">No se ha cargado datos.js. Generalo con mods/megamod/tools/genera_diccionario.py.</p>';
  return;
}
function $(s) { return document.querySelector(s); }
function esc(t) {
  return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function norm(t) { return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
function num(x, d) {
  if (x == null || x === '') return '';
  if (typeof x !== 'number') return String(x);
  return x.toLocaleString('es-ES', { minimumFractionDigits: d || 0, maximumFractionDigits: d == null ? 2 : d });
}
var TIPOS = { enemigo: 'Enemigo', jefe: 'Jefe', vehiculo: 'Vehículo', torreta: 'Torreta' };
var ESTADOS = { base: 'Base de Duke', enganchado: 'Enganchado', 'sin enganchar': 'Sin enganchar',
                analizado: 'Analizado', 'sin copia': 'Sin copia' };
var SIMB = { enemigo: 'pend-ser', jefe: 'pend-ser', vehiculo: 'pend-vehiculo', torreta: 'pend-torreta' };
var VB = { 'pend-ser': [70, 180], 'pend-vehiculo': [230, 100], 'pend-torreta': [100, 110] };
var DUKE_ASP = 70 / 180;
var fichas = D.fichas;
var ordenJuego = Object.keys(D.universos);
fichas.forEach(function (f, i) {
  f._i = i;
  f._u = ordenJuego.indexOf(f.universo);
  f._busca = norm([f.nombre, f.juego, f.id, f.actores.map(function (a) { return a.n; }).join(' ')].join(' '));
  var v = f.stats.filter(function (s) { return s.k === 'Vida'; })[0];
  f._vida = v ? v : null;
  f._vidaNum = v && !isNaN(parseFloat(v.v)) ? parseFloat(v.v) : -1;
});
function claseEstado(e) { return 'e-' + String(e).replace(/\s+/g, '-'); }
function textoTam(f) {
  if (!f.alto) return 'Tamaño sin medir';
  return num(f.alto.m, 2) + ' m · ' + num(f.alto.veces, 2) + ' × Duke';
}
function titulo(d, extra) {   // tooltip con el origen de un dato
  if (!d || !d.o) return '';
  return ' title="' + esc('Fuente: ' + d.o + (d.n ? ' (' + d.n + ')' : '') + (extra || '')) + '"';
}
function origen(d) { return d && d.o ? '<span class="o">' + esc(d.o) + (d.n ? ' · ' + esc(d.n) : '') + '</span>' : ''; }

// ---------------------------------------------------------------- la figura: el enemigo junto a Duke, a la misma escala
function paso(maxm) {
  var pasos = [0.25, 0.5, 1, 2, 5, 10, 20, 50, 100, 200];
  for (var i = 0; i < pasos.length; i++) if (maxm / pasos[i] <= 8) return pasos[i];
  return 500;
}
function figura(f, W, H, grande) {
  // Duke al lado SOLO si se marca la casilla (2026-12-16, el usuario: "oculta la figura de duke")
  var conDuke = !!(document.getElementById('ver-duke') || {}).checked && !f.escala_dudosa;   // a escala o nada
  var duke = D.duke.m, dukeAsp = conDuke ? DUKE_ASP : 0;
  var alto = f.alto ? f.alto.m : null;
  var simb = SIMB[f.tipo] || 'pend-ser';
  var asp = f.imagen ? (f.imagen_aspecto || VB[simb][0] / VB[simb][1]) : VB[simb][0] / VB[simb][1];
  var sup = grande ? 34 : 10, inf = grande ? 26 : 8, regla = grande ? 58 : 0, hueco = grande ? 30 : 8;
  var eM = alto || duke;
  var maxm = (conDuke ? Math.max(duke, eM) : eM) * (grande ? 1.1 : 1.04);
  var k = (H - sup - inf) / maxm;                    // pixeles por metro (la MISMA para los dos)
  if (!conDuke) hueco = 0;
  var kAncho = (W - regla - 2 * (grande ? 30 : 8) - 6) / (eM * asp + duke * dukeAsp);
  if (kAncho < k) k = kAncho;                        // si no cabe a lo ancho, se encoge TODO (la escala sigue igual)
  var Hv = grande ? Math.min(H, Math.ceil(sup + inf + maxm * k)) : H;   // si manda el ancho, sin el hueco de arriba
  var suelo = H - inf;
  var eH = eM * k, eW = eH * asp, dH = duke * k, dW = dH * dukeAsp;
  var total = eW + hueco + dW;
  var x0 = grande ? regla + hueco + Math.max(0, (W - regla - hueco - total) / 2) : Math.max(0, (W - total) / 2);
  var xE = x0, xD = x0 + eW + hueco;
  var s = ['<svg class="figura" viewBox="0 ' + (H - Hv) + ' ' + W + ' ' + Hv + '" width="' + W + '" height="' + Hv + '" role="img" aria-label="' +
           esc(f.nombre + ': ' + textoTam(f) + '; Duke 1,80 m') + '">'];
  if (grande) {
    var p = paso(maxm), xr = regla - 8;
    s.push('<line class="regla" x1="' + xr + '" y1="' + suelo + '" x2="' + xr + '" y2="' + (suelo - maxm * k).toFixed(1) + '"/>');
    for (var v = 0; v <= maxm + 1e-9; v += p) {
      var y = (suelo - v * k).toFixed(1);
      s.push('<line class="regla" x1="' + (xr - 6) + '" y1="' + y + '" x2="' + xr + '" y2="' + y + '"/>');
      s.push('<text class="regla-txt" x="' + (xr - 9) + '" y="' + (+y + 4) + '" text-anchor="end">' + (v === 0 ? '0' : num(v)) + ' m</text>');
    }
  }
  s.push('<line class="suelo" x1="' + (grande ? regla - 14 : 0) + '" y1="' + suelo + '" x2="' + W + '" y2="' + suelo + '"/>');
  if (grande) {   // cotas de los dos altos
    var yE = (suelo - eH).toFixed(1), yD = (suelo - dH).toFixed(1);
    if (conDuke) s.push('<line class="cota" x1="' + (regla - 8) + '" y1="' + yD + '" x2="' + (xD + dW + 4).toFixed(1) + '" y2="' + yD + '"/>');
    if (alto) s.push('<line class="cota" x1="' + (regla - 8) + '" y1="' + yE + '" x2="' + (xE + eW + 4).toFixed(1) + '" y2="' + yE + '"/>');
  }
  var yTop = suelo - eH;
  if (f.imagen) {
    s.push('<image class="foto" href="' + esc(f.imagen) + '" x="' + xE.toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + eW.toFixed(1) +
           '" height="' + eH.toFixed(1) + '" preserveAspectRatio="xMidYMax meet"/>');
  } else {
    s.push('<use class="pend' + (alto ? '' : ' sin-medir') + '" href="#' + simb + '" x="' + xE.toFixed(1) + '" y="' + yTop.toFixed(1) +
           '" width="' + eW.toFixed(1) + '" height="' + eH.toFixed(1) + '"/>');
    if (grande && eH > 70) {
      s.push('<text class="pend-txt" x="' + (xE + eW / 2).toFixed(1) + '" y="' + (suelo + 18) + '" text-anchor="middle">' +
             (alto ? 'FOTO PENDIENTE' : 'SIN MEDIR') + '</text>');
    }
  }
  if (conDuke) s.push('<use class="duke" href="#duke" x="' + xD.toFixed(1) + '" y="' + (suelo - dH).toFixed(1) + '" width="' + dW.toFixed(1) +
         '" height="' + dH.toFixed(1) + '"/>');
  if (grande) {
    var xt = xD + dW / 2, ancla = 'middle';          // que el rotulo no se salga por la derecha
    if (xt + 44 > W) { xt = W - 4; ancla = 'end'; }
    if (conDuke) s.push('<text class="duke-txt" x="' + xt.toFixed(1) + '" y="' + (suelo - dH - 8).toFixed(1) +
           '" text-anchor="' + ancla + '">DUKE 1,80 m</text>');
    if (alto) s.push('<text class="cota-txt" x="' + (xE + eW / 2).toFixed(1) + '" y="' + Math.max(14, suelo - eH - 8).toFixed(1) +
           '" text-anchor="middle">' + num(alto, 2) + ' m</text>');
  }
  s.push('</svg>');
  return s.join('');
}

// ---------------------------------------------------------------- la lista
var filtrados = [];
function tarjeta(f) {
  var vida = f._vida ? '<span' + titulo(f._vida) + '>Vida <b>' + esc(f._vida.v) + '</b></span>'
                     : '<span class="falta">vida sin datos</span>';
  return '<button type="button" class="carpeta" data-i="' + f._i + '" title="Abrir el expediente de ' + esc(f.nombre) + '">' +
    '<span class="pestana">' + esc(corto(f.juego)) + '</span>' +
    figura(f, 118, 132, false) +
    '<span><span class="tipo">' + esc(TIPOS[f.tipo] || f.tipo) + '</span>' +
    '<span class="nombre" style="display:block">' + esc(f.nombre) + '</span>' +
    '<span class="linea" style="display:block">' + vida + '</span>' +
    '<span class="tam" style="display:block"' + (f.alto ? titulo(f.alto) : '') + '>' + esc(textoTam(f)) + '</span>' +
    '<span class="sello ' + claseEstado(f.estado) + '">' + esc(ESTADOS[f.estado] || f.estado) + '</span></span></button>';
}
function corto(j) { return String(j).split(/\s+[(:]/)[0]; }
function pinta() {
  var q = norm($('#busca').value.trim()), ju = $('#f-juego').value, ti = $('#f-tipo').value,
      es = $('#f-estado').value, or = $('#f-orden').value;
  var palabras = q ? q.split(/\s+/) : [];
  filtrados = fichas.filter(function (f) {
    if (ju && f.universo !== ju) return false;
    if (ti && f.tipo !== ti) return false;
    if (es && f.estado !== es) return false;
    for (var i = 0; i < palabras.length; i++) if (f._busca.indexOf(palabras[i]) < 0) return false;
    return true;
  });
  var cmpNombre = function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); };
  if (or === 'nombre') filtrados.sort(cmpNombre);
  else if (or === 'alto') filtrados.sort(function (a, b) { return (b.alto ? b.alto.m : -1) - (a.alto ? a.alto.m : -1) || cmpNombre(a, b); });
  else if (or === 'vida') filtrados.sort(function (a, b) { return b._vidaNum - a._vidaNum || cmpNombre(a, b); });
  else filtrados.sort(function (a, b) { return a._u - b._u || a._i - b._i; });
  var html = [], ultimo = null;
  filtrados.forEach(function (f) {
    if (or === 'juego' && f.universo !== ultimo) {
      ultimo = f.universo;
      var n = filtrados.filter(function (x) { return x.universo === ultimo; }).length;
      html.push('<h2 class="grupo">' + esc(f.juego) + ' <small>' + n + ' · ' + esc(ESTADOS[f.estado] || f.estado) + '</small></h2>');
    }
    html.push(tarjeta(f));
  });
  $('#lista').innerHTML = html.join('') || '<p class="vacio">Ningún enemigo con esos filtros.</p>';
  $('#cuenta').textContent = filtrados.length + ' de ' + fichas.length + ' fichas';
}

// ---------------------------------------------------------------- el expediente
var abierta = null;
function fila(k, html) { return '<dt>' + esc(k) + '</dt><dd>' + html + '</dd>'; }
function valor(d) { return '<span' + titulo(d) + '>' + esc(d.v) + '</span>' + (d.n ? ' <span class="nota-dato">' + esc(d.n) + '</span>' : '') + origen({o: d.o}); }
function parrafos(lista, vacio) {
  if (!lista || !lista.length) return '<p class="falta">' + esc(vacio) + '</p>';
  return lista.map(function (d) {
    return '<p' + titulo(d) + '>' + esc(d.v) + '<span class="de">' + esc(d.n || '') + '</span>' + origen({o: d.o}) + '</p>';
  }).join('');
}
function abre(f) {
  abierta = f;
  var ficha = [];
  var hayVida = f.stats.some(function (s) { return s.k === 'Vida'; });
  if (!hayVida) ficha.push(fila('Vida', '<span class="falta">sin datos</span>'));
  f.stats.forEach(function (s) { ficha.push(fila(s.k, valor(s))); });
  ficha.push(fila('Tamaño', f.alto
    ? '<span' + titulo(f.alto, '; actor ' + f.alto.actor + ', ' + f.alto.z + ' z, ' + f.alto.metodo +
      '; frente al dibujo de Duke ' + num(f.alto.m_duke, 2) + ' m, en escala de mapa (z/5722) ' + num(f.alto.m_mapa, 2) + ' m') + '>' +
      esc(textoTam(f)) + '</span>' + origen(f.alto)
    : '<span class="falta">sin medir</span>'));
  ficha.push(fila('Bando', f.bando ? valor(f.bando) : '<span class="falta">sin datos</span>'));
  ficha.push(fila('Sangre', f.sangre ? valor(f.sangre) : '<span class="falta">sin datos</span>'));
  var atq = f.ataques.length
    ? '<ul class="atq">' + f.ataques.map(function (a) { return '<li' + titulo(a) + '>' + esc(a.v) +
        (a.n ? ' <span class="nota-dato">(' + esc(a.n) + ')</span>' : '') + origen({o: a.o}) + '</li>'; }).join('') + '</ul>'
    : '<span class="falta">sin datos</span>';
  ficha.push(fila('Ataques', atq));
  var actores = f.actores.length
    ? '<div class="actores">' + f.actores.map(function (a) {
        return '<span class="' + (a.codigo ? '' : 'sin') + '" title="' + esc(a.codigo ? 'Su código: ' + a.codigo : 'Sin código en este PC') + '">' + esc(a.n) + '</span>';
      }).join('') + '</div>'
    : '<span class="falta">' + esc(f.sin_actor || 'sin actor propio') + '</span>';
  var doc = '';
  if (f.doc && f.doc.campos.length) {
    doc = '<h3>Datos de su documento</h3><table class="doc"' + titulo({o: f.doc.o}) + '>' +
      f.doc.campos.map(function (c) { return '<tr><th>' + esc(c.k) + '</th><td>' + esc(c.v) + '</td></tr>'; }).join('') +
      '</table>' + origen({o: f.doc.o});
  }
  var fuentes = [f.o];
  [f.stats, f.ataques, f.lore, f.hace, f.contexto].forEach(function (l) { l.forEach(function (d) { if (d.o) fuentes.push(d.o); }); });
  [f.alto, f.bando, f.sangre, f.doc].forEach(function (d) { if (d && d.o) fuentes.push(d.o); });
  fuentes = fuentes.filter(function (x, i) { return fuentes.indexOf(x) === i; });
  var notas = '';
  if (f.nota) notas += '<p' + titulo({o: f.o}) + '>' + esc(f.nota) + '<span class="de">nota del registro de enemigos</span>' + origen({o: f.o}) + '</p>';
  $('#exp-pestana').textContent = f.juego;
  $('#exp-cuerpo').innerHTML =
    '<header class="exp-cab"><span class="num">Expediente ' + esc(f.id) + '</span>' +
      '<h2 id="exp-nombre">' + esc(f.nombre) + '</h2>' +
      '<span class="sellos"><span class="sello tipo">' + esc(TIPOS[f.tipo] || f.tipo) + '</span>' +
      '<span class="sello ' + claseEstado(f.estado) + '">' + esc(ESTADOS[f.estado] || f.estado) + '</span></span></header>' +
    '<div class="exp-grid"><div>' +
      '<div class="marco">' + figura(f, 440, 520, true) + '</div>' +
      '<p class="pie-foto">' + esc(textoTam(f)) +
        '<small>' + (f.imagen ? esc(f.imagen_o || 'foto del juego') : 'Foto del juego pendiente (fase B): silueta neutra a su altura') +
        (f.alto ? ' · medido con ' + esc(f.alto.actor) : '') +
        (f.escala_dudosa ? '<br>sin Duke al lado: tamaño por confirmar (' + esc(f.escala_dudosa) + ')' : '') + '</small></p>' +
    '</div><div>' +
      '<h3>Ficha técnica</h3><dl class="ficha">' + ficha.join('') + fila('Actores', actores) + '</dl>' + doc +
      '<h3>Qué hace</h3><div class="texto">' + parrafos(f.hace, 'Sin descripción de lo que hace todavía.') + '</div>' +
      '<h3>Lore</h3><div class="texto">' + parrafos(f.lore, 'Sin ficha de lore todavía.') + notas + '</div>' +
      (f.contexto.length ? '<h3>Contexto de su facción</h3><div class="texto">' + parrafos(f.contexto, '') + '</div>' : '') +
      (f.sin_actor && f.actores.length ? '<p class="nota-dato">' + esc(f.sin_actor) + '</p>' : '') +
      '<details class="fuentes"><summary>Fuentes de esta ficha</summary><ul>' +
        fuentes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>' +
    '</div></div>';
  $('#expediente').hidden = false;
  document.body.style.overflow = 'hidden';
  if (decodeURIComponent(location.hash.slice(3)) !== f.id) history.replaceState(null, '', '#f=' + encodeURIComponent(f.id));
  $('#exp-cierra').focus();
}
function cierra() {
  $('#expediente').hidden = true;
  document.body.style.overflow = '';
  history.replaceState(null, '', location.pathname + location.search);
  if (abierta) {
    var b = document.querySelector('.carpeta[data-i="' + abierta._i + '"]');
    if (b) b.focus();
  }
  abierta = null;
}
function mueve(d) {
  if (!abierta) return;
  var lista = filtrados.length ? filtrados : fichas;
  var i = lista.indexOf(abierta);
  if (i < 0) return;
  abre(lista[(i + d + lista.length) % lista.length]);
}

// ---------------------------------------------------------------- arranque
(function () {
  var cuenta = {};
  fichas.forEach(function (f) { cuenta[f.universo] = (cuenta[f.universo] || 0) + 1; });
  var sj = $('#f-juego');
  ordenJuego.forEach(function (u) {
    if (!cuenta[u]) return;
    var o = document.createElement('option'); o.value = u; o.textContent = D.universos[u].nombre + ' (' + cuenta[u] + ')';
    sj.appendChild(o);
  });
  var tipos = {}, estados = {};
  fichas.forEach(function (f) { tipos[f.tipo] = (tipos[f.tipo] || 0) + 1; estados[f.estado] = (estados[f.estado] || 0) + 1; });
  Object.keys(TIPOS).forEach(function (t) {
    if (!tipos[t]) return;
    var o = document.createElement('option'); o.value = t; o.textContent = TIPOS[t] + ' (' + tipos[t] + ')'; $('#f-tipo').appendChild(o);
  });
  Object.keys(ESTADOS).forEach(function (e) {
    if (!estados[e]) return;
    var o = document.createElement('option'); o.value = e; o.textContent = ESTADOS[e] + ' (' + estados[e] + ')'; $('#f-estado').appendChild(o);
  });
  var conTam = fichas.filter(function (f) { return f.alto; }).length;
  $('#sub').textContent = fichas.length + ' enemigos distintos de ' + Object.keys(cuenta).length + ' juegos, uno por ficha · ' +
    conTam + ' medidos junto a Duke (1,80 m) · generado el ' + D.generado;
  $('#pie').innerHTML =
    '<p>Una ficha por enemigo del registro de enemigos (mods/megamod/def/enemigos_registro.json): sus posturas, formas y piezas van dentro, nunca sueltas. ' +
    'Lo que no se sabe sale como «sin datos» o «sin medir»: no se inventa. Marca «Ver de dónde sale cada dato» o pasa el ratón por un dato para ver su fichero y línea.</p>' +
    '<p>Tamaño: alto del dibujo medido en partida (' + (D.escala === 'duke'
      ? 'frente al dibujo de Duke, ' + D.duke.dibujo_z + ' z = 1,80 m'
      : 'escala de los mapas, ' + D.duke.z_por_metro + ' z = 1 m') + '). Las fotos del juego montadas llegan en la fase B; hasta entonces, silueta neutra a su altura.</p>';
  ['busca', 'f-juego', 'f-tipo', 'f-estado', 'f-orden'].forEach(function (id) {
    $('#' + id).addEventListener(id === 'busca' ? 'input' : 'change', pinta);
  });
  $('#ver-duke').addEventListener('change', pinta);
  $('#ver-origen').addEventListener('change', function () { document.body.classList.toggle('ver-origen', this.checked); });
  $('#lista').addEventListener('click', function (ev) {
    var b = ev.target.closest('.carpeta');
    if (b) abre(fichas[+b.getAttribute('data-i')]);
  });
  $('#exp-cierra').addEventListener('click', cierra);
  $('#exp-ant').addEventListener('click', function () { mueve(-1); });
  $('#exp-sig').addEventListener('click', function () { mueve(1); });
  $('#expediente').addEventListener('click', function (ev) { if (ev.target === this) cierra(); });
  document.addEventListener('keydown', function (ev) {
    if (!abierta) return;
    if (ev.key === 'Escape') cierra();
    else if (ev.key === 'ArrowLeft') mueve(-1);
    else if (ev.key === 'ArrowRight') mueve(1);
  });
  pinta();
  var m = location.hash.match(/^#f=(.+)$/);
  if (m) {
    var id = decodeURIComponent(m[1]);
    var f = fichas.filter(function (x) { return x.id === id; })[0];
    if (f) abre(f);
  }
})();
})();
