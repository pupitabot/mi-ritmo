// Lo que dice la app. Tono: cálido y cercano, frases cortas, sin culpa.
window.MENSAJES = {
  saludos: { manana: 'Buenos días', tarde: 'Buenas tardes', noche: 'Buenas noches' },
  // Uno por día, van rotando
  inicio: [
    'Vamos de a poco. Hoy también cuenta.',
    'No tiene que salir perfecto para que sirva.',
    '¿Qué te haría bien hoy?',
    'Una cosa pequeña es suficiente para partir.',
    'Come tranquila, muévete como puedas, descansa.',
    'Lo que hiciste ayer ya suma. Hoy es otro día.',
    'Tu ritmo está bien.',
    'Si el día viene pesado, elige una sola cosa.'
  ],
  hinchada: [
    'Qué incómodo. Hoy el número no cuenta mucho.',
    'La hinchazón pasa. Ropa cómoda y con calma.',
    'Hoy cuídate suave. Lo demás puede esperar.'
  ],
  animoBajo: [
    'Hoy costó, y está bien. Mañana seguimos.',
    'Gracias por anotarlo igual. Hoy basta con descansar.'
  ],
  volver: 'Qué bueno verte. Partimos desde hoy.',
  peso: 'Anotado. Miremos la semana completa, no solo el día.',
  pesoHinchada: 'Anotado. Con hinchazón, la balanza se mueve sola.',
  comida: 'Anotado.',
  comidaHinchada: 'Qué lata. Queda anotado para ir viendo qué te cae mal.',
  ejercicio: n => `${n} minutos de movimiento. Eso ya es tuyo.`,
  caminata: ['Saliste. Eso era lo más difícil.', 'Listo, ya caminaste. Qué bien.', 'Un ratito afuera también cuenta.'],
  planCaminata: 'Si hoy no sale, mañana se puede.',
  planListo: 'Cumpliste tu semana de caminatas. Quedarte en este nivel también está perfecto.',
  pistasFaltan: 'Anota lo que comes y marca los días hinchada. Con unas semanas empiezan a aparecer pistas.',
  pistasNada: 'Por ahora ninguna comida se repite más en los días hinchada.',
  habitosListos: 'Hiciste todo lo que querías hoy. Qué lindo.',
  sinPeso: 'Cuando quieras, anota tu primera medida. No hay apuro.',
  sinComidas: 'Todavía no anotas nada este día.',
  sinMovimiento: 'Una caminata corta también cuenta.',
  finRutina: 'Terminaste. ¿Cómo te sentiste?'
};
