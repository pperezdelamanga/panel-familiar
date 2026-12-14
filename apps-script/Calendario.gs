/**
 * Panel Familiar · puente de calendarios (SOLO LECTURA)
 *
 * Lee vuestros calendarios de iCloud (enlace público .ics) y, si quieres, también de Google,
 * y devuelve los eventos de los próximos días en JSON para la tablet.
 *
 * Instalación (README, paso 4):
 *  1. script.google.com → Nuevo proyecto → pega este archivo.
 *  2. Cambia TOKEN por la clave del panel y pon vuestros enlaces de iCloud en ICALES.
 *  3. Configuración del proyecto (⚙️) → Zona horaria: (GMT+01:00) Madrid.
 *  4. Ejecuta «probar» una vez y concede los permisos.
 *  5. Implementar → Nueva implementación → Aplicación web
 *       Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario
 *     Copia la URL que termina en /exec y pégala en el panel (Padres → Conexiones).
 */

var TOKEN = 'CAMBIA-ESTO-por-la-clave-del-panel';

// Calendarios de iCloud. En el iPhone: Calendario → Calendarios → (i) del calendario →
// activa «Calendario público» → «Compartir enlace» → Copiar. Empieza por webcal://
var ICALES = [
  // { url: 'webcal://p12-caldav.icloud.com/published/2/XXXXXXXX', nombre: 'Familia', color: '#e67c73' },
  // { url: 'webcal://p12-caldav.icloud.com/published/2/YYYYYYYY', nombre: 'Niños', color: '#039be5' },
];

// (Opcional) Calendarios de Google por ID. Vacío = ninguno (así no se cuelan los del trabajo).
var CALENDARIOS_GOOGLE = [];
var NOMBRES = {}; // nombres cortos para los de Google: { 'id@group.calendar.google.com': 'Cole' }

/* ====================================================================== */

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.token !== TOKEN) return json_({ error: 'token' });
  var dias = Math.max(1, Math.min(31, parseInt(p.dias || '9', 10) || 9));

  var cache = CacheService.getScriptCache(), clave = 'ev2-' + dias, enCache = cache.get(clave);
  if (enCache && !p.nocache) return ContentService.createTextOutput(enCache).setMimeType(ContentService.MimeType.JSON);

  var tz = Session.getScriptTimeZone();
  var ini = new Date(); ini.setHours(0, 0, 0, 0);
  var fin = new Date(ini.getTime()); fin.setDate(fin.getDate() + dias);
  var eventos = [], lista = [], errores = [];

  ICALES.forEach(function (c, i) {
    var nombre = c.nombre || ('Calendario ' + (i + 1)), color = c.color || ['#e67c73', '#039be5', '#33b679', '#f6bf26', '#8e24aa'][i % 5];
    try {
      leerIcal_(c.url).forEach(function (o) {
        var occ = expandir_(o, ini, fin);
        occ.forEach(function (x) { eventos.push(salida_(o, x, nombre, color, tz)); });
      });
      lista.push({ n: nombre, col: color });
    } catch (err) { errores.push(nombre + ': ' + err.message); }
  });

  CALENDARIOS_GOOGLE.forEach(function (id) {
    var c = CalendarApp.getCalendarById(id); if (!c) { errores.push('No encuentro ' + id); return; }
    var nombre = NOMBRES[id] || c.getName(), color = c.getColor();
    lista.push({ n: nombre, col: color });
    c.getEvents(ini, fin).forEach(function (ev) {
      var o = { c: nombre, col: color, t: ev.getTitle(), l: ev.getLocation() || '' };
      if (ev.isAllDayEvent()) { o.d = true; o.i = Utilities.formatDate(ev.getAllDayStartDate(), tz, 'yyyy-MM-dd'); o.f = Utilities.formatDate(ev.getAllDayEndDate(), tz, 'yyyy-MM-dd'); }
      else { o.d = false; o.i = ev.getStartTime().getTime(); o.f = ev.getEndTime().getTime(); }
      eventos.push(o);
    });
  });

  var salida = JSON.stringify({ eventos: eventos, calendarios: lista, errores: errores, generado: Date.now() });
  if (!errores.length) { try { cache.put(clave, salida, 300); } catch (err) { } } // 5 minutos
  return ContentService.createTextOutput(salida).setMimeType(ContentService.MimeType.JSON);
}

/* ---------------- lectura de .ics ---------------- */
function leerIcal_(url) {
  var r = UrlFetchApp.fetch(String(url).replace(/^webcal:/i, 'https:'), { muteHttpExceptions: true, followRedirects: true });
  if (r.getResponseCode() !== 200) throw new Error('el enlace responde ' + r.getResponseCode() + ' (¿sigue siendo público?)');
  return parsearIcal_(r.getContentText());
}

