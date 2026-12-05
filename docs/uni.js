"use strict";

(() => {
  const startQuestion = "Quiero crear un prompt";
  const newQuestion = "Quiero empezar otro prompt";
  const stopQuestion = "Salir del creador de prompts";
  const image = /\b(imagen(?:es)?|ilustracion(?:es)?|fotografia|foto|logo(?:tipo)?|afiche|poster|portada|infografia|dibujo|avatar|retrato|render)\b/;
  const create = /\b(?:cre[ae]\w*|gener\w*|arm\w*|disen\w*|constru\w*|haz(?:me)?|hag\w*|escrib\w*|redact\w*|elabor\w*|prepar\w*|ayuda\w*|quiero|quisiera|necesito|busco|traduc\w*|resum\w*|analiz\w*|planific\w*|compar\w*|organiz\w*|propon\w*|explica\w*)\b/;
  const prompt = /\bprompts?\b/;

  function normalize(text) {
    return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function clean(text) {
    return text.replace(/\s+/g, " ").replace(/^[\s¿¡:;,]+|[\s.!?;,]+$/g, "").trim();
  }

  const fields = [
    { id: "audience", label: "Público o destinatario", key: /^(?:(?:publico(?: objetivo)?|audiencia|destinatari[oa]s?|nivel|para quien)\s*[:=]\s*|para (?=(?:mis |los |las |un grupo de )?(?:estudiantes|alumnos|docentes|ninos|ninas|adultos|principiantes)\b))/ },
    { id: "tone", label: "Tono", key: /^(?:tono\s*[:=]\s*|(?:con|en) (?:un )?tono\s+)/ },
    { id: "style", label: "Estilo visual", key: /^(?:(?:cambia|reemplaza) (?:el )?estilo (?:a|por)\s+|estilo\s*[:=]\s*|(?:con |en |de )?(?:un )?estilo\s+(?:de\s+)?)/ },
    { id: "background", label: "Fondo", key: /^(?:(?:cambia|reemplaza) (?:el )?fondo (?:a|por)\s+|fondo\s*[:=]\s*|(?:con |quiero (?:un )?)fondo\s+)/ },
    { id: "lighting", label: "Iluminación", key: /^(?:iluminacion\s*[:=]\s*|con (?:una )?iluminacion\s+)/ },
    { id: "colors", label: "Paleta", key: /^(?:colores|paleta)\s*[:=]\s*/ },
    { id: "format", label: "Formato de entrega", key: /^(?:formato\s*[:=]\s*|(?:cambia (?:el )?formato a |en formato )|en (?=(?:una tabla|una lista|vinetas|markdown|json|pdf|csv)\b))/ },
    { id: "length", label: "Extensión o duración", key: /^(?:extension|duracion|longitud)\s*[:=]\s*/ },
    { id: "context", label: "Contexto", key: /^(?:contexto|situacion|datos disponibles)\s*[:=]\s*/ },
    { id: "exclude", label: "Elementos a evitar", key: /^(?:evita\s*[:=]\s*|(?:mejor )?sin\s+|(?:quita|elimina|evita|no incluyas)\s+)/ },
  ];

  const imageStyles = /^(?:mejor )?(?:en |tipo |mas |cambial[oa] a )?(acuarela|oleo|tinta|vector(?:ial)?|pixel art|anime|collage|minimalista|fotorrealista|realista|3d|caricatura|cinematografico|comic)(?:\b|$)/;
  const imageFormats = /^(?:en |formato )?(horizontal|vertical|cuadrad[oa]|\d{1,2}:\d{1,2})\s*$/;

  function parseInput(input, draft) {
    for (const chunk of input.split(/\n|;\s*/).map(clean).filter(Boolean)) {
      const key = normalize(chunk);
      const isImage = image.test(normalize(draft.goal));
      const style = isImage && key.match(imageStyles);
      if (style) {
        draft.values.style = chunk.slice(style.index + style[0].indexOf(style[1]));
        continue;
      }
      if (isImage && imageFormats.test(key)) {
        draft.values.format = chunk.replace(/^(?:en |formato )/i, "");
        continue;
      }
      const field = fields.find(item => item.key.test(key));
      if (field) {
        const value = clean(chunk.slice(key.match(field.key)[0].length));
        if (value) {
          draft.values[field.id] = field.id === "exclude" && draft.values.exclude
            ? `${draft.values.exclude}; ${value}` : value;
        }
      } else {
        draft.details = [...draft.details, chunk].slice(-6);
      }
    }
  }

  const approaches = [
    { match: image, opening: "Genera una imagen a partir del encargo siguiente.", guidance: "Prioriza el elemento principal con una composición clara. Define el encuadre, el fondo y la iluminación de forma coherente con la escena. Respeta el estilo, la paleta y la orientación indicadas. Mantén el texto fuera de la imagen salvo que se solicite." },
    { match: /\b(examen(?:es)?|rubrica[s]?|lista de cotejo|prueba de evaluacion|cuestionario)\b/, opening: "Diseña el instrumento de evaluación pedido.", guidance: "Alinea cada criterio o pregunta con el aprendizaje esperado. Ajusta la dificultad al nivel del grupo. Si entregas preguntas, agrega la clave al final. Si entregas una rúbrica, describe evidencias observables para cada nivel." },
    { match: /\b(clases?|sesion de aprendizaje|leccion|unidad didactica|planificacion docente)\b/, opening: "Prepara la actividad o sesión solicitada.", guidance: "Incluye el objetivo y cómo comprobar que se alcanzó. Divide la propuesta en inicio, práctica y cierre. Añade tiempos, materiales y una forma breve de evaluar el aprendizaje." },
    { match: /\b(tesis|investig\w*|metodolog\w*|hipotesis|revision bibliografica)\b/, opening: "Desarrolla la tarea de investigación solicitada.", guidance: "Delimita el alcance y distingue los datos disponibles de las hipótesis. Si hacen falta referencias, indica qué buscar y evita inventar citas o resultados." },
    { match: /\b(program\w*|codigo|software|script|funcion|aplicacion|api|python|javascript|sql)\b/, opening: "Resuelve el encargo técnico siguiente.", guidance: "Respeta el lenguaje, el entorno y las dependencias indicados. Explica cómo usar el resultado e incluye una comprobación breve con un caso normal y uno límite cuando corresponda." },
    { match: /\b(presentacion|diapositivas|exposicion|pitch)\b/, opening: "Prepara la presentación solicitada.", guidance: "Organiza el contenido en una secuencia que el público pueda seguir. Incluye una idea central por diapositiva y sugiere apoyos visuales cuando sirvan para entenderla." },
    { match: /\b(correo|carta|mensaje|guion|ensayo|informe|articulo|resumen|publicacion)\b/, opening: "Redacta el material solicitado.", guidance: "Ajusta el tono y la estructura al destinatario. Usa los hechos proporcionados y marca los datos que falten. Entrega el texto en el formato solicitado." },
    { match: /\b(analisis de datos|conjunto de datos|datos de ventas|hoja de calculo|tendencias de|metricas|dashboard)\b/, opening: "Analiza la información del encargo.", guidance: "Identifica las columnas o registros necesarios. Explica cómo tratar valores faltantes o inconsistentes. Separa los resultados observados de su interpretación y usa datos de ejemplo solo si se piden." },
  ];

  function compose(draft) {
    const approach = approaches.find(item => item.match.test(normalize(draft.goal)));
    const values = fields.filter(field => draft.values[field.id]).map(field => `- ${field.label}: ${draft.values[field.id]}`);
    const details = draft.details.map(detail => `- ${detail}`);
    const sections = [
      `${approach?.opening ?? "Realiza el encargo siguiente."}\n\nEncargo: ${draft.goal}`,
      values.length || details.length ? `Requisitos y ajustes (prevalecen sobre el encargo inicial):\n${[...values, ...details].join("\n")}` : "",
      approach?.guidance ?? "Entrega un resultado que se pueda usar, organizado según lo que pide el encargo. Prioriza los requisitos expresos y explica cualquier supuesto que cambie el resultado.",
      "Si falta un dato indispensable, haz una pregunta concreta antes de continuar.",
    ];
    return sections.filter(Boolean).join("\n\n");
  }

  function objective(input) {
    const wrappers = [
      /^(?:(?:(?:yo )?(?:quiero|quisiera|necesito|me gustaria)\s+)?(?:que )?me (?:ayudes?|puedes ayudar|podrias ayudar)|ayudame)\s+(?:con\s+(?:(?:la\s+)?(?:creacion|elaboracion|redaccion|produccion)\s+de\s+)?|a\s+)?/,
      /^(?:(?:yo )?(?:quiero|quisiera|necesito|busco|me gustaria|puedes|podrias)\s+)?(?:que )?(?:me )?(?:(?:crea|crear|crearme|crees|generar?|generarme|generes|arma|armar|armarme|armes|hazme|haz|hacer|hagas|redacta|redactar|redactes|dame|darme|disena|disenar|disenes|prepara|preparar|prepares|elabora|elaborar|elabores|escribe|escribir|escribas)\s+)?(?:un\s+)?(?:buen\s+)?prompt(?:s)?(?:\s+(?:de|para|sobre)\s+|$)/,
      /^(?:quiero|quisiera|necesito|busco|me gustaria)\s+(?:que (?:me )?)?/,
      /^(?:crea|crear|generar?|crees|arma|armes|armar|disena|disenes|disenar|redacta|redactes|redactar|prepara|preparar|escribe|escribir|elabora|elaborar|hacer|hagas|haz(?:me)?)\s+/,
    ];
    let value = clean(input);
    for (const wrapper of wrappers) {
      const prefix = normalize(value).match(wrapper);
      if (prefix) value = clean(value.slice(prefix[0].length));
    }
    return value;
  }

  function bareTask(value) {
    return !value || /^(?:un(?:a)?\s+)?(?:prompt(?:s)?|tarea|trabajo|imagen|ilustracion|foto|dibujo|logo|examen|rubrica|clase|sesion|presentacion|investigacion|programa|texto|correo|informe|video|algo)$/.test(normalize(value));
  }

  function clarify(hint) {
    const key = normalize(hint);
    if (image.test(key)) return "¿Qué quieres que aparezca en la imagen? Si ya tienes una idea, añade el estilo, el fondo o la orientación.";
    if (/\bpresentacion\b/.test(key)) return "¿De qué tema será la presentación? Puedes indicar el público y cuántas diapositivas necesitas.";
    if (/\binvestigacion\b/.test(key)) return "¿Qué tema quieres investigar y qué necesitas obtener? Puede ser una pregunta de investigación, un plan o una búsqueda de fuentes.";
    if (/\bexamen\b/.test(key)) return "¿Qué tema y nivel quieres evaluar? Si ya lo sabes, dime cuántas preguntas necesitas y de qué tipo.";
    if (/\bprograma\b/.test(key)) return "¿Qué debe hacer el programa? Si ya elegiste un lenguaje, dime cuál y qué datos debe recibir o producir.";
    return "¿Qué quieres que haga la IA? Cuéntame el resultado que buscas y, si lo sabes, para quién es o en qué formato lo necesitas.";
  }

  function generate(question, draft, supportTopic) {
    const key = normalize(clean(question));
    const stop = /^(?:salir del creador(?: de prompts)?|cancelar(?: el borrador)?|olvida el borrador|dejemos el prompt)$/.test(key);
    if (draft && stop) return { draft: null, answer: { text: "Dejé el borrador. Puedes pedirme otro prompt o consultar algo de UNHIA." } };
    const restart = /^(?:quiero |vamos a )?(?:empezar|iniciar|crear|hacer) (?:de nuevo|otro prompt|un nuevo prompt)$/.test(key);
    const portal = ["contact", "access", "promotions", "accounts", "renewal", "personal", "tracking", "newAccount", "pricing", "saved", "portal"].includes(supportTopic);
    const helpQuestion = /^(?:como|donde|que|cuando|cual|cuanto|puedo|por que)\b/.test(key);
    const requestedOutput = /^(?:un(?:a)? )?(?:imagen|foto|correo|mensaje|carta|guion|tabla|resumen|informe|presentacion|codigo|plan)\b/.test(normalize(objective(question)));
    const properHelp = helpQuestion || /\b(?:quiero|necesito) saber (?:como|donde|cuando|cual)\b/.test(key);
    const newTask = create.test(key) && !properHelp && (prompt.test(key) || !portal || requestedOutput);
    if (portal && !prompt.test(key) && (!newTask || !requestedOutput)) return null;
    if (!draft && !newTask && !restart) return null;
    if (draft && /^(?:muchas )?gracias$|^hola$/.test(key)) return null;

    const replace = key.match(/^(?:cambia|reemplaza) (?:el )?(?:tema|objetivo|encargo) (?:a|por)\s+/);
    const refinement = draft && /^(?:agrega|anade|incluye|quita|elimina|evita|cambia|reemplaza|hazl[oa]|ponl[oa]|modifica|mejor|con|sin|en|para|no incluyas|quiero que (?:incluya|tenga))\b/.test(key);
    const start = !draft || restart || (newTask && !refinement && prompt.test(key));
    const next = start
      ? { goal: "", hint: "", values: {}, details: [] }
      : { ...draft, values: { ...draft.values }, details: [...draft.details] };

    if (!next.goal || replace) {
      const input = replace ? question.slice(replace[0].length) : restart ? "" : question;
      const [first, ...remaining] = input.split(/\n|;\s*/);
      let goal = objective(first);
      const hintedKind = normalize(next.hint).replace(/^un(?:a)?\s+/, "");
      if (hintedKind && !bareTask(goal) && !normalize(goal).includes(hintedKind)) {
        goal = `${next.hint} sobre ${goal.replace(/^(?:sobre|de|del)\s+/i, "")}`;
      }
      if (bareTask(goal)) {
        if (goal && !prompt.test(normalize(goal))) next.hint = goal;
        return { draft: next, answer: { text: clarify(next.hint) } };
      }
      next.goal = goal;
      next.hint = "";
      parseInput(remaining.join("\n"), next);
    } else if (!/^(?:listo|generalo|hazlo|crealo|termina|muestra(?:me)? el prompt|dame el prompt)$/.test(key)) {
      if (helpQuestion && supportTopic && !prompt.test(key) && !refinement) return null;
      parseInput(question, next);
    }

    return { draft: next, answer: {
      text: start || !draft?.goal ? "Aquí tienes un primer prompt. Puedes copiarlo o decirme qué quieres ajustar." : "Aquí tienes la versión actual del prompt. Puedes seguir ajustándola.",
      prompt: compose(next),
    } };
  }

  window.UNHIA_UNI = { generate, startQuestion, newQuestion, stopQuestion };
})();
