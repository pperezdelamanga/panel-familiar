# Panel Familiar 🏡

Panel para la tablet del salón: tareas de casa por edades, menú semanal, lista de la compra, calendarios
de Google (solo lectura) y un sistema de XP que Darío y Hugo canjean por minutos de consola o planes.
Su tiempo de estudio suma: el de **Misión Saber** llega solo y el de deberes, lectura o papel se mide con un cronómetro.

HTML/CSS/JS sin compilación, como el resto de tus apps. Pensado para la tablet **Huawei MediaPad T1 (Android 4.4) con Chrome actualizado** (versión 81, la última para ese Android).
El iPad mini 1 (iOS 9) no sirve: su Safari no tiene lo que necesita el panel.

## Qué hay dentro

| Archivo | Para qué |
| --- | --- |
| `index.html` | Toda la app |
| `config.js` | Datos de Firebase del panel (los rellenas tú) y de Misión Saber (ya puestos) |
| `manifest.json`, `sw.js`, `icons/` | Instalación como app y funcionamiento sin conexión (rutas relativas `./`) |
| `database.rules.json` | Reglas de la base de datos del panel |
| `apps-script/Calendario.gs` | Puente de solo lectura con tus calendarios de Google |
| `extras/mision-saber-minutos.md` | Cambio opcional en Misión Saber para contar **minutos** reales, no solo XP |

**Modo prueba:** mientras `config.js` tenga `PEGA_AQUI…`, el panel funciona y guarda solo en ese dispositivo (aparece «💾 prueba» arriba).
Sirve para probarlo con los niños antes de montar nada. PIN inicial de padres: **1234** (cámbialo en Padres → Economía).

---

## Puesta en marcha