function parsearIcal_(txt) {
  txt = txt.replace(/\r?\n[ \t]/g, ''); // líneas partidas
  var eventos = [], ev = null;
  txt.split(/\r?\n/).forEach(function (l) {
    if (l === 'BEGIN:VEVENT') { ev = { exdate: {} }; return; }
    if (l === 'END:VEVENT') { if (ev && ev.ini && ev.status !== 'CANCELLED') eventos.push(ev); ev = null; return; }
    if (!ev) return;
    var i = l.indexOf(':'); if (i < 0) return;
    var partes = l.slice(0, i).split(';'), nom = partes[0].toUpperCase(), val = l.slice(i + 1), params = {};
    partes.slice(1).forEach(function (pp) { var k = pp.split('='); params[k[0].toUpperCase()] = k[1]; });
    if (nom === 'SUMMARY') ev.t = texto_(val);
    else if (nom === 'LOCATION') ev.l = texto_(val);
    else if (nom === 'UID') ev.uid = val;
    else if (nom === 'STATUS') ev.status = val.toUpperCase();
    else if (nom === 'RRULE') ev.rrule = val;
    else if (nom === 'DTSTART') { ev.dia = params.VALUE === 'DATE' || /^\d{8}$/.test(val); ev.ini = fecha_(val); }
    else if (nom === 'DTEND') ev.fin = fecha_(val);
    else if (nom === 'DURATION') ev.dur = duracion_(val);
    else if (nom === 'EXDATE') val.split(',').forEach(function (v) { ev.exdate[clave_(fecha_(v))] = 1; });
    else if (nom === 'RECURRENCE-ID') ev.recId = fecha_(val);
  });
  // los eventos «modificados» de una serie sustituyen a la repetición original
  var cambiados = {};
  eventos.forEach(function (e) { if (e.recId && e.uid) cambiados[e.uid + '|' + clave_(e.recId)] = 1; });
  eventos.forEach(function (e) {
    if (e.rrule && e.uid) for (var k in cambiados) if (k.indexOf(e.uid + '|') === 0) e.exdate[k.slice(e.uid.length + 1)] = 1;
    var dur = e.fin ? e.fin.getTime() - e.ini.getTime() : (e.dur != null ? e.dur : (e.dia ? 86400000 : 0));
    e.durMs = Math.max(0, dur);
  });
  return eventos;
}

