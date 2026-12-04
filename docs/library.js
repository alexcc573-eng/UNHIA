const UNHIA_LIBRARY = [
  {
    id: 'docencia-sesion',
    area: 'docencia',
    type: 'Sesión',
    title: 'Diseña una sesión de aprendizaje',
    description:
      'Organiza una clase coherente, participativa y evaluable a partir de una competencia y una evidencia concreta.',
    steps: [
      'Define el contexto, el grado, la duración y la competencia que se trabajará.',
      'Describe la evidencia esperada y el criterio con el que se observará el aprendizaje.',
      'Planifica actividades conectadas para el inicio, el desarrollo y el cierre.',
      'Incluye preguntas de retroalimentación, apoyos para distintas necesidades y materiales disponibles.',
      'Revisa que las actividades, la evidencia y la evaluación estén alineadas.'
    ],
    template: `Actúa como especialista en planificación educativa. Diseña una sesión de aprendizaje con estos datos:

- Área o curso: [área]
- Grado o nivel: [grado]
- Tema o situación: [tema]
- Competencia o aprendizaje esperado: [competencia]
- Evidencia final: [producto o desempeño]
- Duración: [minutos]
- Recursos disponibles: [recursos]
- Necesidades del grupo: [características o apoyos]

Presenta: propósito en lenguaje claro; criterio de evaluación observable; secuencia de inicio, desarrollo y cierre con tiempos; preguntas para activar saberes previos y promover reflexión; una estrategia de retroalimentación; materiales; y una alternativa de apoyo para quien necesite más acompañamiento. Usa una tabla para la secuencia. Verifica al final que cada actividad contribuya a la evidencia y no inventes condiciones que no fueron indicadas.`
  },
  {
    id: 'docencia-examen',
    area: 'docencia',
    type: 'Examen',
    title: 'Crea un examen equilibrado',
    description:
      'Construye una evaluación con dificultad gradual, criterios claros y respuestas justificadas.',
    steps: [
      'Delimita los aprendizajes y contenidos que realmente fueron trabajados.',
      'Distribuye preguntas por aprendizaje y nivel de dificultad antes de redactarlas.',
      'Combina formatos adecuados al propósito y evita enunciados ambiguos.',
      'Prepara la clave, el puntaje y una explicación breve para cada respuesta.',
      'Comprueba cobertura, tiempo estimado, lenguaje y puntaje total.'
    ],
    template: `Actúa como docente evaluador. Elabora un examen usando únicamente la información siguiente:

- Curso y nivel: [curso y nivel]
- Aprendizajes a evaluar: [lista]
- Contenidos trabajados: [lista]
- Duración: [minutos]
- Puntaje total: [puntaje]
- Cantidad y tipo de preguntas: [por ejemplo, 6 de opción múltiple y 2 de desarrollo]
- Dificultad deseada: [básica, intermedia y avanzada]

Primero crea una tabla de especificaciones que relacione aprendizaje, dificultad, número de preguntas y puntaje. Luego redacta el examen con instrucciones breves. Incluye una clave separada con respuesta correcta, puntaje y justificación. En las preguntas de desarrollo, agrega criterios de corrección. Evita pistas involuntarias, dobles negaciones y contenidos no declarados. Termina verificando que los puntajes sumen exactamente el total.`
  },
  {
    id: 'docencia-rubrica',
    area: 'docencia',
    type: 'Rúbrica',
    title: 'Construye una rúbrica observable',
    description:
      'Convierte criterios generales en descriptores que permiten evaluar y retroalimentar con consistencia.',
    steps: [
      'Describe el producto o desempeño que se evaluará y quién lo realizará.',
      'Selecciona pocos criterios relevantes y asigna un peso a cada uno.',
      'Redacta niveles con conductas o rasgos observables, no con adjetivos vagos.',
      'Comprueba que cada nivel muestre una progresión real del mismo criterio.',
      'Añade un espacio para evidencia, retroalimentación y siguiente mejora.'
    ],
    template: `Diseña una rúbrica analítica para evaluar:

- Producto o desempeño: [producto]
- Nivel o público: [nivel]
- Propósito de la actividad: [propósito]
- Criterios indispensables: [criterios]
- Número y nombre de niveles: [por ejemplo, 4: inicio, proceso, logro esperado y destacado]
- Puntaje o ponderación total: [total]

Entrega una tabla con un criterio por fila. Para cada criterio incluye peso, descriptor observable en cada nivel y puntaje. Los descriptores deben señalar qué evidencia se observa, mantener el mismo foco entre niveles y evitar expresiones como “bien”, “regular” o “excelente” sin explicación. Añade una guía corta para calcular el resultado y tres preguntas de retroalimentación que ayuden al estudiante a mejorar.`
  },
  {
    id: 'estudio-tarea',
    area: 'estudio',
    type: 'Tarea',
    title: 'Desarrolla una tarea con alcance claro',
    description:
      'Transforma una consigna amplia en un plan de trabajo verificable sin perder requisitos ni límites.',
    steps: [
      'Copia la consigna completa y separa entregables, criterios, restricciones y fecha.',
      'Identifica qué información ya tienes y qué necesitas investigar o preguntar.',
      'Define un alcance realista y divide el trabajo en bloques pequeños.',
      'Elabora un borrador propio apoyado en fuentes permitidas y registra cada referencia.',
      'Compara el resultado final con la consigna antes de entregar.'
    ],
    template: `Ayúdame a planificar y desarrollar esta tarea sin inventar datos ni escribir por mí aquello que debo sustentar personalmente.

- Consigna completa: [pegar consigna]
- Curso: [curso]
- Fecha de entrega: [fecha]
- Formato y extensión: [requisitos]
- Criterios de evaluación: [criterios]
- Material disponible: [apuntes, lecturas o enlaces]
- Lo que ya avancé: [avance]

Primero separa en una lista: entregables, requisitos obligatorios, límites y dudas que debo aclarar. Propón después un alcance concreto, un esquema y un plan por etapas con tiempos. Para cada sección, formula preguntas que me ayuden a producir el contenido con mis propias ideas y señala qué fuente o evidencia necesito. Al final crea una lista de control basada exclusivamente en la consigna.`
  },
  {
    id: 'estudio-informe',
    area: 'estudio',
    type: 'Informe',
    title: 'Estructura un informe académico',
    description:
      'Ordena evidencias y argumentos en un informe claro, trazable y adecuado a su audiencia.',
    steps: [
      'Aclara el propósito, la pregunta central, la audiencia y el formato solicitado.',
      'Clasifica tus notas y fuentes según la sección que respaldan.',
      'Formula una idea principal por apartado y enlázala con evidencia verificable.',
      'Redacta introducción y conclusiones después de organizar el cuerpo.',
      'Revisa citas, coherencia, anexos y correspondencia entre objetivo y conclusión.'
    ],
    template: `Actúa como tutor de escritura académica y ayúdame a estructurar un informe.

- Tema: [tema]
- Propósito o pregunta central: [propósito]
- Audiencia: [audiencia]
- Formato requerido: [secciones, extensión y estilo de citas]
- Evidencia o fuentes disponibles: [lista]
- Hallazgos o ideas propias: [notas]

Propón un título preciso y un índice razonado. Para cada sección indica su objetivo, idea central, evidencia que debo incorporar y una frase de enlace con la siguiente sección. Luego ofrece un modelo breve de párrafo que distinga afirmación, evidencia e interpretación, usando marcadores [CITA PENDIENTE] cuando falte una referencia. No inventes autores, cifras ni resultados. Finaliza con una lista de revisión de contenido, citas y presentación.`
  },
  {
    id: 'estudio-examen',
    area: 'estudio',
    type: 'Estudio',
    title: 'Organiza tu estudio para un examen',
    description:
      'Convierte el temario y el tiempo disponible en práctica activa, repasos y comprobaciones de avance.',
    steps: [
      'Reúne el temario, la fecha, el tipo de examen y tus materiales reales.',
      'Haz un diagnóstico breve para detectar temas fuertes, medios y débiles.',
      'Distribuye sesiones cortas con recuperación activa y repaso espaciado.',
      'Alterna explicación, ejercicios y mini pruebas sin mirar las respuestas.',
      'Ajusta el plan según errores y reserva un repaso ligero antes del examen.'
    ],
    template: `Crea un plan de estudio activo para este examen:

- Fecha y hora del examen: [fecha]
- Temario: [temas]
- Tipo de preguntas: [tipo]
- Tiempo disponible por día: [tiempo]
- Materiales: [materiales]
- Temas que domino: [temas]
- Temas que me cuestan: [temas]

Organiza un calendario diario hasta la fecha del examen. En cada bloque indica objetivo, duración, técnica activa y evidencia de que aprendí. Incluye recuperación sin apuntes, práctica intercalada, repasos espaciados y al menos dos mini simulacros. Genera cinco preguntas diagnósticas basadas solo en el temario y deja las respuestas en una sección separada. Añade una regla para reprogramar temas según mis errores y evita recomendar únicamente releer o subrayar.`
  },
  {
    id: 'investigacion-pregunta',
    area: 'investigacion',
    type: 'Pregunta',
    title: 'Formula tu pregunta y objetivos',
    description:
      'Delimita un problema investigable y alinea la pregunta con objetivos claros y alcanzables.',
    steps: [
      'Describe la situación problemática y la evidencia que muestra que merece estudiarse.',
      'Delimita población, lugar, periodo y fenómeno o variables de interés.',
      'Elige el alcance posible sin atribuir causalidad que el diseño no pueda demostrar.',
      'Redacta una pregunta principal y un objetivo general con la misma intención.',
      'Deriva objetivos específicos que produzcan resultados necesarios para responderla.'
    ],
    template: `Actúa como asesor metodológico. Ayúdame a formular una investigación a partir de:

- Situación problemática: [descripción]
- Evidencia disponible del problema: [evidencia]
- Población o unidad de análisis: [población]
- Lugar y periodo: [delimitación]
- Fenómeno, categorías o variables: [elementos]
- Recursos y acceso disponibles: [condiciones]
- Enfoque tentativo: [cualitativo, cuantitativo, mixto o por definir]

Propón tres versiones viables de la pregunta y explica la diferencia de alcance entre ellas. Para la opción más coherente, redacta un objetivo general y de dos a cuatro objetivos específicos, usando verbos observables y manteniendo la misma población, lugar y periodo. Señala supuestos, conceptos que debo definir y datos que aún faltan. No uses verbos causales si las condiciones descritas solo permiten explorar, describir o relacionar.`
  },
  {
    id: 'investigacion-matriz',
    area: 'investigacion',
    type: 'Matriz',
    title: 'Construye una matriz de fuentes',
    description:
      'Extrae información comparable de fuentes reales para detectar coincidencias, límites y vacíos.',
    steps: [
      'Reúne las fuentes completas y confirma que puedes identificar su procedencia.',
      'Define campos de extracción conectados con tu pregunta de investigación.',
      'Registra propósito, método, muestra, hallazgos, límites y aporte de cada fuente.',
      'Distingue lo que la fuente declara de tu interpretación personal.',
      'Compara patrones y vacíos sin atribuir datos que no aparecen en los textos.'
    ],
    template: `Organiza una matriz de revisión usando exclusivamente las fuentes que pegaré o adjuntaré.

- Pregunta de investigación: [pregunta]
- Conceptos o categorías de interés: [categorías]
- Fuentes disponibles: [referencias o textos]
- Estilo de cita requerido: [estilo]

Crea una tabla con: referencia verificable, propósito, contexto, enfoque o diseño, participantes o corpus, técnica de recolección, hallazgos relevantes, limitaciones declaradas, aporte a mi pregunta y cita textual breve con página cuando esté disponible. Escribe “no informado” cuando un dato no aparezca; no lo completes por inferencia. Después compara convergencias, contradicciones y vacíos, diferenciando claramente el contenido de las fuentes de tu análisis. Termina con preguntas para orientar la siguiente búsqueda.`
  },
  {
    id: 'investigacion-metodo',
    area: 'investigacion',
    type: 'Método',
    title: 'Traza un plan metodológico viable',
    description:
      'Conecta objetivos, participantes, técnicas, análisis y ética en un plan realizable con los recursos disponibles.',
    steps: [
      'Confirma que el enfoque y el diseño pueden responder cada objetivo planteado.',
      'Define población, selección de participantes y acceso real al campo o a los datos.',
      'Asigna una técnica e instrumento pertinente a cada información necesaria.',
      'Planifica el análisis, los controles de calidad y el resguardo ético de los datos.',
      'Evalúa tiempo, permisos, recursos, límites y alternativas antes de ejecutar.'
    ],
    template: `Ayúdame a elaborar un plan metodológico coherente y viable.

- Pregunta y objetivos: [pregunta y objetivos]
- Enfoque y diseño tentativos: [enfoque y diseño]
- Población o unidad de análisis: [población]
- Acceso posible y recursos: [acceso, equipo, tiempo y presupuesto]
- Variables o categorías: [elementos]
- Requisitos éticos o institucionales conocidos: [requisitos]

Presenta una matriz que vincule cada objetivo con la información necesaria, fuente o participante, técnica, instrumento y forma de análisis. Después justifica el enfoque, propone criterios de inclusión y exclusión, explica una estrategia de selección o muestreo sin inventar un tamaño definitivo, y describe un procedimiento por fases. Incluye consentimiento, privacidad, seguridad de datos, posibles sesgos, controles de calidad, limitaciones y un plan alternativo si el acceso principal falla. Marca las decisiones que requieren aprobación del asesor o comité correspondiente.`
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = UNHIA_LIBRARY;
}

if (typeof window !== 'undefined') {
  window.UNHIA_LIBRARY = UNHIA_LIBRARY;
}
