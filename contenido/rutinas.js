// Cada paso: [nombre, segundos, cómo se hace, versión más suave]
// inicio + (vueltas x circuito) + final = minutos
(() => {
const DESC = ['Respira', 15, 'Suelta los hombros y prepárate para lo que viene.', ''];
const con = pasos => pasos.flatMap(p => [p, DESC]);
const e = (n, como, suave) => [n, 45, como, suave];
const sentadilla = e('Sentadilla a la silla', 'Baja como si fueras a sentarte, toca la silla y sube.', 'Siéntate del todo y ayúdate con las manos.');
const pared = e('Flexiones en la pared', 'Manos en la pared a la altura del pecho. Acerca el cuerpo y empuja.', 'Párate más cerca de la pared.');
const puente = e('Puente de glúteos', 'De espalda, pies apoyados. Sube la cadera, aprieta y baja lento.', 'Sube solo hasta donde sea cómodo.');
const marcha = e('Marcha en el lugar', 'Sube las rodillas alternando y mueve los brazos.', 'Levanta apenas los pies.');
const remo = e('Remo con botellas', 'Inclínate un poco con la espalda recta y lleva las botellas a la cintura.', 'Hazlo sin peso.');
const plancha = e('Plancha con rodillas', 'Antebrazos y rodillas en el suelo, abdomen firme. Respira.', 'Descansa cada 10 segundos o hazla contra la pared.');
const pasoLado = e('Pasos al lado', 'Da pasos amplios de lado a lado, con brazos arriba y abajo.', 'Pasos cortos, manos en la cintura.');
const talones = e('Subir talones', 'Apoyada en una silla, sube y baja los talones lento.', 'Sube menos y afírmate con las dos manos.');
window.RUTINAS = [
  { id: 'suave', nombre: 'Suave para días hinchada', min: 10, nivel: 'Muy suave', equipo: 'Una manta o mat', vueltas: 1,
    inicio: [['Respiración profunda', 60, 'Sentada o de espalda. Inhala por la nariz y suelta largo por la boca.', '']],
    circuito: [
      ['Gato y vaca', 90, 'En cuatro apoyos, arquea y redondea la espalda lento.', 'Hazlo sentada, con las manos en las rodillas.'],
      ['Rodillas al pecho', 90, 'De espalda, abraza las rodillas y mécete suave.', 'Una pierna a la vez.'],
      ['Giro acostada', 120, 'De espalda, deja caer las rodillas a un lado. Cambia a la mitad.', 'Pon un cojín bajo las rodillas.'],
      ['Postura del niño', 90, 'Siéntate sobre los talones y estira los brazos adelante.', 'Pon un cojín bajo el pecho.'],
      ['Caminar en el lugar', 90, 'Paso tranquilo, hombros sueltos.', 'Balancéate de un pie al otro.']],
    final: [['Descanso', 60, 'De espalda, una mano en la guata. Respira.', '']] },
  { id: 'corta', nombre: 'Cortita en casa', min: 10, nivel: 'Suave', equipo: 'Una silla', vueltas: 2,
    inicio: [['Entrar en calor', 60, 'Mueve hombros, cadera y tobillos en círculos.', '']],
    circuito: con([sentadilla, pared, marcha, puente]),
    final: [['Estirar', 60, 'Estira piernas y espalda sin rebotar.', '']] },
  { id: 'media', nombre: 'Cuerpo completo', min: 20, nivel: 'Medio', equipo: 'Una silla y dos botellas de agua', vueltas: 3,
    inicio: [['Entrar en calor', 120, 'Marcha en el lugar y mueve los brazos en círculos.', '']],
    circuito: con([sentadilla, remo, pasoLado, puente, pared]),
    final: [['Estirar', 180, 'Piernas, espalda, pecho y cuello. Con calma.', '']] },
  { id: 'larga', nombre: 'Fuerza con calma', min: 30, nivel: 'Medio', equipo: 'Una silla, mat y dos botellas de agua', vueltas: 4,
    inicio: [['Entrar en calor', 180, 'Marcha en el lugar, círculos de brazos y cadera.', '']],
    circuito: con([sentadilla, remo, talones, puente, plancha, pasoLado]),
    final: [['Estirar', 180, 'Piernas, espalda, pecho y cuello. Con calma.', '']] }
];
})();

// Plan de caminatas: [minutos, días a la semana]. Solo se sube si tú quieres.
window.CAMINATAS = [[5, 3], [5, 4], [10, 3], [10, 4], [15, 4], [20, 4], [20, 5], [30, 5]];
