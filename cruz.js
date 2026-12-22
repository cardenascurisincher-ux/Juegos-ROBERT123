// Each entry gives the starting cell, direction, solution and clue, in reading order.
const crossBoards = [
  [
    [0, 6, 'V', 'BESO', 'Se da con los labios.'],
    [1, 0, 'H', 'ROMANCE', 'Historia de enamorados.'],
    [1, 3, 'V', 'ABRAZO', 'Gesto de rodear a alguien con los brazos.'],
    [3, 1, 'H', 'CARIÑO', 'Afecto que se expresa con mimos.'],
    [3, 1, 'V', 'CITA', 'Encuentro romántico con hora y lugar.'],
    [6, 1, 'H', 'AMOR', 'Sentimiento que se celebra en San Valentín.']
  ],
  [
    [0, 6, 'V', 'BRISA', 'Viento suave junto al mar.'],
    [1, 2, 'V', 'CONCHA', 'Cubierta dura de una almeja.'],
    [2, 2, 'H', 'OLA', 'Se eleva en el mar y rompe en la orilla.'],
    [2, 4, 'V', 'ARENA', 'Con sus granos se hacen castillos junto al mar.'],
    [4, 2, 'H', 'CREMA', 'Loción espesa que, si es solar, protege la piel.'],
    [6, 0, 'H', 'PLAYA', 'Lugar de la costa donde extendemos la toalla para tomar el sol.']
  ],
  [
    [0, 7, 'V', 'PIANO', 'Instrumento de cola con teclas blancas y negras.'],
    [1, 1, 'V', 'MUSICA', 'Arte de combinar sonidos y silencios.'],
    [1, 4, 'V', 'CANCION', 'Tiene letra, melodía y a menudo un estribillo.'],
    [2, 0, 'H', 'GUITARRA', 'Instrumento de seis cuerdas típico de una serenata.'],
    [4, 4, 'H', 'CORO', 'Grupo de voces que cantan juntas.'],
    [6, 0, 'H', 'TANGO', 'Baile rioplatense al son del bandoneón.'],
    [7, 4, 'H', 'NOTA', 'Do, re o mi, por ejemplo.']
  ],
  [
    [0, 6, 'V', 'MIEL', 'Endulzante que producen las abejas.'],
    [2, 1, 'V', 'HUEVO', 'Tiene clara y yema.'],
    [2, 3, 'H', 'CAFE', 'Bebida que se prepara con granos tostados y molidos.'],
    [2, 4, 'V', 'AVENA', 'Cereal en hojuelas que se suele cocinar con canela.'],
    [4, 0, 'H', 'LECHE', 'Bebida blanca que se obtiene al ordeñar.'],
    [6, 0, 'H', 'TOSTADA', 'Rebanada de pan dorada por ambos lados.']
  ],
  [
    [0, 6, 'V', 'VUELO', 'Trayecto aéreo con número y hora de salida.'],
    [2, 1, 'H', 'PASAJE', 'Boleto para viajar en bus.'],
    [2, 1, 'V', 'PUERTO', 'Lugar donde atracan los barcos.'],
    [2, 4, 'V', 'AVION', 'Aeronave con alas y cabina de pasajeros.'],
    [4, 0, 'H', 'DESTINO', 'Lugar al que se dirige un viaje.'],
    [6, 1, 'H', 'TREN', 'Medio de transporte con vagones que circula sobre rieles.']
  ],
  [
    [0, 2, 'H', 'ECLIPSE', 'Ocurre cuando la Luna tapa el Sol desde nuestra perspectiva.'],
    [0, 3, 'V', 'COMETA', 'Cuerpo celeste que puede lucir una larga cola al acercarse al Sol.'],
    [0, 8, 'V', 'ESTRELLA', 'Astro con luz propia, como el Sol.'],
    [3, 1, 'H', 'CIELO', 'Bóveda azul que vemos al levantar la mirada.'],
    [3, 5, 'V', 'ORION', 'Constelación del cazador cuyo cinturón forman las Tres Marías.'],
    [5, 0, 'H', 'GALAXIA', 'La Vía Láctea es una de ellas.'],
    [7, 2, 'H', 'PLANETA', 'Tipo de cuerpo celeste al que pertenecen Marte y la Tierra.']
  ],
  [
    [0, 4, 'V', 'SORPRESA', 'Lo que provoca un regalo inesperado.'],
    [1, 1, 'V', 'ANILLO', 'Joya que se lleva en el dedo.'],
    [1, 7, 'V', 'TARJETA', 'Cartulina pequeña con una dedicatoria junto al regalo.'],
    [2, 4, 'H', 'ROSA', 'Flor de tallo espinoso que se suele regalar roja.'],
    [5, 0, 'H', 'FLORES', 'Se agrupan en ramos y tienen pétalos.'],
    [7, 3, 'H', 'CARTA', 'Mensaje escrito que se envía dentro de un sobre.']
  ],
  [
    [0, 1, 'V', 'PELICULA', 'Obra de cine que puede durar un par de horas.'],
    [0, 5, 'V', 'CAMARA', 'Aparato con el que se graba una escena.'],
    [0, 7, 'V', 'PANTALLA', 'Superficie sobre la que se proyectan las imágenes en el cine.'],
    [1, 1, 'H', 'ENTRADA', 'Boleto que se muestra para ingresar al cine.'],
    [5, 0, 'H', 'BUTACA', 'Asiento individual de una sala de cine.'],
    [7, 0, 'H', 'CANCHITA', 'Así se piden las palomitas de maíz en un cine peruano.']
  ],
  [
    [0, 0, 'V', 'CHOCOLATE', 'Se hace con cacao y se vende en barras.'],
    [1, 6, 'V', 'GALLETA', 'Masa crujiente que se puede mojar en leche.'],
    [3, 0, 'H', 'CARAMELO', 'Golosina dura que se derrite en la boca y suele venir envuelta en papel.'],
    [3, 3, 'V', 'AZUCAR', 'Se obtiene de la caña y se usa para endulzar los postres.'],
    [5, 2, 'H', 'DULCE', 'Sabor característico de la miel.'],
    [7, 2, 'H', 'TARTA', 'Pastel redondo, como el de manzana con masa enrejada.']
  ],
  [
    [0, 1, 'V', 'CAMPO', 'Zona rural, en contraste con la ciudad.'],
    [0, 4, 'V', 'PAISAJE', 'Vista del entorno que se admira desde un mirador.'],
    [1, 0, 'H', 'CASCADA', 'Caída de agua de un río desde cierta altura.'],
    [3, 6, 'V', 'LAGO', 'Gran extensión de agua rodeada de tierra.'],
    [4, 0, 'H', 'MONTAÑA', 'Gran elevación del terreno con una cumbre.'],
    [6, 0, 'H', 'SENDERO', 'Camino angosto para ir a pie por el bosque.']
  ],
  [
    [0, 5, 'V', 'VENTANA', 'Abertura con vidrio que deja entrar la luz.'],
    [2, 0, 'H', 'SILLON', 'Asiento acolchado con brazos para una sola persona.'],
    [2, 0, 'V', 'SOFA', 'Asiento tapizado para dos o más personas.'],
    [2, 3, 'V', 'LLAVE', 'Se introduce en una cerradura para abrirla.'],
    [4, 2, 'H', 'CASA', 'Vivienda con techo y paredes.'],
    [6, 2, 'H', 'MESA', 'Mueble sobre el que se sirve la cena.']
  ],
  [
    [0, 7, 'V', 'MARCADOR', 'Muestra cuántos puntos lleva cada participante.'],
    [1, 4, 'V', 'TABLERO', 'Superficie donde se mueven las fichas.'],
    [2, 2, 'V', 'SUERTE', 'Se desea buena antes de empezar una partida.'],
    [2, 4, 'H', 'AZAR', 'Lo que decide el resultado al lanzar una moneda.'],
    [4, 1, 'H', 'REGLA', 'Norma que explica qué se permite al jugar.'],
    [6, 4, 'H', 'RETO', 'Desafío que alguien te propone superar.'],
    [7, 0, 'H', 'JUEGO', 'Actividad con reglas para divertirse, como el ajedrez.']
  ]
];

