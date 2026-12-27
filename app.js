'use strict';
/* Mi Ritmo. Los registros viven solo en este teléfono (localStorage). */
const CLAVE = 'miritmo.datos';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmt = (n, d = 1) => Number(n).toLocaleString('es-CL', { maximumFractionDigits: d });
const leerNum = v => { const t = String(v ?? '').trim().replace(',', '.'); return t === '' ? null : (/^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN); };
// Pasos: "6.000" se escribe con punto de miles
const leerEntero = v => { const t = String(v ?? '').trim().replace(/[.\s](?=\d{3}(\D|$))/g, ''); return leerNum(t); };

/* ---------- Fechas (siempre hora local) ---------- */
const clave = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const aFecha = k => { const [a, m, d] = k.split('-').map(Number); return new Date(a, m - 1, d, 12); };
const sumar = (k, n) => { const d = aFecha(k); d.setDate(d.getDate() + n); return clave(d); };
const hoyK = () => clave(new Date());
const lunes = k => sumar(k, -((aFecha(k).getDay() + 6) % 7));
const semanaDe = k => Array.from({ length: 7 }, (_, i) => sumar(lunes(k), i));
const entreDias = (a, b) => Math.round((aFecha(b) - aFecha(a)) / 864e5);
const texto = (k, o) => aFecha(k).toLocaleDateString('es-CL', o);
const corta = k => texto(k, { day: 'numeric', month: 'short' });
const mayus = s => s.charAt(0).toUpperCase() + s.slice(1);
const esDia = k => /^\d{4}-\d{2}-\d{2}$/.test(k) && clave(aFecha(k)) === k;

/* ---------- Datos ---------- */
const TIPOS = ['contador', 'numero', 'animo', 'sino'];
const MOMENTOS = { desayuno: 'Desayuno', almuerzo: 'Almuerzo', once: 'Once', cena: 'Cena', colacion: 'Colación' };
const RAPIDO = 15; // minutos que hay para cocinar en un día normal
const CAIDA = { bien: 'Me cayó bien', pesada: 'Me cayó pesada', hinchada: 'Me hinchó' };
const SENTIR = { bien: 'Con energía', normal: 'Normal', cansada: 'Me costó' };
const ANIMOS = ['Muy mal', 'Bajo', 'Normal', 'Bien', 'Muy bien'];

const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const arr = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
const numero = (v, min, max) => typeof v === 'number' && v >= min && v <= max ? v : undefined;
const str = (v, n = 300) => typeof v === 'string' ? v.slice(0, n) : '';

// Completa y limpia los datos, vengan del teléfono o de un respaldo
function ordenar(x) {
  x = obj(x);
  const d = { version: 1, dias: {}, plan: {}, compras: { semana: '', marcados: {}, extras: [] }, ajustes: {} };
  for (const [k, v0] of Object.entries(obj(x.dias))) {
    if (!esDia(k)) continue;
    const v = obj(v0), o = { habitos: {}, comidas: [], ejercicio: [] };
    for (const [h, n] of Object.entries(obj(v.habitos))) if (numero(n, 0, 1e6) !== undefined) o.habitos[h] = n;
    if (v.hinchada === true) o.hinchada = true;
    const p = numero(v.peso, 30, 300), ci = numero(v.cintura, 30, 250), ca = numero(v.cadera, 30, 250);
    if (p) o.peso = p; if (ci) o.cintura = ci; if (ca) o.cadera = ca;
    o.comidas = arr(v.comidas).map(c => ({ id: str(c.id, 40) || nuevoId(), momento: MOMENTOS[c.momento] ? c.momento : 'colacion', texto: str(c.texto), caida: CAIDA[c.caida] ? c.caida : '' }));
    o.ejercicio = arr(v.ejercicio).map(e => ({ id: str(e.id, 40) || nuevoId(), nombre: str(e.nombre, 80), min: numero(e.min, 1, 1440) || 1, sentir: SENTIR[e.sentir] ? e.sentir : '' }));
    d.dias[k] = o;
  }
  const hs = Array.isArray(x.habitos) ? arr(x.habitos) : HABITOS_INICIALES;
  d.habitos = hs.filter(h => TIPOS.includes(h.tipo)).map(h => ({
    id: str(h.id, 40) || nuevoId(), nombre: str(h.nombre, 40) || 'Hábito', tipo: h.tipo, unidad: str(h.unidad, 20),
    meta: numero(h.meta, 0.1, 1e6) || 1, semana: Math.round(numero(h.semana, 1, 7) || 4), oculto: h.oculto === true }));
  for (const [k, v] of Object.entries(obj(x.plan))) if (esDia(k)) {
    const o = {}; for (const m of ['almuerzo', 'cena']) if (RECETAS.some(r => r.id === obj(v)[m])) o[m] = v[m];
    d.plan[k] = o;
  }
  const c = obj(x.compras);
  d.compras.semana = str(c.semana, 10);
  for (const [k, v] of Object.entries(obj(c.marcados))) if (v === true) d.compras.marcados[k] = true;
  d.compras.extras = arr(c.extras).map(e => ({ id: str(e.id, 40) || nuevoId(), texto: str(e.texto, 80), listo: e.listo === true }));
  const a = obj(x.ajustes);
  d.ajustes = { nombre: str(a.nombre, 40), meta: str(a.meta, 140), sinPeso: a.sinPeso === true, sinComidas: a.sinComidas === true, respaldo: esDia(str(a.respaldo)) ? a.respaldo : '',
    nivel: Math.round(numero(a.nivel, 0, CAMINATAS.length - 1) || 0), nivelDesde: esDia(str(a.nivelDesde)) ? a.nivelDesde : '' };
  return d;
}
function cargar() {
  let t = null;
  try { t = localStorage.getItem(CLAVE); return ordenar(t ? JSON.parse(t) : {}); }
  catch (e) { // No se pisa lo que haya: queda una copia aparte
    try { if (t) localStorage.setItem(CLAVE + '.copia-' + Date.now(), t); } catch (_) {}
    return ordenar({});
  }
}
let datos = cargar();
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); return true; }
  catch (e) { avisar('No se pudo guardar. Revisa el espacio del teléfono.'); return false; }
}
const VACIO = { habitos: {}, comidas: [], ejercicio: [] };
const dia = k => datos.dias[k] || VACIO;
const diaW = k => datos.dias[k] ||= { habitos: {}, comidas: [], ejercicio: [] };
const conAlgo = d => d.hinchada || d.peso || d.cintura || d.cadera || d.comidas.length || d.ejercicio.length || Object.values(d.habitos).some(Boolean);
const habitos = () => datos.habitos.filter(h => !h.oculto);
const cumplido = (h, v) => h.tipo === 'animo' || h.tipo === 'sino' ? v > 0 : v >= h.meta;
const receta = id => RECETAS.find(r => r.id === id);

/* ---------- Estado de pantalla ---------- */
const ui = { vista: 'hoy', dia: hoyK(), ultimoHoy: hoyK(), comidas: 'registro', filtro: '', semana: lunes(hoyK()), rango: 90 };

