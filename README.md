# Entre Dos

Cuatro juegos con retos opcionales para dos personas adultas. Pueden compartir un celular o crear una sala para jugar desde dos dispositivos.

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
- **Buscaminas**. El primer movimiento es seguro. Cada casilla descubierta suma un punto. Quien active una mina pierde. Si descubren todas las casillas seguras, gana quien tenga más puntos.

Usa **Buscar juegos**, elige el juego y acuerda un reto antes de empezar. Puedes invitar por WhatsApp, enlace o código. Las salas son privadas por defecto. Si marcas una sala como pública, otras personas podrán encontrar su juego, reto y código en **Buscar salas** hasta que se ocupe el segundo lugar. Las salas vencen tras dos horas sin jugadas. Al terminar pueden pedir una revancha. Ambos pueden pasar o detener la partida.

## Subir el proyecto a Git

Si ya tienes el repositorio clonado, copia el contenido de esta carpeta a su raíz, incluido `.gitignore`. Revisa los cambios antes de confirmar. Conserva la carpeta `.git` de tu repositorio.

Si el repositorio remoto está vacío, abre la terminal en esta carpeta. Sustituye la dirección de ejemplo por la URL de tu repositorio.

```sh
git init -b main
git add .
git status
git commit -m "Entre Dos con cuatro juegos y salas para dos"
git remote add origin https://github.com/TU_USUARIO/TU_REPOSITORIO.git
git push -u origin main
```

## Probar y publicar

- `npm test` ejecuta las pruebas de reglas, turnos, azar y acceso a las salas.
- `npm run build` genera `dist/server/index.js` con la interfaz y la API. El directorio `dist` se regenera al iniciar.
- **Servidor Node.js**. Utiliza una instancia con Node.js 24 y `npm start`. Configura `HOST=0.0.0.0`, el `PORT` asignado por el proveedor y `PUBLIC_ORIGIN` con el origen HTTPS real, por ejemplo `https://juego.ejemplo.com`. Esta opción usa memoria y pierde las salas al reiniciar.
- **Worker con D1**. Ejecuta la migración `drizzle/0000_salas.sql` una vez sobre una base nueva y vincúlala con el nombre `DB`. Publica `dist/server/index.js` como módulo Worker. En este modo, las salas se guardan en D1.

GitHub Pages por sí solo no ejecuta la API de salas. El repositorio incluye el esquema SQL y los recursos del juego. Las partidas reales y las credenciales de alojamiento quedan fuera. La publicidad está desactivada.

## Archivos principales

| Ruta | Función |
| --- | --- |
| `web/` y `arte/` | Interfaz, tableros, ilustraciones, fuente DM Sans y su licencia |
| `shared.js`, `cruz.js` y `minas.js` | Reglas de los juegos y turnos |
| `api.mjs` y `worker.mjs` | API de salas y entrega de la web |
| `server.mjs` y `local-db.mjs` | Servidor local y adaptador SQLite |
| `drizzle/` | Estructura de la base de datos |
| `tests/` | Pruebas automatizadas |