export function freshCross(drawIndex) {
  const board = crossBoards[drawIndex(crossBoards.length)];
  let rows = 0, cols = 0, number = 0;
  const answers = [];
  const words = board.map(([row, col, dir, answer, clue], id) => {
    rows = Math.max(rows, row + (dir === 'V' ? answer.length : 1));
    cols = Math.max(cols, col + (dir === 'H' ? answer.length : 1));
    // Two entries starting at the same cell share a printed number.
    if (!id || board[id-1][0] !== row || board[id-1][1] !== col) number++;
    answers.push(answer);
    return {id, number, row, col, dir, clue, pattern: '_'.repeat(answer.length), by: null, misses: 0};
  });
  return {cross: {rows, cols, words, scores: [0, 0], last: null, answers}};
}

export function crossView(state) {
  const {answers, ...cross} = state.cross;
  return {cross};
}

function crossError(status, message) {
  throw Object.assign(new Error(message), {status});
}

function crossNormalize(answer, length) {
  if (typeof answer !== 'string') crossError(400, 'Escribe una palabra.');
  const text = answer.trim().normalize('NFC');
  if (text.length !== length || !/^[a-zñáéíóúü]+$/i.test(text)) {
    crossError(400, `Escribe una palabra de ${length} letras.`);
  }
  // Strip vowel marks only. Ñ is a separate letter.
  return text.toUpperCase().normalize('NFD').replace(/[\u0301\u0308]/g, '').normalize('NFC');
}