/* ---------- Íconos ---------- */
const TRAZOS = {
  hoy: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
  comidas: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-2-3-5s1.300-6 3-6 3 3 3 6-1 5-3 5Z"/>',
  mover: '<circle cx="13" cy="4.500" r="1.800"/><path d="m7 21 3-6 3 2.500V21M10 15l1-6 4 3h3M11 9l-4 2v3"/>',
  progreso: '<path d="M4 19h16M5 15l4-5 4 3 6-8"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>', izq: '<path d="m15 5-7 7 7 7"/>', der: '<path d="m9 5 7 7-7 7"/>',
  cerrar: '<path d="m6 6 12 12M18 6 6 18"/>', si: '<path d="m5 13 4 4L19 7"/>'
};
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[n]}</svg>`;
const cara = n => { const c = [-3.5, -1.8, 0, 2.2, 4][n - 1]; return `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 9.500v.1M15 9.500v.1M8 ${15 - c / 3}Q12 ${15 + c} 16 ${15 - c / 3}"/></svg>`; };

/* ---------- Mensaje del día ---------- */
function mensaje() {
  const k = ui.dia, d = dia(k), hoy = hoyK(), giro = l => l[Math.abs(entreDias('2026-01-01', k)) % l.length];
  if (d.hinchada) return giro(MENSAJES.hinchada);
  if (d.habitos.animo && d.habitos.animo <= 2) return giro(MENSAJES.animoBajo);
  const hs = habitos();
  if (hs.length && hs.every(h => cumplido(h, d.habitos[h.id] || 0))) return MENSAJES.habitosListos;
  if (k === hoy && !conAlgo(d)) {
    const previos = Object.keys(datos.dias).filter(x => x < hoy && conAlgo(datos.dias[x])).sort();
    if (previos.length && entreDias(previos.at(-1), hoy) > 3) return MENSAJES.volver;
  }
  return giro(MENSAJES.inicio);
}

/* ---------- Vistas ---------- */
const cabecera = (t, extra = '') => `<header class="fila entre"><h1>${t}</h1>${extra}<button class="redondo" data-a="ajustes" aria-label="Ajustes">${ico('ajustes')}</button></header>`;
const pestanas = (accion, actual, ops) => `<div class="pestanas">${ops.map(([v, t]) => `<button data-a="${accion}" data-v="${v}" aria-pressed="${v == actual}">${t}</button>`).join('')}</div>`;
const nombreDia = k => k === hoyK() ? 'Hoy' : k === sumar(hoyK(), -1) ? 'Ayer' : mayus(texto(k, { weekday: 'long' }));
const navDia = () => `<div class="fila entre" style="margin-top:12px"><button class="redondo" data-a="mueveDia" data-v="-1" aria-label="Día anterior">${ico('izq')}</button><p><b>${nombreDia(ui.dia)}</b> <span class="tenue">${texto(ui.dia, { day: 'numeric', month: 'long' })}</span></p><button class="redondo" data-a="mueveDia" data-v="1" aria-label="Día siguiente" ${ui.dia >= hoyK() ? 'disabled' : ''}>${ico('der')}</button></div>`;

function filaHabito(h) {
  const v = dia(ui.dia).habitos[h.id] || 0, ok = cumplido(h, v);
  const nombre = `<h3 class="fila" style="gap:6px">${esc(h.nombre)}${ok ? `<span class="hecho" role="img" aria-label="Listo">${ico('si')}</span>` : ''}</h3>`;
  if (h.tipo === 'animo') return `<div>${nombre}<div class="caras">${ANIMOS.map((a, i) => `<button data-a="animo" data-h="${esc(h.id)}" data-v="${i + 1}" aria-pressed="${v === i + 1}" aria-label="${a}">${cara(i + 1)}</button>`).join('')}</div></div>`;
  if (h.tipo === 'sino') return `<label class="fila"><div class="crece">${nombre}</div><input type="checkbox" data-c="sino" data-h="${esc(h.id)}" ${v ? 'checked' : ''}></label>`;
  const sub = `<p class="tenue num">${fmt(h.meta)} ${esc(h.unidad)} al día</p>`;
  if (h.tipo === 'contador') return `<div class="fila"><div class="crece">${nombre}${sub}</div><div class="contador"><button class="redondo" data-a="cuenta" data-h="${esc(h.id)}" data-v="-1" aria-label="Quitar uno a ${esc(h.nombre)}" ${v ? '' : 'disabled'}>${ico('menos')}</button><b class="num">${fmt(v)}</b><button class="redondo" data-a="cuenta" data-h="${esc(h.id)}" data-v="1" aria-label="Sumar uno a ${esc(h.nombre)}">${ico('mas')}</button></div></div>`;
  return `<label class="fila"><div class="crece">${nombre}${sub}</div><input class="corto num" inputmode="decimal" autocomplete="off" placeholder="—" data-c="numero" data-h="${esc(h.id)}" value="${v ? fmt(v) : ''}"></label>`;
}
const filaComida = c => `<button class="fila" data-a="comida" data-id="${esc(c.id)}"><div class="crece"><h3>${esc(c.texto)}</h3><p class="tenue">${MOMENTOS[c.momento]}${c.caida ? ' · ' + CAIDA[c.caida] : ''}</p></div>${ico('der')}</button>`;
const filaEjercicio = e => `<button class="fila" data-a="movimiento" data-id="${esc(e.id)}"><div class="crece"><h3>${esc(e.nombre)}</h3><p class="tenue">${fmt(e.min, 0)} min${e.sentir ? ' · ' + SENTIR[e.sentir] : ''}</p></div>${ico('der')}</button>`;
const seccion = (t, accion, etiqueta) => `<div class="fila entre" style="margin-top:26px"><h2 style="margin:0">${t}</h2><button class="enlace" data-a="${accion}">${etiqueta}</button></div>`;

function vHoy() {
  const d = dia(ui.dia), a = datos.ajustes, h = new Date().getHours();
  const s = MENSAJES.saludos[h < 5 ? 'noche' : h < 12 ? 'manana' : h < 20 ? 'tarde' : 'noche'];
  const enIphone = /iPhone|iPad/.test(navigator.userAgent), instalada = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const usados = Object.keys(datos.dias).length;
  const sinRespaldo = usados >= 14 && (!a.respaldo || entreDias(a.respaldo, hoyK()) >= 30);
  return cabecera(s + (a.nombre ? ', ' + esc(a.nombre) : '')) +
    `<p class="mensaje">${mensaje()}</p>${a.meta ? `<p class="tenue" style="margin-top:6px">Tu motivo: ${esc(a.meta)}</p>` : ''}` +
    (enIphone && !instalada ? `<div class="nota"><b>Instálala antes de anotar.</b> En Safari, toca Compartir y luego "Agregar a inicio". Lo que anotes aquí no pasa a la app instalada.</div>` : '') +
    (sinRespaldo ? `<div class="nota">Hace un tiempo que no guardas un respaldo. <button class="enlace" data-a="exportar">Guardar ahora</button></div>` : '') +
    navDia() +
    `<h2>Hábitos</h2><div class="lista">${habitos().map(filaHabito).join('')}<label class="fila"><div class="crece"><h3>Estoy hinchada</h3><p class="tenue">Ayuda a entender la balanza</p></div><input type="checkbox" data-c="hinchada" ${d.hinchada ? 'checked' : ''}></label></div>` +
    (a.sinComidas ? '' : seccion('Comidas', 'comida', 'Anotar') + `<div class="lista">${d.comidas.map(filaComida).join('') || `<p class="vacio">${MENSAJES.sinComidas}</p>`}</div>`) +
    seccion('Movimiento', 'movimiento', 'Anotar') + `<div class="lista">${d.ejercicio.map(filaEjercicio).join('') || `<p class="vacio">${MENSAJES.sinMovimiento}</p>`}</div>` +
    (a.sinPeso ? '' : seccion('Peso y medidas', 'medidas', d.peso || d.cintura || d.cadera ? 'Cambiar' : 'Anotar') + `<div class="lista"><p class="vacio">${resumenMedidas(d) || 'Solo si quieres hoy.'}</p></div>`);
}
const resumenMedidas = d => [d.peso && fmt(d.peso) + ' kg', d.cintura && 'cintura ' + fmt(d.cintura) + ' cm', d.cadera && 'cadera ' + fmt(d.cadera) + ' cm'].filter(Boolean).join(' · ');

