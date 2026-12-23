import {duelGlyphs} from './illustrations.js';
const glyphs={
...duelGlyphs,
search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
flag:'<path d="M5 21V3m0 1c5-5 9 4 15 0v10c-6 4-10-5-15 0"/>',
mines:'<circle cx="12" cy="12" r="7"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M9 11l2-2"/>',
cross:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18M4 4l4 4M16 16l4 4"/>',
help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.5 1.5c-.9 1.1-2 1.2-2 2.6M12 16.8v.1"/>',
key:'<circle cx="8" cy="9" r="5"/><path d="M11.7 12.7 20 21m-3-3 2.5-2.5M14 15l2-2"/>',
dice:'<rect x="3" y="3" width="18" height="18" rx="5"/><path stroke-width="3.2" d="M8 8h.01M16 16h.01M12 12h.01"/>',
cards:'<path d="m6 18-2 1L1.8 6l9-2 .5 2.2"/><rect x="8" y="4" width="12" height="17" rx="2" transform="rotate(12 14 12)"/><path d="m12 12 1.6 2 3-3"/>',
phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18.5h2"/>',
person:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',
people:'<circle cx="9" cy="8" r="3.6"/><path d="M2 20a7 7 0 0 1 14 0M16 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 5 5"/>',
plus:'<path d="M12 4v16M4 12h16"/>',
check:'<path stroke-width="2.6" d="m5 12 4 4L19 6"/>',
copy:'<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5V4a2 2 0 0 0-2-2H5a3 3 0 0 0-3 3v8a2 2 0 0 0 2 2h1"/>',
close:'<path d="m6 6 12 12M18 6 6 18"/>',
crown:'<path d="m2 6 5 4 5-7 5 7 5-4-3 11H5ZM6 21h12"/>',
heart:'<path d="M12 21C4 15 2 12 2 8.5 2 2.5 9 1 12 6c3-5 10-3.5 10 2.5C22 12 20 15 12 21Z"/>',
wa:'<path d="M3 21l1.4-5A9.5 9.5 0 1 1 8 19.6Z"/><path stroke="none" fill="currentColor" d="M8 6.9c.5-.4 1.3-.4 1.6.2l1.1 2.4c.3.6-.3 1.1-.8 1.7.8 1.6 1.8 2.4 3.3 3.1.6-.6 1-1.7 1.7-1.4l2.4 1.1c.8.4.4 1.6-.2 2.3-1.4 1.7-5.4.4-8.1-2.6-2.5-2.9-2.9-5.6-1-6.8Z"/>',
exit:'<path d="M11 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6M10 12h11m-4-4 4 4-4 4"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
flame:'<path fill="currentColor" stroke="none" d="M12 1c1 5-6 6-4 12-2-1-2-3-2-4-5 7 0 14 6 14 9 0 13-11 4-17 1 3 0 4-1 4 0-4-1-7-3-9Z"/>'
}
export const icon=(type,size=20)=>`<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">${glyphs[type]||''}</svg>`;
export const stakes={
 beso:['Beso lento','Dense un beso de diez segundos donde ambos elijan. A distancia, mándense un beso al aire.','#ff6189','<path fill="currentColor" d="M2 20Q10 18 15 13Q19 9 24 15Q29 9 34 13Q39 18 46 20C39 42 9 42 2 20Z"/><path fill="#751e4c" d="M3 20Q14 22 19 19L24 21 29 19Q37 22 45 20Q24 33 3 20"/><path fill="none" stroke="#ffc4d9" stroke-width="2.6" stroke-linecap="round" d="M16 29Q22 32 28 30M15 16l3-1"/>'],
 prenda:['Una prenda','Quien pierda elige una prenda para quitarse en privado. Puede ser un accesorio. Sin fotos ni video.','#be94ff','<path d="M17 5Q24 14 31 5L45 13 39 23 34 20 35 41H13L14 20 9 23 3 13Z" fill="currentColor"/><path stroke="#8055cc" fill="none" stroke-width="2" d="m14 20 1-6m19 6-1-6M13 37h22M16 6q8 12 16 0"/><path fill="#f9dfff" d="M24 30Q14 23 20 21Q22 20 24 23Q26 20 28 21Q34 23 24 30"/>'],
 brindis:['Vaso lleno','Brinden con un vaso lleno de agua o jugo y digan un deseo atrevido. Beban a su ritmo, sin obligación de acabarlo.','#ffa754','<path d="M8 9H38L34 41H12Z" fill="#ffe0ac"/><path d="M11 18H35L32 38H14Z" fill="currentColor"/><path d="m25 25 5-20 8-2" stroke="#fc7d72" stroke-width="3.4" stroke-linecap="round" fill="none"/><path d="M8 20a10 10 0 1 1 10-10H8Z" fill="#ffbd45"/><path d="M7 16 4 13m3-5-3-2m7 1 2-3" stroke="#fff5bd" stroke-width="2"/><path d="m13 22 7-2 2 7-7 2Zm10 8 6-3 3 6-6 3Z" fill="#fff" opacity=".68"/>'],
 pose:['Pose atrevida','Elijan una pose íntima y cómoda para abrazarse durante veinte segundos. A distancia, describan cómo sería.','#ff82ac','<path d="M22 39C5 28 2 20 3 14 5 4 16 4 22 11 31 1 44 9 40 21 39 27 29 36 22 39Z" fill="currentColor"/><path d="M10 17Q11 11 16 12" stroke="#ffdaec" stroke-width="3.5" stroke-linecap="round" fill="none"/><path d="m35 19 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#ffe6b4"/>'],
 masaje:['Masaje','Regala un masaje de un minuto en los hombros o las manos, según prefiera tu pareja. A distancia, guíalo con tu voz.','#6ce2cf','<path d="M5 34q-2-6 10-6h17q11 0 11 6t-11 6H15Q5 40 5 34" fill="currentColor"/><path d="M10 23q0-5 9-5h10q10 0 10 5t-9 5H19q-9 0-9-5" fill="#98f8da"/><path d="M15 14q0-5 9-5t9 5-9 4-9-4" fill="#d0ffe9"/><path fill="#3bb69c" d="M24 17Q15 11 7 13q1 8 17 4m0 0Q27 5 42 5q-3 13-18 12"/>'],
 baile:['Baile privado','Elige una canción y dedica a tu pareja treinta segundos de baile coqueto. También puedes tararearla con voz seductora.','#ff8c5b','<path fill="currentColor" d="M15 10 40 4V32a8 6-20 1 1-5-6V15l-15 4v17a8 6-20 1 1-5-6Z"/><path fill="#ffdf8b" d="m8 8 2 6 5 2-5 2-2 6-2-6-5-2 5-2ZM27 22l1 3 4 1-4 1-1 4-1-4-3-1 3-1Z"/>'],
 secreto:['Confesión','Cuenta al oído una fantasía romántica o algo que te gustaría probar en pareja. Tú decides cuánto compartir.','#8fbaff','<path d="M5 10h38v28H5Z" fill="currentColor"/><path d="m5 38 19-17 19 17" fill="#7094ec"/><path d="m5 10 19 17 19-17" fill="#cedaff"/><path d="M24 31C7 20 20 15 24 21 28 15 41 20 24 31" fill="#fe658b"/>'],
 libre:['A su gusto','Acuerden en privado un reto que les apetezca a los dos antes de jugar. Pueden cambiar de idea cuando quieran.','#f9dc84','<path d="M18 5 22 19 36 23 22 27 18 42 14 27 1 23 14 19ZM37 2l2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM37 29l2 5 5 2-5 1-2 6-2-6-5-1 5-2Z" fill="currentColor"/>']
};
export function art(id){return `<svg aria-hidden="true" class="pic" viewBox="0 0 48 48" style="color:${stakes[id][2]}">${stakes[id][3]}</svg>`}
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function die(n,i,spin=false){
 const points=[[],[5],[3,7],[3,5,7],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]][n]||[];
 return `<div class="die d${i} ${spin?'spin':''}" role="img" aria-label="${n?'Dado '+n:'Dado sin lanzar'}">${n?Array.from({length:9},(_,p)=>'<i class="'+(points.includes(p+1)?'pip':'')+'"></i>').join(''):icon('heart',36)}</div>`;
}
export const games={
 dice:['Duelo de dados','Dados','Marca los seis números antes que tu pareja. Si repites, pasa el turno.','dados suerte azar'],
 cross:['CruciLetras','CruciLetras','Resuelvan el crucigrama por turnos. Cada palabra acertada suma un punto.','crucigrama palabras cruciletras letras'],
 mines:['Buscaminas','Buscaminas','Encuentra 25 de las 49 minas para ganar. Cada mina te da otro turno.','buscaminas minas bombas'],
 cards:['Cartas en pareja','Cartas','Descubran cartas de conexión, humor y coqueteo. Pueden pasar cuando quieran.','cartas preguntas'],
 chess:['Ajedrez','Ajedrez','Quien empieza juega con blancas. Gana dando jaque mate al rey rival.','chess tablero estrategia'],
 tictac:['Tres en raya','Tres en raya','Forma una línea de tres con tu símbolo en horizontal, vertical o diagonal.','michi equis ceros gato tic tac toe'],
 connect:['Conecta cuatro','Conecta 4','Suelta una ficha en la columna que elijas. Alinea cuatro para ganar.','conecta 4 cuatro en raya fichas'],
 memory:['Memoria en pareja','Memoria','Voltea dos cartas. Cada par te da un punto y otro turno. Hay ocho pares.','pares parejas cartas iguales'],
 wheel:['Ruleta de retos','Ruleta','Con SÍ te toca el reto. Con NO te salvas. Con AMBOS lo hacen juntos. Si sale REPITE, ¡vuelve a girar!','azar girar desafios'],
 questions:['Preguntas para parejas','Preguntas','Diez preguntas para conocerse mejor. Conversen en privado o pasen a la siguiente.','conversar conocer pareja amor'],
 naval:['Batalla naval','Batalla naval','Descubre la flota rival. Gana quien hunda los cuatro barcos primero.','barcos hundir flota mar'],
 hangman:['Ahorcado','Ahorcado','Una palabra para cada uno y seis errores posibles. Adivinen por turnos.','letras palabra adivinar'],
 rps:['Piedra, papel o tijera','Piedra, papel o tijera','Elijan en secreto. Revelen sus jugadas juntos. Gana quien venza en tres manos.','piedra papel tijeras yan ken po cachipun'],
 quiz:['Duelo de conocimientos','Conocimientos','¿Quién sabe más? Respondan cinco preguntas cada uno. Cada acierto vale un punto.','trivia quiz cultura general preguntas saber'],
};
export const gameName=g=>games[g]?.[0]??'Juego no disponible';
export const cardsArt=`<div class="deckArt" aria-hidden="true"><i>${icon('flame',74)}</i><i>${icon('heart',80)}</i><i>✦</i></div>`;
