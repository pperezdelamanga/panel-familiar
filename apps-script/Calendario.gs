/**
 * Panel Familiar · puente de Google Calendar (SOLO LECTURA)
 *
 * Se ejecuta con TU cuenta de Google y devuelve los eventos de los próximos días
 * en JSON para que la tablet los muestre sin tener que iniciar sesión en Calendar.
 *
 * Instalación (README, paso 3):
 *  1. script.google.com → Nuevo proyecto → pega este archivo.
 *  2. Cambia TOKEN por una clave larga inventada (la misma que pondrás en el panel).
 *  3. (Opcional) Rellena CALENDARIOS con los ID de los calendarios familiares.
 *     Si lo dejas vacío, usa todos los que tienes marcados como visibles en Google Calendar.
 *  4. Ejecuta una vez «probar» para dar permiso de lectura del calendario.
 *  5. Implementar → Nueva implementación → Aplicación web
 *       Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario
 *     Copia la URL que termina en /exec y pégala en el panel (Padres → Conexiones).
 */

var TOKEN = 'CAMBIA-ESTO-por-una-clave-larga-inventada';

// ID de calendario: Google Calendar → Configuración del calendario → «Integrar el calendario» → ID.
// Ejemplos: 'familia1234@group.calendar.google.com', 'tu.email@gmail.com'
var CALENDARIOS = [];

// Nombres a mostrar (opcional): { 'id-del-calendario': 'Cole' }
var NOMBRES = {};

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.token !== TOKEN) return json_({ error: 'token' });
  var dias = Math.max(1, Math.min(31, parseInt(p.dias || '9', 10) || 9));

  var cache = CacheService.getScriptCache(), clave = 'ev-' + dias, enCache = cache.get(clave);
  if (enCache) return ContentService.createTextOutput(enCache).setMimeType(ContentService.MimeType.JSON);

  var tz = Session.getScriptTimeZone();
  var ini = new Date(); ini.setHours(0, 0, 0, 0);
  var fin = new Date(ini.getTime() + dias * 86400000);

  var cals = CALENDARIOS.length
    ? CALENDARIOS.map(function (id) { return CalendarApp.getCalendarById(id); }).filter(function (c) { return c; })
    : CalendarApp.getAllCalendars().filter(function (c) { return !c.isHidden() && c.isSelected(); });

  var eventos = [], lista = [];
  cals.forEach(function (c) {
    var nombre = NOMBRES[c.getId()] || c.getName(), color = c.getColor();
    lista.push({ n: nombre, col: color });
    c.getEvents(ini, fin).forEach(function (ev) {
      var o = { c: nombre, col: ev.getColor() ? colorEvento_(ev.getColor(), color) : color, t: ev.getTitle(), l: ev.getLocation() || '' };
      if (ev.isAllDayEvent()) {
        o.d = true;
        o.i = Utilities.formatDate(ev.getAllDayStartDate(), tz, 'yyyy-MM-dd');
        o.f = Utilities.formatDate(ev.getAllDayEndDate(), tz, 'yyyy-MM-dd'); // día siguiente al último (exclusivo)
      } else {
        o.d = false; o.i = ev.getStartTime().getTime(); o.f = ev.getEndTime().getTime();
      }
      eventos.push(o);
    });
  });

  var salida = JSON.stringify({ eventos: eventos, calendarios: lista, generado: Date.now() });
  try { cache.put(clave, salida, 300); } catch (err) { } // 5 minutos
  return ContentService.createTextOutput(salida).setMimeType(ContentService.MimeType.JSON);
}

// Colores de evento de Google Calendar (cuando un evento tiene un color propio)
function colorEvento_(id, porDefecto) {
  var c = { '1': '#7986cb', '2': '#33b679', '3': '#8e24aa', '4': '#e67c73', '5': '#f6bf26', '6': '#f4511e', '7': '#039be5', '8': '#616161', '9': '#3f51b5', '10': '#0b8043', '11': '#d50000' };
  return c[String(id)] || porDefecto;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Ejecuta esta función una vez desde el editor para conceder permisos y ver qué devuelve.
function probar() {
  var r = doGet({ parameter: { token: TOKEN, dias: '7' } }).getContent();
  Logger.log(r.slice(0, 2000));
}