function vComidas() {
  const t = ui.comidas;
  let c = '';
  if (t === 'registro') {
    const l = dia(ui.dia).comidas;
    c = navDia() + `<div class="lista" style="margin:16px 0">${l.map(filaComida).join('') || `<p class="vacio">${MENSAJES.sinComidas}</p>`}</div><button class="boton ancho" data-a="comida">Anotar comida</button>`;
  } else if (t === 'ideas') {
    const fs = [['', 'Todas'], ['desayuno', 'Desayuno'], ['almuerzo', 'Almuerzo'], ['cena', 'Cena'], ['colacion', 'Colación']];
    c = `<p class="tenue">Todas sin lactosa, para una porción.</p><div class="fichas" style="margin-bottom:16px">${fs.map(([v, n]) => `<button data-a="filtro" data-v="${v}" aria-pressed="${ui.filtro === v}">${n}</button>`).join('')}</div>${[['15 minutos o menos', r => r.min <= RAPIDO], ['Con más tiempo', r => r.min > RAPIDO]].map(([t, si]) => { const l = RECETAS.filter(r => si(r) && (!ui.filtro || r.momento === ui.filtro)); return l.length ? `<h2>${t}</h2><div class="lista">${l.map(r => `<button class="fila" data-a="receta" data-id="${r.id}"><div class="crece"><h3>${r.nombre}</h3><p class="tenue">${MOMENTOS[r.momento]} · ${r.min} min</p></div>${ico('der')}</button>`).join('')}</div>` : ''; }).join('')}`;
  } else if (t === 'semana') {
    const op = (m, v) => `<option value="">Sin planear</option>` + RECETAS.filter(r => r.momento === 'almuerzo' || r.momento === 'cena').sort((x, y) => (y.momento === m) - (x.momento === m) || (x.min > RAPIDO) - (y.min > RAPIDO)).map(r => `<option value="${r.id}" ${v === r.id ? 'selected' : ''}>${r.nombre} (${r.min} min)</option>`).join('');
    c = navSemana() + `<button class="boton sec ancho" style="margin:16px 0" data-a="proponer">Llenar con platos de 15 minutos</button><div class="lista">${semanaDe(ui.semana).map(k => `<div class="dia"><h3>${mayus(texto(k, { weekday: 'long', day: 'numeric' }))}</h3>${['almuerzo', 'cena'].map(m => `<label class="fila"><span>${MOMENTOS[m]}</span><select data-c="plan" data-k="${k}" data-m="${m}">${op(m, obj(datos.plan[k])[m])}</select></label>`).join('')}</div>`).join('')}</div>`;
  } else c = vCompras();
  return cabecera('Comidas') + pestanas('comidasTab', t, [['registro', 'Registro'], ['ideas', 'Ideas'], ['semana', 'Semana'], ['compras', 'Compras']]) + c;
}
const navSemana = () => { const s = semanaDe(ui.semana); return `<div class="fila entre"><button class="redondo" data-a="mueveSemana" data-v="-7" aria-label="Semana anterior">${ico('izq')}</button><b>${corta(s[0])} a ${corta(s[6])}</b><button class="redondo" data-a="mueveSemana" data-v="7" aria-label="Semana siguiente">${ico('der')}</button></div>`; };
function listaCompras() {
  const m = new Map();
  for (const k of semanaDe(ui.semana)) for (const id of Object.values(obj(datos.plan[k]))) for (const [n, c, u, s] of receta(id)?.ing || []) {
    const q = n + '|' + u; const x = m.get(q) || { q, n, u, s, c: 0 }; x.c += c; m.set(q, x);
  }
  return [...m.values()].sort((a, b) => a.n.localeCompare(b.n, 'es'));
}
function vCompras() {
  const l = listaCompras(), marcados = datos.compras.semana === ui.semana ? datos.compras.marcados : {};
  const grupos = ['Verduras y frutas', 'Proteínas', 'Despensa'].map(s => { const g = l.filter(x => x.s === s); return g.length ? `<h2>${s}</h2><div class="lista">${g.map(x => `<label class="compra"><input type="checkbox" data-c="compra" data-q="${esc(x.q)}" ${marcados[x.q] ? 'checked' : ''}><span class="crece">${x.n}</span><span class="tenue num">${fmt(x.c)} ${x.u}</span></label>`).join('')}</div>` : ''; }).join('');
  const ex = datos.compras.extras;
  return navSemana() + (l.length ? grupos : `<p class="vacio">Planea almuerzos o cenas en Semana y aquí aparecen los ingredientes.</p>`) +
    `<h2>Otras cosas</h2>${ex.length ? `<div class="lista">${ex.map(e => `<div class="compra"><input type="checkbox" data-c="extra" data-id="${esc(e.id)}" aria-label="${esc(e.texto)}" ${e.listo ? 'checked' : ''}><span class="crece">${esc(e.texto)}</span><button class="redondo" data-a="quitaExtra" data-id="${esc(e.id)}" aria-label="Quitar ${esc(e.texto)}">${ico('cerrar')}</button></div>`).join('')}</div>` : ''}<form class="fila" data-f="extra" style="margin-top:12px"><input name="texto" maxlength="80" placeholder="Agregar algo" aria-label="Agregar algo a la lista" autocomplete="off"><button class="redondo" aria-label="Agregar">${ico('mas')}</button></form>`;
}