// A hint and a correct answer both reveal the same cell in every crossing.
function crossReveal(cross, source, index) {
  const row = source.row + (source.dir === 'V' ? index : 0);
  const col = source.col + (source.dir === 'H' ? index : 0);
  const letter = cross.answers[source.id][index];
  for (const word of cross.words) {
    const horizontal = word.dir === 'H';
    if (horizontal ? row !== word.row : col !== word.col) continue;
    const offset = horizontal ? col - word.col : row - word.row;
    if (offset < 0 || offset >= word.pattern.length) continue;
    word.pattern = word.pattern.slice(0, offset) + letter + word.pattern.slice(offset + 1);
  }
}

export function playCross(state, me, action, input) {
  const {cross} = state;
  const id = input?.id;
  if (!Number.isInteger(id) || id < 0 || id >= cross.words.length) {
    crossError(400, 'Elige una pista del crucigrama.');
  }
  const word = cross.words[id];
  if (word.by !== null) crossError(409, 'Ya resolvieron esa palabra.');
  const passed = action === 'skipWord';
  if (!passed && action !== 'guess') crossError(400, 'La acción no es válida.');
  const correct = !passed && crossNormalize(input.answer, word.pattern.length) === cross.answers[id];

  if (correct) {
    word.by = me;
    cross.scores[me]++;
    for (let i = 0; i < word.pattern.length; i++) crossReveal(cross, word, i);
  } else if (!passed) {
    word.misses++;
    const unknown = word.pattern.indexOf('_');
    if (word.misses >= 2 && unknown !== -1) crossReveal(cross, word, unknown);
  }
  cross.last = {player: me, id, correct, passed};
  state.turn = 1 - me;
  if (cross.words.every(entry => entry.by !== null)) {
    state.phase = 'finished';
    const [a, b] = cross.scores;
    state.winner = a === b ? null : a > b ? 0 : 1;
  }
}
