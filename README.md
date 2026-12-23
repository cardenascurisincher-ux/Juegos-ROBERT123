# Entre Dos

Catorce juegos con retos opcionales para dos personas adultas. Pueden compartir un celular o crear una sala para jugar desde dos dispositivos.

## Ejecutar en una computadora

Usa Node.js 24 con npm. Abre la terminal en la carpeta que contiene `package.json` y ejecuta

```sh
npm start
```

Abre [http://127.0.0.1:5173](http://127.0.0.1:5173). El servidor compila la web al arrancar y crea las tablas de SQLite en memoria. El proyecto usa los módulos incluidos en Node.js. Puedes detenerlo con Ctrl+C. Las salas locales se pierden al cerrar el proceso.

Para probar la conexión, crea una sala en una ventana y entra con el código de seis caracteres desde una ventana privada. Para dos celulares, utiliza la dirección HTTPS del servidor publicado en ambos.

## Juegos y salas

- **Duelo de dados**. Marca los seis números antes que tu pareja. Si repites un número, pasa el turno. Cada cara tiene probabilidad de 1/6 en cada tirada. En línea, el servidor realiza el sorteo y conserva las ocho últimas tiradas.
- **Cartas en pareja**. Túrnense para revelar una carta, completar el reto o pasar.
- **CruciLetras**. Elige una pista y escribe tu respuesta. Cada acierto suma un punto. El turno cambia después de responder o pasar.
- **Buscaminas**. Encuentra 25 de las 49 minas del tablero de 12 × 12. La primera apertura es segura. Una mina suma un punto y permite repetir. Una apertura segura cede el turno. Las banderas no puntúan. Las salas creadas con la versión de 6 × 6 mantienen las reglas anteriores hasta la revancha.
- **Ajedrez**. Quien abre lleva las blancas. Incluye enroque, captura al paso, promoción, jaque mate y tablas automáticas.
- **Tres en raya**. Completa una línea de tres símbolos.
- **Conecta cuatro**. Elige la columna para soltar tu ficha y alinea cuatro.
- **Memoria en pareja**. Descubre ocho pares. Cada pareja otorga un punto y conserva el turno.
- **Ruleta de retos**. Ocho turnos con giros de cinco segundos. Las diez casillas tienen el mismo tamaño. Cuatro dicen SÍ (reto individual), cuatro NO (te salvas), una AMBOS (reto compartido) y una REPITE (vuelves a girar sin gastar el turno ni sumar puntos). Se puede pasar. Cada persona que cumple el reto suma un punto. Con AMBOS, quien giró confirma el cumplimiento de los dos o pasa por los dos.
- **Preguntas para parejas**. Diez preguntas para conversar. La aplicación solo registra si se respondió o se pasó.
- **Batalla naval**. Cada jugador recibe cuatro barcos distribuidos al azar en 8 × 8. Disparen por turnos hasta hundir la flota rival.
- **Ahorcado**. Una palabra por jugador, de la misma longitud y categoría. Cada letra revelada puntúa. Resolver la palabra añade los intentos restantes de seis.
- **Piedra, papel o tijera**. Las elecciones se muestran al completar cada mano. Gana quien consiga tres puntos.
- **Duelo de conocimientos**. Cinco preguntas por persona, con cuatro opciones cada una.

Usa **Buscar juegos**, elige el juego y acuerda un reto antes de empezar. Puedes invitar por WhatsApp, enlace o código. Las salas son privadas por defecto. Si marcas una sala como pública, otras personas podrán encontrar su juego, reto y código en **Buscar salas** hasta que se ocupe el segundo lugar. Las salas vencen tras dos horas sin jugadas. Al terminar pueden pedir una revancha. Ambos pueden pasar o detener la partida.

### Conexión entre dos celulares

En **Buscar salas** puedes pegar el código, con o sin guiones y espacios, o el enlace de invitación del mismo sitio. Si tienes una pestaña con el catálogo antiguo, recarga antes de abrir una partida nueva. El código también sirve para recuperar la sesión desde la misma pestaña.

El punto verde al lado del código indica que el canal en vivo está abierto. Si se corta la conexión, la página consulta la versión de la sala, intenta reconectar y recupera los cambios sin repetir jugadas. En segundo plano se pausa la sincronización. Al volver a la pestaña se comprueba el estado actual.

## Subir el proyecto a Git

Si ya tienes el repositorio clonado, copia el contenido de esta carpeta a su raíz, incluido `.gitignore`. Revisa los cambios antes de confirmar. Conserva la carpeta `.git` de tu repositorio.

Si el repositorio remoto está vacío, abre la terminal en esta carpeta. Sustituye la dirección de ejemplo por la URL de tu repositorio.

```sh
git init -b main
git add .
git status
git commit -m "Entre Dos con catorce juegos y salas para dos"
git remote add origin https://github.com/TU_USUARIO/TU_REPOSITORIO.git
git push -u origin main
```

## Probar y publicar

- `npm test` ejecuta las pruebas de reglas, turnos, azar y acceso a las salas.
- `npm run build` genera `dist/server/index.js` con la interfaz y la API. El directorio `dist` se regenera al iniciar.
- **Servidor Node.js**. Utiliza una instancia con Node.js 24 y `npm start`. Configura `HOST=0.0.0.0`, el `PORT` asignado por el proveedor y `PUBLIC_ORIGIN` con el origen HTTPS real, por ejemplo `https://juego.ejemplo.com`. Esta opción usa memoria y pierde las salas al reiniciar.
- **Worker con D1**. Ejecuta la migración `drizzle/0000_salas.sql` una vez sobre una base nueva y vincúlala con el nombre `DB`. Publica con la configuración de `wrangler.toml` y su entrada `cloudflare.mjs`. El Worker usa el módulo compilado y el canal `ROOM_FEED`. El objeto `RoomFeed` envía las vistas de cada jugador por WebSocket después de que D1 confirme el cambio. El servidor Node local utiliza consultas HTTP y no necesita ese canal.

GitHub Pages por sí solo no ejecuta la API de salas. El repositorio incluye el esquema SQL y los recursos del juego. Las partidas reales y las credenciales de alojamiento quedan fuera. Se conserva un único bloque manual de AdSense en el inicio por HTTPS, una vez por pestaña. El bloque se oculta al entrar en una partida. Las invitaciones directas omiten la carga del anuncio. Las pruebas simulan el script sin tráfico publicitario real.

Antes de actualizar producción, ejecuta las pruebas con Node.js 24. Incluyen partidas contra el Worker compilado, dos sesiones por sala y SQLite en memoria. Conserva la vinculación de D1 existente y las tablas actuales. La declaración de `salas-v1` crea la clase `RoomFeed` en Cloudflare. No modifica el esquema de D1.

## Archivos principales

| Ruta | Función |
| --- | --- |
| `web/` y `arte/` | Interfaz, tableros, ilustraciones, fuente DM Sans y su licencia |
| `shared.js`, `cruz.js`, `minas.js`, `duelos.js`, `ajedrez.js` y `barajas.js` | Reglas de los juegos y turnos |
| `api.mjs`, `worker.mjs` y `cloudflare.mjs` | API de salas, entrega de la web y canal en vivo |
| `server.mjs` y `local-db.mjs` | Servidor local y adaptador SQLite |
| `drizzle/` | Estructura de la base de datos |
| `tests/` | Pruebas automatizadas |