const minutosSemana = k => semanaDe(k).reduce((s, x) => s + dia(x).ejercicio.reduce((a, e) => a + e.min, 0), 0);
// Días de la semana con una caminata que alcanza el nivel elegido
const esCaminata = e => /caminata|camin[eé]|caminar/i.test(e.nombre);
const diasCaminados = (k, min) => semanaDe(k).filter(x => dia(x).ejercicio.filter(esCaminata).reduce((a, e) => a + e.min, 0) >= min).length;
function planCaminata() {
  const a = datos.ajustes, [min, veces] = CAMINATAS[a.nivel], n = diasCaminados(hoyK(), min);
  const sube = n >= veces && a.nivel < CAMINATAS.length - 1 && a.nivelDesde < lunes(hoyK());
  return `<h2>Tu plan de caminatas</h2><div class="panel"><div class="fila entre"><p><b>${min} minutos, ${veces} días</b><br><span class="tenue num">${n >= veces ? 'Semana lista' : `Llevas ${n} de ${veces} esta semana`}</span></p><button class="enlace" data-a="nivel">Cambiar</button></div><div class="barra" style="grid-template-columns:repeat(${veces},1fr)" aria-hidden="true">${Array.from({ length: veces }, (_, i) => `<i class="${i < n ? 'si' : ''}"></i>`).join('')}</div><p class="tenue" style="margin-top:10px">${n >= veces ? MENSAJES.planListo : MENSAJES.planCaminata}</p>${sube ? `<button class="boton sec ancho" style="margin-top:12px" data-a="ponNivel" data-v="${a.nivel + 1}">Subir a ${CAMINATAS[a.nivel + 1].join(' minutos, ')} días</button>` : ''}</div>`;
}
function vMover() {
  const n = minutosSemana(hoyK());
  return cabecera('Movimiento') + `<p class="mensaje">${n ? `Esta semana llevas ${fmt(n, 0)} minutos.` : MENSAJES.sinMovimiento}</p>` +
    planCaminata() + `<div class="panel"><p class="tenue">Toca cuánto caminaste hoy.</p><div class="fichas">${[5, 10, 15, 20, 30].map(m => `<button data-a="caminata" data-v="${m}">${m} min</button>`).join('')}<button data-a="caminata" data-v="">Otro</button></div></div>` +
    `<h2>Si prefieres quedarte en casa</h2><div class="lista">${RUTINAS.map(r => `<button class="fila" data-a="rutina" data-id="${r.id}"><div class="crece"><h3>${r.nombre}</h3><p class="tenue">${r.min} min · ${r.nivel}</p></div>${ico('der')}</button>`).join('')}</div>` +
    `<button class="boton sec ancho" style="margin-top:16px" data-a="movimiento">Anotar otro ejercicio</button>` + navDia() +
    `<div class="lista" style="margin-top:12px">${dia(ui.dia).ejercicio.map(filaEjercicio).join('') || `<p class="vacio">Nada anotado este día.</p>`}</div>`;
}