// 20261214 · 20261214T173000 · 20261214T163000Z (sin Z = hora de Madrid, la zona del script)
function fecha_(v) {
  var m = String(v).match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/);
  if (!m) return null;
  if (m[7]) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]));
  return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
}
function duracion_(v) {
  var m = String(v).match(/P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?/); if (!m) return 0;
  return ((+m[1] || 0) * 7 * 86400 + (+m[2] || 0) * 86400 + (+m[3] || 0) * 3600 + (+m[4] || 0) * 60 + (+m[5] || 0)) * 1000;
}
function clave_(d) { return d ? d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + '-' + d.getHours() + '-' + d.getMinutes() : ''; }
function texto_(v) { return String(v).replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1'); }

/* ---------------- repeticiones (RRULE) ----------------
   Cubre lo habitual en un calendario familiar: diaria, semanal (con días), mensual
   (día del mes o «2.º martes»), anual; con INTERVAL, COUNT, UNTIL y excepciones. */
var DIAS_ = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
function expandir_(e, desde, hasta) {
  var res = [], durMs = e.durMs;
  var cabe = function (d) { var f = new Date(d.getTime() + Math.max(durMs, 1)); return f > desde && d < hasta; };
  if (!e.rrule) { if (cabe(e.ini)) res.push(e.ini); return res; }
  var r = {}; e.rrule.split(';').forEach(function (p) { var k = p.split('='); r[k[0].toUpperCase()] = k[1]; });
  var freq = r.FREQ, intv = +(r.INTERVAL || 1), count = r.COUNT ? +r.COUNT : null, until = r.UNTIL ? fecha_(r.UNTIL) : null;
  if (until && /^\d{8}$/.test(r.UNTIL)) until.setHours(23, 59, 59);
  var s = e.ini, h = s.getHours(), mi = s.getMinutes(), n = 0, vueltas = 0;
  var hacer = function (y, mo, d) { return new Date(y, mo, d, h, mi, 0); };
  var anadir = function (d) { // devuelve false para parar
    if (d < s) return true;
    if (until && d > until) return false;
    if (count !== null && n >= count) return false;
    n++;
    if (!e.exdate[clave_(d)] && cabe(d)) res.push(d);
    return d < hasta;
  };
  var byday = r.BYDAY ? r.BYDAY.split(',') : null;
  if (freq === 'DAILY') {
    for (var d = new Date(s.getTime()); vueltas++ < 4000; d = hacer(d.getFullYear(), d.getMonth(), d.getDate() + intv)) {
      if (byday && byday.map(function (x) { return DIAS_[x.slice(-2)]; }).indexOf(d.getDay()) < 0) continue;
      if (!anadir(d)) break;
    }
  } else if (freq === 'WEEKLY') {
    var dias = (byday || [Object.keys(DIAS_)[s.getDay()]]).map(function (x) { return DIAS_[x.slice(-2)]; }).sort(function (a, b) { return ((a + 6) % 7) - ((b + 6) % 7); });
    var lun = hacer(s.getFullYear(), s.getMonth(), s.getDate() - ((s.getDay() + 6) % 7));
    seguir: for (; vueltas++ < 1500; lun = hacer(lun.getFullYear(), lun.getMonth(), lun.getDate() + 7 * intv)) {
      for (var j = 0; j < dias.length; j++) { var dd = hacer(lun.getFullYear(), lun.getMonth(), lun.getDate() + ((dias[j] + 6) % 7)); if (!anadir(dd)) break seguir; }
    }
  } else if (freq === 'MONTHLY' || freq === 'YEARLY') {
    var paso = freq === 'MONTHLY' ? intv : 12 * intv;
    var meses = freq === 'YEARLY' && r.BYMONTH ? r.BYMONTH.split(',').map(Number) : null;
    for (var k = 0; vueltas++ < 600; k += (meses ? 12 * intv : paso)) {
      var base = new Date(s.getFullYear(), s.getMonth() + k, 1);
      var lista = meses ? meses.map(function (mm) { return new Date(base.getFullYear(), mm - 1, 1); }) : [base];
      var parar = false;
      for (var q = 0; q < lista.length && !parar; q++) {
        var y = lista[q].getFullYear(), mo = lista[q].getMonth(), cands = [];
        if (byday) byday.forEach(function (x) {
          var m = x.match(/^([+-]?\d+)?([A-Z]{2})$/); if (!m) return;
          var wd = DIAS_[m[2]], ord = m[1] ? +m[1] : 0, ult = new Date(y, mo + 1, 0).getDate(), todos = [];
          for (var di = 1; di <= ult; di++) if (new Date(y, mo, di).getDay() === wd) todos.push(di);
          (ord === 0 ? todos : [ord > 0 ? todos[ord - 1] : todos[todos.length + ord]]).forEach(function (di) { if (di) cands.push(di); });
        });
        else (r.BYMONTHDAY ? r.BYMONTHDAY.split(',').map(Number) : [s.getDate()]).forEach(function (di) { var ult = new Date(y, mo + 1, 0).getDate(); if (di < 0) di = ult + 1 + di; if (di >= 1 && di <= ult) cands.push(di); });
        cands.sort(function (a, b) { return a - b; });
        for (var c = 0; c < cands.length; c++) if (!anadir(hacer(y, mo, cands[c]))) { parar = true; break; }
      }
      if (parar) break;
    }
  } else if (cabe(s)) res.push(s);
  return res;
}

function salida_(e, d, nombre, color, tz) {
  var o = { c: nombre, col: color, t: e.t || '(sin título)', l: e.l || '' };
  if (e.dia) {
    var f = new Date(d.getTime() + Math.max(e.durMs, 86400000));
    o.d = true; o.i = Utilities.formatDate(d, tz, 'yyyy-MM-dd'); o.f = Utilities.formatDate(f, tz, 'yyyy-MM-dd');
  } else { o.d = false; o.i = d.getTime(); o.f = d.getTime() + e.durMs; }
  return o;
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// Ejecuta esta función una vez desde el editor para conceder permisos y ver qué devuelve.
function probar() {
  var r = JSON.parse(doGet({ parameter: { token: TOKEN, dias: '9', nocache: '1' } }).getContent());
  Logger.log('Calendarios: ' + JSON.stringify(r.calendarios));
  if (r.errores && r.errores.length) Logger.log('⚠ ' + r.errores.join(' · '));
  Logger.log(r.eventos.length + ' eventos en los próximos 9 días:');
  r.eventos.forEach(function (e) { Logger.log((e.d ? e.i + ' (todo el día)' : new Date(e.i)) + ' · ' + e.c + ' · ' + e.t); });
}