### 1. Firebase del panel (10 min)
1. [console.firebase.google.com](https://console.firebase.google.com) → **Añadir proyecto** → `panel-familiar` (sin Analytics).
2. **Realtime Database** → Crear → ubicación **europe-west1** → modo bloqueado.
   Pestaña **Reglas** → pega `database.rules.json` → Publicar.
3. **Authentication** → Comenzar → activa **Google**. Activa también **Correo/contraseña** si la tablet no deja entrar con Google
   y crea ahí un usuario para el panel (p. ej. `panel@tu-dominio` con una contraseña larga).
   Ajustes → **Dominios autorizados** → añade `pperezdelamanga.github.io`.
4. Configuración del proyecto → **Tus apps** → web `</>` → copia el bloque `firebaseConfig` en `config.js` → `firebase`.

### 2. Publicar en GitHub Pages
Repositorio nuevo `panel-familiar`, sube todo, Settings → Pages → `main` / raíz.
Dirección: `https://pperezdelamanga.github.io/panel-familiar/`

### 3. Dar permiso a las cuentas de casa
1. Abre el panel y entra con Google. La primera vez verás «esta cuenta todavía no tiene permiso» y un **UID**.
2. Firebase → Realtime Database → Datos → **+** en la raíz: clave `permitidos`, y dentro `TU_UID: true`.
3. Repite con Rubén y con el usuario de email de la tablet, si lo usas. Recarga: el panel crea solo las tareas y recompensas iniciales.

### 4. Calendarios (iCloud)
1. **En el iPhone**, para cada calendario familiar: app Calendario → **Calendarios** → ⓘ junto al calendario →
   activa **Calendario público** → **Compartir enlace** → Copiar. (Si el calendario es de Rubén, lo hace él.)
2. [script.google.com](https://script.google.com) → Nuevo proyecto → pega `apps-script/Calendario.gs`.
3. Pon la clave en `TOKEN` y los enlaces en `ICALES` (`webcal://…`, con un nombre y un color para cada uno).
   ⚙️ Configuración del proyecto → Zona horaria **Madrid**.
4. Ejecuta `probar` una vez, acepta los permisos y mira en el registro que salen vuestros eventos.
5. **Implementar → Nueva implementación → Aplicación web** · Ejecutar como: **Yo** · Acceso: **Cualquier usuario**.
6. En el panel: Padres → Conexiones → pega la URL `…/exec` y la clave → **Guardar y probar**.

> Un calendario de iCloud público lo puede ver quien tenga el enlace. El enlace es largo y aleatorio y solo lo usa
> el script, pero no lo compartas. Si quieres invalidarlo, desactiva y vuelve a activar «Calendario público» y cambia el enlace en el script.
> Los cambios en el iPhone aparecen en la tablet en unos 5–15 minutos. Si cambias el script: **Gestionar implementaciones → Editar → Nueva versión**
> (así la URL no cambia).

### 5. Conectar Misión Saber
En la tablet: Padres → Conexiones → **Conectar con Google** con la cuenta con la que creaste la familia en Misión Saber.
El panel solo **lee** `familias/{id}/datos/progreso`, que esa cuenta ya puede leer con las reglas actuales: no hay que tocar Misión Saber.
La XP se cuenta a partir del día en que conectas (se puede cambiar la fecha ahí mismo).

### 6. La tablet (Huawei T1)
- Play Store → actualiza **Chrome** y **Servicios de Google Play**. Abre el panel en Chrome → menú ⋮ → **Añadir a pantalla de inicio**.
- Ajustes → Pantalla → Suspender: el máximo, y déjala con el cargador puesto.
- **iPad:** abre la dirección en Safari → Compartir → **Añadir a pantalla de inicio**. Ajustes → Pantalla → Bloqueo automático: **Nunca**
  (con el cargador puesto). Para que los niños no salgan del panel: Ajustes → Accesibilidad → **Acceso guiado**.
- **Android:** Chrome → menú → **Instalar app**. Para fijarla: Ajustes → Seguridad → **Fijar aplicaciones**.
- Si Google no deja entrar desde la app instalada en el iPad (pasa con algunas versiones de iOS), entra con el usuario de email.
- En tu iPhone: Padres → Conexiones → «Es el móvil de un adulto» para no tener que poner el PIN.

---

## Menú y lista de la compra
El panel no tiene editor de menús: lee lo que planificas en **Menú familiar** (`Plan-alimentacion`), que usa el mismo
proyecto de Firebase (`hogar/comidas`). Pon en `config.js` de las dos apps **los mismos datos de Firebase**.
En la tablet se ve qué comen hoy en el cole, vuestra comida, el primero y la cena. La lista de la compra junta lo que
apuntéis a mano y los ingredientes del menú de la semana; lo que marquéis como comprado se marca también en la app de menús.

## Cómo funciona el juego

**Tareas.** Cada tarea tiene XP, para quién es, qué días toca y en qué momento (mañana, tarde, noche) o «una vez por semana».
El niño pulsa **¡Hecho!** → queda «esperando» → vosotros aprobáis en la tablet (con PIN) o desde el móvil. Puede deshacer si se equivoca.
Las tareas iniciales están pensadas por edades: Darío (10) tiene lavavajillas, basura, ropa y ayudar a cocinar; Hugo (7), tareas cortas
y concretas (zapatos, plantas, calcetines, polvo, guardar la compra). Hugo tiene letra grande y botón 🔊 para escuchar cada tarea.

**Estudio.**
- *Misión Saber:* la XP del día se convierte (por defecto, la mitad, con un máximo de 40 XP al día). No necesita aprobación: la app ya la valida.
- *Cronómetro:* deberes, lectura, estudio en papel u otro. 1 XP por minuto (máximo 45 XP al día), desde 5 minutos. Necesita aprobación.

**Tienda.** Los XP se canjean por:
- *Minutos de consola:* van a un «banco». El niño pulsa **Empezar a jugar** y el panel cuenta atrás y suena una alarma al acabar.
  Hay un máximo canjeable por día (45 min entre semana y 90 el fin de semana, por defecto).
- *Planes:* peli, juego de mesa, cena a elegir, invitar a un amigo, plan especial… Quedan como «por disfrutar» hasta que marquéis
  **Disfrutado**. Si no se puede hacer, **Devolver XP**.

**Gamificación.** Niveles (Novato → Ayudante → Manitas → Héroe de casa → Guardián → Leyenda), rachas de días, 9 insignias,
mapa de calor de 4 semanas y una **misión familiar semanal** en la que los dos juntan XP para ganar un premio cada uno (cooperar, no competir).

**Opciones (Padres → Economía):** todos los números se pueden cambiar. Puedes activar «los XP de hoy se gastan mañana»
(como en Tareas de verano) o la aprobación automática.

### Datos en Firebase
Todo bajo `hogar/`. El saldo no se guarda: se calcula sumando el libro de movimientos `mov/`, así que la tablet y los móviles nunca se pisan.
Padres → Conexiones → **Descargar copia de seguridad** guarda todo en un JSON.
