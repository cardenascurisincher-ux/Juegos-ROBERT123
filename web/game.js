const packs={
conectar:[
['Un pequeño detalle','Cuenta qué detalle de la otra persona te hizo sonreír últimamente.'],
['Nuestro mejor recuerdo','Elige un recuerdo compartido que te gustaría revivir y explica por qué.'],
['Así me cuidas','Completa esta frase: «Me siento acompañado cuando tú…».'],
['Un plan pendiente','Propón un plan sencillo que te gustaría compartir en las próximas semanas.'],
['Gracias por eso','Agradece algo cotidiano que la otra persona hace y que quizá das por sentado.'],
['Algo por descubrir','Comparte una afición o un sueño que te apetezca explorar. Tú eliges cuánto contar.'],
['Nuestra banda sonora','Elige una canción que te recuerde a ustedes y cuenta qué momento te trae a la memoria.'],
['Un domingo ideal','Describan por turnos cómo sería un domingo perfecto juntos, sin preocuparse por hacer grandes planes.'],
['Tres palabras','Elige tres palabras bonitas que describan a la otra persona y explica una de ellas.'],
['Una primera vez','Recuerda algo que aprendieron o hicieron por primera vez juntos. ¿Lo repetirían?'],
['Pequeña celebración','Inventen un brindis con agua o jugo para celebrar algo bueno de esta semana. También pueden decirlo sin bebida.'],
['Una buena pregunta','Pregúntale algo que te gustaría conocer mejor de su día a día. La otra persona decide cuánto compartir.']
],
reir:[
['Anuncio imposible','Inventa un anuncio de veinte segundos para vender un objeto imaginario completamente inútil.'],
['La voz del narrador','Narra una situación cotidiana como si fuera el momento decisivo de una película.'],
['Premio extraordinario','Entrega un premio imaginario a la otra persona por un talento cotidiano y divertido.'],
['Historia por turnos','Inventen una historia alternando una frase cada uno. Debe aparecer un pingüino con trabajo de oficina.'],
['Menú de otro planeta','Presenta tres platos inventados de un restaurante extraterrestre y describe su especialidad.'],
['Pronóstico de pareja','Da un pronóstico del tiempo para una tarde juntos: quizá haya lluvia de chistes o una ola de ganas de descansar.'],
['Drama por una galleta','Cuenta una tragedia completamente inventada sobre la última galleta de la caja.'],
['El traductor','Inventa una palabra en un idioma imaginario. La otra persona propone qué podría significar.'],
['Superpoder doméstico','Elige un superpoder inútil para las tareas de casa y explica por qué salvaría el mundo.'],
['Título de película','Inventen el título y el eslogan de una comedia sobre su última salida juntos.'],
['Una entrevista seria','Haz de periodista y entrevista a un cojín, una taza o cualquier objeto cercano como si fuera una celebridad.'],
['Tres sonidos','Imita tres sonidos cotidianos con la voz y deja que la otra persona intente adivinarlos.']
],
atreverse:[
['Sin apartar la mirada','Si ambos aceptan, mírense a los ojos durante diez segundos. Cualquiera puede parar cuando quiera.'],
['Un cumplido directo','Di un cumplido sincero que normalmente te daría un poco de vergüenza expresar.'],
['Invitación especial','Invita a la otra persona a una cita con una presentación teatral. Puede aceptar o proponer otro plan.'],
['Serenata improvisada','Inventa y canta dos versos sobre un momento divertido que hayan compartido.'],
['Cariño a elección','Propón un gesto de cariño y háganlo solo si ambos lo desean. Decir que no también está bien.'],
['Una petición bonita','Expresa algo sencillo que te gustaría compartir más a menudo. La otra persona puede conversar sobre ello sin comprometerse.'],
['El baile imaginario','Si les apetece, hagan un pequeño baile con las manos durante quince segundos. Cada uno inventa un movimiento.'],
['Tu mejor pose','Inventa una pose de estrella de cine. No hace falta tomar ni compartir ninguna foto.'],
['Carta de una frase','Dedica una frase bonita a la otra persona como si estuvieras escribiendo una carta.'],
['A un suspiro','Acérquense despacio, sin besarse. Mantengan la mirada cinco segundos y pregúntense si quieren un beso.'],
['Solo para tus oídos','Susurra una frase que te encantaría escuchar en una noche a solas. A distancia, dila en voz baja.'],
['Beso a la carta','Propón tres lugares para un beso, como la mejilla, el cuello o la mano. Tu pareja elige uno o pasa.']
]};
export const categories={conectar:{label:'Conectar',symbol:'♡'},reir:{label:'Reír',symbol:'✧'},atreverse:{label:'Atreverse',symbol:'⚡'}};
export const cards=Object.entries(packs).flatMap(([category,items])=>items.map(([title,text],i)=>({id:`${category}-${i}`,category,title,text})));
export function shuffle(items,random=Math.random){const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy}
export class Game{
 constructor({names,selected,rounds},random=Math.random){
  if(!Array.isArray(selected)||!selected.length||selected.some(x=>!categories[x]))throw new Error('Elijan al menos un tipo de reto.');
  if(![6,12,18].includes(Number(rounds)))throw new Error('Elijan una duración válida.');
  this.names=[0,1].map(i=>String(names?.[i]??'').trim().slice(0,22)||`Persona ${i+1}`);
  this.deck=shuffle(cards.filter(c=>selected.includes(c.category)),random).slice(0,Number(rounds));this.index=0;this.completed=0;this.passed=0;
 }
 get current(){return this.deck[this.index]??null}get finished(){return this.index>=this.deck.length}get player(){return this.names[this.index%2]}get total(){return this.deck.length}
 advance(result){if(this.finished)return false;if(!['complete','pass'].includes(result))throw new Error('Resultado inválido');if(result==='complete')this.completed++;else this.passed++;this.index++;return true}
}
