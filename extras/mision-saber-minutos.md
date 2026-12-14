# Opcional · Minutos reales de estudio en Misión Saber

Sin este cambio, el Panel Familiar ve la **XP** que cada niño gana al día en Misión Saber.
Con él, también ve los **minutos** que pasa estudiando (solo cuenta un minuto si la app está en primer plano y
el niño ha tocado algo en los últimos 2 minutos, o si hay una sesión 🍅 en marcha).

Son dos cambios pequeños en `mision-saber/index.html`.

## 1. Fusionar los minutos entre dispositivos

En `fusionarProgreso(a, b)`, justo después de la línea que empieza por `r.diasDev = {};`, añade:

```js
  r.minDev = {}; for (const d of new Set([...Object.keys(a.minDev || {}), ...Object.keys(b.minDev || {})])) r.minDev[d] = maxObj((a.minDev || {})[d], (b.minDev || {})[d]);
```

## 2. Contar los minutos

Justo antes de la línea `/* ---------- paquetes ---------- */`, añade:

```js
/* ---------- minutos de estudio (los lee el Panel Familiar) ---------- */
let MS_TOQUE = Date.now();
['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, () => { MS_TOQUE = Date.now(); }, { passive: true }));
setInterval(() => {
  let elegido = false; try { elegido = sessionStorage.getItem('ms-quien') === '1'; } catch (e) { }
  const activo = document.visibilityState === 'visible' && (Date.now() - MS_TOQUE < 120000 || POMO);
  if (!elegido || !activo || /^#\/(padres|imprimir)/.test(location.hash)) return;
  const p = P(); if (!p.minDev) p.minDev = {}; if (!p.minDev[DEV]) p.minDev[DEV] = {};
  p.minDev[DEV][hoy()] = (p.minDev[DEV][hoy()] || 0) + 1;
  guardar();
}, 60000);
```

Sube la versión del service worker (`mision-saber-v3` en `sw.js`) para que los portátiles cojan el cambio.
El panel detecta los minutos solo: en la tarjeta de cada niño pasa de «🧭 XP» a «📚 minutos».