/* ---------- Progreso ---------- */
function serie() {
  const ks = Object.keys(datos.dias).filter(k => datos.dias[k].peso).sort();
  return ks.map(k => { const desde = sumar(k, -6), v = ks.filter(x => x >= desde && x <= k).map(x => datos.dias[x].peso); return { k, p: datos.dias[k].peso, h: datos.dias[k].hinchada, m: v.reduce((a, b) => a + b, 0) / v.length }; });
}
/* Pistas de hinchazón: compara los días en que comió algo con los días en que no. */
const COMUNES = new Set('con sin del los las una uno unos unas por para que mas muy poco poca plato vaso taza taz pan-molde algo comida casa rico rica media medio plancha horno cocido cocida rapida rapido salteado salteados salteada'.split(' '));
function ingredientesDe(t) {
  const llano = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const r = RECETAS.find(x => llano(x.nombre) === llano(t.trim()));
  const s = llano(r ? r.ing.map(i => i[0]).join(', ') : t)
    .replace(/([a-z]+)(?: natural| fresco)? sin lactosa/g, '$1_sin_lactosa').replace(/\bsin [a-z]+/g, ' ');
  return new Set((s.match(/[a-z_]{3,}/g) || []).map(p => p.includes('_') ? p : p.replace(/([aeiou])s$/, '$1').replace(/([lnr])es$/, '$1')).filter(p => p.length > 2 && !COMUNES.has(p)));
}
function pistas() {
  const ds = Object.values(datos.dias).filter(d => d.comidas.length).map(d => {
    const mal = d.comidas.filter(c => c.caida === 'hinchada');
    // Si marcó qué comida la hinchó, cuentan solo esas; si no, todo lo del día
    const todas = new Set(d.comidas.flatMap(c => [...ingredientesDe(c.texto)]));
    const culpables = mal.length ? new Set(mal.flatMap(c => [...ingredientesDe(c.texto)])) : d.hinchada ? todas : new Set();
    return { todas, culpables, h: mal.length > 0 || !!d.hinchada };
  });
  const total = ds.length, hinchados = ds.filter(d => d.h).length;
  if (total < 10 || hinchados < 3) return { faltan: true, total, hinchados };
  const lista = [...new Set(ds.flatMap(d => [...d.todas]))].map(p => {
    const con = ds.filter(d => d.todas.has(p)), otros = ds.filter(d => !d.todas.has(p));
    return { p, con: con.length, si: con.filter(d => d.culpables.has(p)).length, sin: otros.length, sinSi: otros.filter(d => d.h).length };
  }).filter(x => x.con >= 3 && x.sin >= 3 && x.si >= 2 && x.si / x.con - x.sinSi / x.sin >= .3)
    .sort((a, b) => (b.si / b.con - b.sinSi / b.sin) - (a.si / a.con - a.sinSi / a.sin) || b.con - a.con).slice(0, 4);
  return { lista, total, hinchados };
}
function vPistas() {
  const r = pistas();
  const ult = Array.from({ length: 14 }, (_, i) => dia(sumar(hoyK(), -i))).filter(d => d.hinchada || d.comidas.some(c => c.caida === 'hinchada')).length;
  return `<h2>Pistas de hinchazón</h2>` + (r.faltan
    ? `<div class="panel"><p>${MENSAJES.pistasFaltan}</p><p class="tenue num" style="margin-top:8px">Días con comidas: ${Math.min(r.total, 10)} de 10 · Días hinchada: ${Math.min(r.hinchados, 3)} de 3</p></div>`
    : r.lista.length ? `<div class="lista">${r.lista.map(x => `<div><h3>${esc(mayus(x.p.replace(/_/g, ' ')))}</h3><p class="tenue num">Con esto te hinchaste ${x.si} de ${x.con} días. Sin esto, ${x.sinSi} de ${x.sin}.</p></div>`).join('')}</div><p class="tenue" style="margin-top:10px">Son coincidencias, no un diagnóstico. Antes de dejar de comer algo, conversa con un profesional.</p>`
      : `<div class="panel"><p>${MENSAJES.pistasNada}</p></div>`) +
    (ult >= 7 ? `<div class="nota">Has estado hinchada ${ult} de los últimos 14 días. Vale la pena contárselo a un médico.</div>` : '');
}
let puntos = [];
function grafico(s) {
  const W = 340, H = 190, L = 36, R = 10, T = 12, B = 26;
  const t0 = s[0].k, tot = Math.max(1, entreDias(t0, s.at(-1).k));
  const vs = s.flatMap(x => [x.p, x.m]); let lo = Math.min(...vs), hi = Math.max(...vs);
  const falta = Math.max(0, 3 - (hi - lo)) / 2; lo = Math.floor(lo - falta); hi = Math.ceil(hi + falta);
  const x = k => L + entreDias(t0, k) / tot * (W - L - R), y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  puntos = s.map(o => ({ ...o, x: x(o.k) }));
  const marcas = [lo, (lo + hi) / 2, hi];
  return `<svg id="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="Promedio de peso, de ${fmt(s[0].m)} a ${fmt(s.at(-1).m)} kilos. El detalle está en la lista de abajo.">${marcas.map(v => `<line class="eje" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join('')}<text x="${L}" y="${H - 6}">${corta(t0)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${corta(s.at(-1).k)}</text>${s.map(o => `<circle class="${o.h ? 'hin' : 'pt'}" cx="${x(o.k)}" cy="${y(o.p)}" r="3"/>`).join('')}<path class="prom" d="${s.map((o, i) => (i ? 'L' : 'M') + x(o.k).toFixed(1) + ' ' + y(o.m).toFixed(1)).join('')}"/><line class="guia" id="guia" y1="${T}" y2="${H - B}" visibility="hidden"/></svg><p class="tenue num" id="detalle">Línea: promedio de 7 días. Puntos: peso del día; vacíos, si estabas hinchada. Toca para ver un día.</p>`;
}
function vPeso() {
  let c = '';
  {
    const s = serie(), v = ui.rango ? s.filter(x => x.k >= sumar(hoyK(), -ui.rango)) : s;
    const med = Object.keys(datos.dias).filter(k => resumenMedidas(datos.dias[k])).sort().reverse();
    c += `<h2>Peso y medidas</h2>`;
    if (s.length) c += `<div class="panel"><p class="tenue">Promedio de 7 días</p><p class="cifra num">${fmt(s.at(-1).m)} kg</p><p class="tenue">Último registro: ${corta(s.at(-1).k)}</p>${v.length > 1 ? grafico(v) : `<p class="tenue" style="margin-top:10px">${s.length > 1 ? 'No hay suficientes registros en este período.' : 'Con otro día anotado aparece la curva.'}</p>`}</div>` + (s.length > 1 ? pestanas('rango', ui.rango, [[30, '30 días'], [90, '90 días'], [0, 'Todo']]) : '');
    else c += `<p class="tenue">${MENSAJES.sinPeso}</p>`;
    c += `<button class="boton ancho" style="margin-top:14px" data-a="medidas">Anotar medidas</button>`;
    if (med.length) c += `<details class="panel" style="margin-top:14px"><summary style="min-height:28px;font-weight:600">Ver registros (${med.length})</summary>${med.map(k => `<button class="fila" style="width:100%;text-align:left;min-height:56px" data-a="medidas" data-k="${k}"><span class="crece num">${resumenMedidas(datos.dias[k])}<br><span class="tenue">${texto(k, { day: 'numeric', month: 'short', year: 'numeric' })}${datos.dias[k].hinchada ? ' · hinchada' : ''}</span></span>${ico('der')}</button>`).join('')}</details>`;
  }
  return c;
}
function vProgreso() {
  let c = datos.ajustes.sinComidas ? '' : vPistas();
  const sem = semanaDe(hoyK()), hs = habitos();
  c += `<h2>Hábitos esta semana</h2><div class="lista">${hs.map(h => { const l = sem.map(k => cumplido(h, dia(k).habitos[h.id] || 0)), n = l.filter(Boolean).length; return `<div><div class="fila entre"><h3 class="crece">${esc(h.nombre)}</h3><span class="tenue num">${n} de 7 días · basta con ${h.semana}</span></div><div class="barra" aria-hidden="true">${l.map(x => `<i class="${x ? 'si' : ''}"></i>`).join('')}</div></div>`; }).join('') || '<p class="vacio">No tienes hábitos activos.</p>'}</div>`;
  c += `<h2>Movimiento</h2><div class="panel"><p class="tenue">Esta semana</p><p class="cifra num">${fmt(minutosSemana(hoyK()), 0)} min</p><p class="tenue num">La semana pasada: ${fmt(minutosSemana(sumar(hoyK(), -7)), 0)} min</p></div>`;
  return cabecera('Progreso') + c + (datos.ajustes.sinPeso ? '' : vPeso());
}

function pintar() {
  if (datos.ajustes.sinComidas && ui.vista === 'comidas') ui.vista = 'hoy';
  const foco = document.activeElement?.closest?.('#vista,#menu') ? JSON.stringify(document.activeElement.dataset) : '';
  $('#vista').innerHTML = { hoy: vHoy, comidas: vComidas, mover: vMover, progreso: vProgreso }[ui.vista]();
  $('#menu').innerHTML = [['hoy', 'Hoy'], ['comidas', 'Comidas'], ['mover', 'Movimiento'], ['progreso', 'Progreso']].filter(([v]) => v !== 'comidas' || !datos.ajustes.sinComidas).map(([v, t]) => `<button data-a="ir" data-v="${v}" ${ui.vista === v ? 'aria-current="page"' : ''}>${ico(v)}${t}</button>`).join('');
  if (foco && foco !== '{}') [...document.querySelectorAll('#vista [data-a],#vista [data-c],#menu [data-a]')].find(e => JSON.stringify(e.dataset) === foco)?.focus({ preventScroll: true });
}

/* ---------- Hojas y avisos ---------- */
let relojAviso;
function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(relojAviso); relojAviso = setTimeout(() => a.classList.remove('ver'), 3200); }
function abrir(titulo, html) {
  const h = $('#hoja');
  h.innerHTML = `<div class="fila entre"><h1 tabindex="-1" autofocus style="outline:0">${titulo}</h1><button class="redondo" data-a="cerrar" aria-label="Cerrar">${ico('cerrar')}</button></div>${html}`;
  if (!h.open) h.showModal(); h.scrollTop = 0;
}
const cerrar = () => $('#hoja').close();
const radios = (nombre, titulo, ops, v) => `<fieldset><legend>${titulo}</legend><div class="fichas">${Object.entries(ops).map(([k, t]) => `<label><input type="radio" name="${nombre}" value="${k}" ${k === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
const botones = (borrar, extra = '') => `<p class="error" hidden></p><div class="acciones">${borrar ? `<button type="button" class="boton sec" data-a="${borrar}" ${extra}>Borrar</button>` : ''}<button class="boton">Guardar</button></div>`;
const falla = (f, t) => { const e = f.querySelector('.error'); e.textContent = t; e.hidden = false; e.scrollIntoView({ block: 'nearest' }); };

function hojaComida(id, base = {}) {
  const c = dia(ui.dia).comidas.find(x => x.id === id) || base, h = new Date().getHours();
  const m = c.momento || (h < 11 ? 'desayuno' : h < 16 ? 'almuerzo' : h < 19 ? 'once' : 'cena');
  const plan = id ? [] : Object.entries(obj(datos.plan[ui.dia])).map(([mm, r]) => [mm, receta(r)?.nombre]).filter(x => x[1]);
  abrir(id ? 'Cambiar comida' : 'Anotar comida', `<form data-f="comida" data-id="${esc(id || '')}">${radios('momento', 'Momento', MOMENTOS, m)}<label class="campo">Qué comiste<textarea name="texto" rows="2" maxlength="300">${esc(c.texto)}</textarea></label>${plan.length ? `<div class="fichas">${plan.map(([mm, n]) => `<button type="button" data-a="usaPlan" data-m="${mm}" data-v="${esc(n)}">Del plan: ${n}</button>`).join('')}</div>` : ''}${radios('caida', 'Cómo te cayó (puedes ponerlo después)', CAIDA, c.caida)}${botones(id && 'borraComida', `data-id="${esc(id)}"`)}</form>`);
}
function hojaMovimiento(id, base = {}) {
  const e = dia(ui.dia).ejercicio.find(x => x.id === id) || base;
  abrir(base.fin ? MENSAJES.finRutina : id ? 'Cambiar ejercicio' : 'Anotar ejercicio', `<form data-f="movimiento" data-id="${esc(id || '')}"><label class="campo">Qué hiciste<input name="nombre" maxlength="80" value="${esc(e.nombre)}" autocomplete="off"></label><label class="campo">Minutos<input name="min" inputmode="numeric" autocomplete="off" value="${e.min || ''}"></label>${radios('sentir', 'Cómo te sentiste', SENTIR, e.sentir)}${botones(id && 'borraMovimiento', `data-id="${esc(id)}"`)}</form>`);
}
function hojaMedidas(k) {
  const d = dia(k), v = n => n ? fmt(n) : '';
  abrir('Peso y medidas', `<form data-f="medidas" data-k="${k}"><p class="tenue">Llena solo lo que quieras.</p><label class="campo">Día<input type="date" name="k" value="${k}" max="${hoyK()}" required></label><label class="campo">Peso (kg)<input name="peso" inputmode="decimal" autocomplete="off" value="${v(d.peso)}"></label><div class="dos"><label class="campo">Cintura (cm)<input name="cintura" inputmode="decimal" autocomplete="off" value="${v(d.cintura)}"></label><label class="campo">Cadera (cm)<input name="cadera" inputmode="decimal" autocomplete="off" value="${v(d.cadera)}"></label></div><label class="fila" style="margin-top:18px"><input type="checkbox" name="hinchada" ${d.hinchada ? 'checked' : ''}><span>Ese día estaba hinchada</span></label>${botones(resumenMedidas(d) && 'borraMedidas', `data-k="${k}"`)}</form>`);
}
function hojaReceta(id) {
  const r = receta(id);
  abrir(r.nombre, `<p class="tenue">${MOMENTOS[r.momento]} · ${r.min} min · 1 porción · sin lactosa</p><h2>Ingredientes</h2><ul>${r.ing.map(([n, c, u]) => `<li>${n}: ${fmt(c)} ${u}</li>`).join('')}</ul><h2>Preparación</h2><ol>${r.pasos.map(p => `<li>${p}</li>`).join('')}</ol>${r.nota ? `<p class="nota">${r.nota}</p>` : ''}<div class="acciones"><button class="boton" data-a="comiReceta" data-id="${id}">La comí hoy</button></div>`);
}
function hojaRutina(id) {
  const r = RUTINAS.find(x => x.id === id);
  abrir(r.nombre, `<p class="tenue">${r.min} min · ${r.nivel} · ${r.equipo}</p><h2>${r.vueltas > 1 ? r.vueltas + ' vueltas de esto' : 'Qué incluye'}</h2><ul>${r.circuito.filter(p => p[0] !== 'Respira').map(p => `<li><b>${p[0]}.</b> ${p[2]}${p[3] ? `<br><span class="tenue">Más suave: ${p[3]}</span>` : ''}</li>`).join('')}</ul><p class="nota">Ve a tu ritmo. Si algo duele, te mareas o te falta el aire, para.</p><div class="acciones"><button class="boton" data-a="partir" data-id="${id}">Empezar</button></div>`);
}
function hojaAjustes() {
  const a = datos.ajustes;
  abrir('Ajustes', `<form data-f="ajustes"><label class="campo">Cómo te llamo<input name="nombre" maxlength="40" value="${esc(a.nombre)}"></label><label class="campo">Tu motivo (no tiene que ser un número)<textarea name="meta" rows="2" maxlength="140">${esc(a.meta)}</textarea></label><label class="fila" style="margin-top:18px"><input type="checkbox" name="sinPeso" ${a.sinPeso ? 'checked' : ''}><span>Ocultar peso y medidas</span></label><label class="fila" style="margin-top:14px"><input type="checkbox" name="sinComidas" ${a.sinComidas ? 'checked' : ''}><span>Ocultar comidas</span></label><p class="tenue" style="margin-top:8px">Ocultar no borra nada.</p>${botones()}</form>
  <h2>Hábitos</h2><div class="lista" style="padding:0">${habitos().map(h => `<button class="fila" data-a="habito" data-id="${esc(h.id)}"><span class="crece">${esc(h.nombre)}</span>${ico('der')}</button>`).join('')}</div><button class="boton sec ancho" data-a="habito">Agregar hábito</button>
  ${datos.habitos.some(h => h.oculto) ? `<p class="tenue" style="margin-top:14px">Quitados. Toca para recuperar:</p><div class="fichas">${datos.habitos.filter(h => h.oculto).map(h => `<button data-a="recupera" data-id="${esc(h.id)}">${esc(h.nombre)}</button>`).join('')}</div>` : ''}
  <h2>Respaldo</h2><p class="tenue">Tus registros están solo en este teléfono. Si borras la app, se pierden. ${a.respaldo ? 'Último respaldo: ' + corta(a.respaldo) + '.' : 'Todavía no guardas un respaldo.'}</p><div class="acciones"><button class="boton sec" data-a="exportar">Guardar</button><button class="boton sec" data-a="importar">Recuperar</button></div><input type="file" id="archivo" accept="application/json,.json" hidden>
  <p class="tenue" style="margin-top:26px">Esta app acompaña, no reemplaza a profesionales. Consulta si la hinchazón es frecuente, duele o aparece sin lácteos.</p>`);
}
function hojaHabito(id) {
  const h = datos.habitos.find(x => x.id === id) || { tipo: 'sino', semana: 4, meta: 1 };
  const fijo = h.tipo === 'animo';
  abrir(id ? 'Cambiar hábito' : 'Agregar hábito', `<form data-f="habito" data-id="${esc(id || '')}"><label class="campo">Nombre<input name="nombre" maxlength="40" value="${esc(h.nombre)}" autocomplete="off"></label>${id ? '' : radios('tipo', 'Cómo se anota', { sino: 'Lo marco', contador: 'Sumo de a uno', numero: 'Escribo un número' }, h.tipo)}${fijo || (id && h.tipo === 'sino') ? '' : `<div class="dos"><label class="campo">Cantidad al día<input name="meta" inputmode="decimal" value="${id ? fmt(h.meta) : ''}" placeholder="Si aplica" autocomplete="off"></label><label class="campo">Unidad<input name="unidad" maxlength="20" value="${esc(h.unidad)}" placeholder="vasos, min" autocomplete="off"></label></div>`}<label class="campo">Días a la semana que te bastan<select name="semana">${[1, 2, 3, 4, 5, 6, 7].map(n => `<option ${n === h.semana ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${botones(id && 'ocultaHabito', `data-id="${esc(id)}"`).replace('>Borrar<', '>Quitar<')}</form>`);
}

/* ---------- Rutina guiada ---------- */
let rep = null, sonido = null, bloqueo = null;
function pitar(f = 660) {
  if (!sonido) return;
  try { const o = sonido.createOscillator(), g = sonido.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.15, sonido.currentTime); g.gain.exponentialRampToValueAtTime(.001, sonido.currentTime + .35); o.connect(g).connect(sonido.destination); o.start(); o.stop(sonido.currentTime + .36); } catch (_) {}
}
async function despierta() { try { bloqueo = await navigator.wakeLock?.request('screen'); if (!rep) bloqueo?.release(); } catch (_) {} }
function partir(id) {
  const r = RUTINAS.find(x => x.id === id);
  const pasos = [...r.inicio, ...Array.from({ length: r.vueltas }, () => r.circuito).flat(), ...r.final];
  try { sonido ||= new (window.AudioContext || window.webkitAudioContext)(); sonido.resume(); } catch (_) {}
  rep = { r, pasos, i: 0, queda: pasos[0][1] * 1000, antes: Date.now(), pausa: false, hecho: 0, dia: hoyK() };
  rep.reloj = setInterval(tic, 200);
  cerrar(); despierta(); $('#reproductor').showModal(); pintarRep();
}
function tic() {
  if (!rep || rep.pausa) return;
  const n = Date.now(), dt = n - rep.antes; rep.antes = n; rep.queda -= dt; rep.hecho += dt;
  if (rep.queda <= 0) return siguiente();
  const e = $('#cuenta'); if (e) e.textContent = reloj(rep.queda);
}
const reloj = ms => { const s = Math.ceil(ms / 1000); return s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : String(s); };
function siguiente() {
  if (rep.i >= rep.pasos.length - 1) return terminar();
  rep.i++; rep.queda = rep.pasos[rep.i][1] * 1000; rep.antes = Date.now();
  pitar(rep.pasos[rep.i][0] === 'Respira' ? 440 : 760); pintarRep();
}
function pausar(p) { if (!rep) return; rep.pausa = p; rep.antes = Date.now(); if (!p) { despierta(); sonido?.resume?.(); } pintarRep(); }
function pintarRep() {
  const [n, , como, suave] = rep.pasos[rep.i], sig = rep.pasos[rep.i + 1], luego = sig && sig[0] === 'Respira' ? rep.pasos[rep.i + 2] : sig;
  $('#reproductor').innerHTML = `<div class="repro"><div class="fila entre"><span class="tenue">${rep.r.nombre}</span><button class="enlace" data-a="terminar">Terminar</button></div><div class="avance"><i style="width:${rep.i / rep.pasos.length * 100}%"></i></div><div class="centro"><h1>${n}</h1><p class="reloj" id="cuenta" role="timer">${reloj(rep.queda)}</p><p>${como}</p>${suave ? `<p class="tenue">Más suave: ${suave}</p>` : ''}</div><p class="tenue" style="text-align:center">${sig ? 'Después: ' + luego[0] : 'Último paso'}</p><div class="acciones"><button class="boton sec" data-a="pausa">${rep.pausa ? 'Seguir' : 'Pausar'}</button><button class="boton" data-a="siguiente">${sig ? 'Siguiente' : 'Listo'}</button></div></div>`;
}
function terminar() {
  const x = rep; if (!x) return; clearInterval(x.reloj); rep = null; bloqueo?.release?.(); bloqueo = null;
  pitar(880); $('#reproductor').close();
  if (x.hecho < 30000) return avisar('Lo dejamos para otro momento.');
  ui.dia = x.dia; pintar();
  hojaMovimiento('', { nombre: x.r.nombre, min: Math.max(1, Math.round(x.hecho / 60000)), fin: true });
}

/* ---------- Respaldo ---------- */
async function exportar() {
  const f = new File([JSON.stringify({ app: 'mi-ritmo', ...datos }, null, 1)], `mi-ritmo-${hoyK()}.json`, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  } catch (e) { if (e.name !== 'AbortError') avisar('No se pudo guardar el respaldo.'); return; }
  datos.ajustes.respaldo = hoyK(); guardar(); if ($('#hoja').open) cerrar(); pintar(); avisar('Respaldo listo. Guárdalo en Archivos.');
}
async function importar(f) {
  let x; try { x = JSON.parse(await f.text()); } catch (_) {}
  if (!x || x.app !== 'mi-ritmo' || x.version !== 1) return avisar('Ese archivo no es un respaldo de Mi Ritmo.');
  const n = ordenar(x);
  if (!confirm(`El respaldo tiene ${Object.keys(n.dias).length} días. Va a reemplazar todo lo que hay ahora en la app. ¿Seguir?`)) return;
  const previo = datos; datos = n;
  if (!guardar()) { datos = previo; return; }
  cerrar(); pintar(); avisar('Tus registros están de vuelta.');
}

/* ---------- Acciones ---------- */
const quita = (k, lista, id) => { const d = diaW(k); d[lista] = d[lista].filter(x => x.id !== id); };
const listo = t => { if (!guardar()) return; if ($('#hoja').open) cerrar(); pintar(); if (t) avisar(t); };
const A = {
  ir: e => { ui.vista = e.v; ui.dia = hoyK(); pintar(); scrollTo(0, 0); },
  mueveDia: e => { const k = sumar(ui.dia, +e.v); if (k <= hoyK()) { ui.dia = k; pintar(); } },
  mueveSemana: e => { ui.semana = sumar(ui.semana, +e.v); pintar(); },
  comidasTab: e => { ui.comidas = e.v; pintar(); }, filtro: e => { ui.filtro = e.v; pintar(); }, rango: e => { ui.rango = +e.v; pintar(); },
  cerrar, ajustes: hojaAjustes, exportar, importar: () => $('#archivo').click(),
  cuenta: e => { const h = diaW(ui.dia).habitos; h[e.h] = Math.max(0, (h[e.h] || 0) + +e.v); listo(); },
  animo: e => { const h = diaW(ui.dia).habitos; h[e.h] = h[e.h] === +e.v ? 0 : +e.v; listo(); },
  comida: e => hojaComida(e.id), movimiento: e => hojaMovimiento(e.id), medidas: e => hojaMedidas(e.k || ui.dia),
  receta: e => hojaReceta(e.id), rutina: e => hojaRutina(e.id), habito: e => hojaHabito(e.id),
  usaPlan: e => { const f = $('#hoja form'); f.texto.value = e.v; f.momento.value = e.m; },
  comiReceta: e => { const r = receta(e.id); ui.dia = hoyK(); hojaComida('', { texto: r.nombre, momento: r.momento }); },
  borraComida: e => { quita(ui.dia, 'comidas', e.id); listo('Borrado.'); },
  borraMovimiento: e => { quita(ui.dia, 'ejercicio', e.id); listo('Borrado.'); },
  borraMedidas: e => { const d = diaW(e.k); delete d.peso; delete d.cintura; delete d.cadera; listo('Borrado.'); },
  caminata: e => { ui.dia = hoyK(); if (!e.v) return hojaMovimiento('', { nombre: 'Caminata' }); diaW(ui.dia).ejercicio.push({ id: nuevoId(), nombre: 'Caminata', min: +e.v, sentir: '' }); listo(MENSAJES.caminata[Math.floor(Math.random() * MENSAJES.caminata.length)]); },
  nivel: () => abrir('Plan de caminatas', `<p class="tenue">Elige el que te acomode esta semana. Bajar también vale.</p><div class="fichas" style="margin-top:16px">${CAMINATAS.map(([m, d], i) => `<button data-a="ponNivel" data-v="${i}" aria-pressed="${i === datos.ajustes.nivel}">${m} min, ${d} días</button>`).join('')}</div>`),
  ponNivel: e => { datos.ajustes.nivel = +e.v; datos.ajustes.nivelDesde = lunes(hoyK()); listo('Plan actualizado.'); },
  proponer: () => { const n = Math.floor(entreDias('2026-01-05', ui.semana) / 7); const de = m => RECETAS.filter(r => r.momento === m && r.min <= RAPIDO); const al = de('almuerzo'), ce = de('cena'); const en = (l, i) => l[((i % l.length) + l.length) % l.length].id; semanaDe(ui.semana).forEach((k, i) => { const p = datos.plan[k] ||= {}; p.almuerzo ||= en(al, n * 7 + i); p.cena ||= en(ce, n * 7 + i + 1); }); listo('Semana lista. Cambia lo que quieras.'); },
  quitaExtra: e => { datos.compras.extras = datos.compras.extras.filter(x => x.id !== e.id); listo(); },
  ocultaHabito: e => { datos.habitos.find(h => h.id === e.id).oculto = true; listo('Quitado. Lo anotado se conserva.'); },
  recupera: e => { datos.habitos.find(h => h.id === e.id).oculto = false; listo('De vuelta en tu lista.'); },
  partir: e => partir(e.id), pausa: () => pausar(!rep.pausa), siguiente: () => siguiente(), terminar: () => terminar()
};
const C = {
  hinchada: (e, i) => { diaW(ui.dia).hinchada = i.checked; if (!i.checked) delete diaW(ui.dia).hinchada; listo(); },
  sino: (e, i) => { diaW(ui.dia).habitos[e.h] = i.checked ? 1 : 0; listo(); },
  numero: (e, i) => { const h = datos.habitos.find(x => x.id === e.h), n = h.id === 'pasos' || h.meta >= 1000 ? leerEntero(i.value) : leerNum(i.value); if (Number.isNaN(n) || n > 1e6 || (h.id === 'sueno' && n > 24)) { avisar('Ese número no me calza. ¿Lo revisas?'); return pintar(); } diaW(ui.dia).habitos[e.h] = n || 0; listo(); },
  plan: (e, i) => { const p = datos.plan[e.k] ||= {}; if (i.value) p[e.m] = i.value; else delete p[e.m]; listo(); },
  compra: (e, i) => { const c = datos.compras; if (c.semana !== ui.semana) { c.semana = ui.semana; c.marcados = {}; } if (i.checked) c.marcados[e.q] = true; else delete c.marcados[e.q]; listo(); },
  extra: (e, i) => { datos.compras.extras.find(x => x.id === e.id).listo = i.checked; listo(); }
};
const F = {
  comida: (f, e) => {
    const t = f.texto.value.trim(); if (!t) return falla(f, 'Cuéntame qué comiste, aunque sea en una palabra.');
    const c = { id: e.id || nuevoId(), momento: f.momento.value, texto: t, caida: f.caida.value }, l = diaW(ui.dia).comidas, i = l.findIndex(x => x.id === e.id);
    if (i < 0) l.push(c); else l[i] = c;
    listo(c.caida === 'hinchada' ? MENSAJES.comidaHinchada : MENSAJES.comida);
  },
  movimiento: (f, e) => {
    const n = leerNum(f.min.value), t = f.nombre.value.trim(); if (!t) return falla(f, 'Falta qué hiciste.'); if (!(n >= 1 && n <= 1440)) return falla(f, 'Escribe los minutos en números.');
    const c = { id: e.id || nuevoId(), nombre: t, min: Math.round(n), sentir: f.sentir.value }, l = diaW(ui.dia).ejercicio, i = l.findIndex(x => x.id === e.id);
    if (i < 0) l.push(c); else l[i] = c;
    listo(MENSAJES.ejercicio(c.min));
  },
  medidas: f => {
    const k = f.k.value, v = {}; if (!esDia(k) || k > hoyK()) return falla(f, 'Elige un día que ya haya pasado, o hoy.');
    for (const [c, min, max] of [['peso', 30, 300], ['cintura', 30, 250], ['cadera', 30, 250]]) { const n = leerNum(f[c].value); if (n !== null && !(n >= min && n <= max)) return falla(f, `Revisa ${c === 'peso' ? 'el peso' : 'la ' + c}: ese número no me calza.`); v[c] = n; }
    if (v.peso === null && v.cintura === null && v.cadera === null) return falla(f, 'Llena al menos una medida.');
    const d = diaW(k); for (const c in v) if (v[c] === null) { if (k === f.dataset.k) delete d[c]; } else d[c] = v[c];
    if (f.hinchada.checked) d.hinchada = true; else if (k === f.dataset.k) delete d.hinchada;
    listo(d.hinchada ? MENSAJES.pesoHinchada : MENSAJES.peso);
  },
  ajustes: f => { Object.assign(datos.ajustes, { nombre: f.nombre.value.trim(), meta: f.meta.value.trim(), sinPeso: f.sinPeso.checked, sinComidas: f.sinComidas.checked }); listo('Guardado.'); },
  habito: (f, e) => {
    const h = datos.habitos.find(x => x.id === e.id) || { id: nuevoId(), tipo: f.tipo.value, unidad: '', meta: 1 }, nombre = f.nombre.value.trim();
    if (!nombre) return falla(f, 'Falta el nombre.');
    if (h.tipo === 'contador' || h.tipo === 'numero') { const n = leerEntero(f.meta.value); if (!(n > 0 && n <= 1e6)) return falla(f, 'Escribe la cantidad al día en números.'); h.meta = n; h.unidad = f.unidad.value.trim(); }
    h.nombre = nombre; h.semana = +f.semana.value; if (!e.id) datos.habitos.push(h); listo('Guardado.');
  },
  extra: f => { const t = f.texto.value.trim(); if (!t) return; datos.compras.extras.push({ id: nuevoId(), texto: t, listo: false }); listo(); }
};
document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset); });
document.addEventListener('change', ev => { const i = ev.target; if (i.id === 'archivo') { if (i.files[0]) importar(i.files[0]); i.value = ''; } else if (i.dataset.c) C[i.dataset.c](i.dataset, i); });
document.addEventListener('submit', ev => { ev.preventDefault(); const f = ev.target; F[f.dataset.f]?.(f, f.dataset); });
$('#reproductor').addEventListener('cancel', ev => { ev.preventDefault(); terminar(); });
document.addEventListener('pointerdown', tocaGrafico); document.addEventListener('pointermove', tocaGrafico);
function tocaGrafico(ev) {
  const g = ev.target.closest?.('#grafico'); if (!g || !puntos.length) return;
  const r = g.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 340, p = puntos.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a);
  const l = $('#guia'); l.setAttribute('x1', p.x); l.setAttribute('x2', p.x); l.setAttribute('visibility', 'visible');
  $('#detalle').textContent = `${corta(p.k)}: promedio ${fmt(p.m)} kg, ese día ${fmt(p.p)} kg${p.h ? ' (hinchada)' : ''}.`;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (rep && !rep.pausa) pausar(true); return; }
  const h = hoyK(); if (h !== ui.ultimoHoy) { ui.ultimoHoy = h; if (!$('#hoja').open) { ui.dia = h; ui.semana = lunes(h); pintar(); } }
});
window.visualViewport?.addEventListener('resize', () => { const v = visualViewport; document.documentElement.style.setProperty('--teclado', Math.max(0, innerHeight - v.height - v.offsetTop) + 'px'); });
// Si está abierta en dos ventanas, no se pisan los datos
addEventListener('storage', e => { if (e.key === CLAVE) { datos = cargar(); if (!$('#hoja').open) pintar(); } });
pintar();
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
