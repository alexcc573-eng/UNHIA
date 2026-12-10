"use strict";

(() => {
  const suggestions = [
    "¿Cómo preparo un examen?",
    "¿Cómo empiezo un trabajo?",
    "¿Cómo busco fuentes para mi tesis?",
    "¿Cómo renuevo mi cuenta de ChatGPT?",
    "¿Cómo uso un prompt?",
  ];

  const topics = {
    promotions: {
      match: /\b(promocion(?:es)?|descuentos?|ofertas?)\b/,
      text: "Por el momento no hay promociones publicadas. Cuando el equipo anuncie una, podrás leerla en Avisos y promociones.",
      page: "avisos",
    },
    accounts: {
      match: /\b(?:(?:tipos? de|que) cuentas|opciones de cuenta|cuentas (?:estan |hay )?disponibles)\b/,
      text: "En Cuentas de ChatGPT puedes pedir orientación para crear una cuenta nueva, solicitar una cuenta individual de uso exclusivo o pedir una renovación. El equipo atiende las solicitudes y publica su respuesta en Mis solicitudes.",
      page: "cuentas",
    },
    contact: {
      match: /\b(asesor[ae]?|whats\s?app|hablar con (alguien|una persona)|contactar|numero de contacto)\b/,
      text: "Abre WhatsApp para hablar con un asesor de UNHIA. Cuéntale qué necesitas y en qué paso te quedaste.",
      contact: true,
    },
    access: {
      match: /\b(contrasenas?|password|iniciar sesion|no (puedo|me deja) (entrar|ingresar|iniciar sesion)|sesion expirada|suspendid[ao]|credenciales|recuperar (mi )?(cuenta|acceso))\b/,
      text: "Para entrar a UNHIA, usa el usuario y la contraseña que te entregaron. Revisa que los hayas escrito bien. Si olvidaste la contraseña o el aviso indica que la cuenta está suspendida, habla con un asesor para recuperar el acceso.",
      contact: true,
    },
    renewal: {
      match: /\b(renov\w*|renuev\w*|venc\w*|caduc\w*|expir\w*|se me acaba)\b/,
      text: "Ve a Cuentas de ChatGPT y elige Solicitar renovación. Añade un comentario si hay una fecha que el equipo deba tener en cuenta y envía el pedido. En Mis solicitudes podrás ver el estado y la respuesta de UNHIA. El equipo gestiona la renovación manualmente.",
      example: "Si tu suscripción vence el viernes, puedes escribir: «Mi suscripción vence el viernes y quisiera conocer los pasos para renovarla».",
      page: "cuentas",
    },
    personal: {
      match: /\b(uso personal|cuenta (personal|individual|exclusiva|propia)|para mi sol[oa]|sin compartir|no (quiero )?compartir|no compartida)\b/,
      text: "En Cuentas de ChatGPT, elige Uso personal y pulsa Solicitar cuenta personal. Esta opción es para una cuenta individual de uso exclusivo. El equipo de UNHIA revisará el pedido y podrás leer su respuesta en Mis solicitudes.",
      example: "Como comentario, puedes escribir: «Quisiera solicitar una cuenta de uso personal para mis estudios».",
      page: "cuentas",
    },
    tracking: {
      match: /\b(mis solicitudes|estado (?:de|del) (?:mi |la |el )?(?:solicitud|pedido|tramite|renovacion)|en revision|sigue pendiente|seguimiento (?:de |del )|bandeja de solicitudes|(?:ver|veo|reviso|consulto) (?:mi|la|el) (?:solicitud|renovacion|pedido)|ya (envie|pedi|solicite))\b/,
      text: "Abre Cuentas de ChatGPT → Mis solicitudes. Pendiente significa que el pedido llegó, En revisión indica que el equipo lo está atendiendo y Cerrada significa que terminó la atención. Pulsa Actualizar para consultar cambios y lee la respuesta publicada debajo del pedido.",
      page: "cuentas",
    },
    newAccount: {
      match: /\b(cuenta nueva|nueva cuenta|crear(me)? una cuenta|pedir una cuenta|solicitar una cuenta|cuenta(s)? (de|para) chat\s?gpt|tener chat\s?gpt)\b/,
      text: "En Cuentas de ChatGPT, elige Pedir cuenta nueva para recibir orientación sobre cómo crear y configurar tu cuenta. Agrega un comentario opcional y envía el pedido. Puedes seguirlo en Mis solicitudes.",
      example: "Puedes indicar el uso esperado: «Necesito una cuenta para preparar materiales de clase y quisiera saber cómo empezar».",
      page: "cuentas",
    },
    pricing: {
      match: /\b(pago[s]?|pagar|pague|precio[s]?|plan(?:es)? de (?:chat\s?gpt|unhia|pago)|costo[s]?|cuesta|suscripcion|comprar|tarifa[s]?)\b/,
      text: "Un asesor de UNHIA puede confirmar los planes, precios y formas de pago disponibles. Si ya tienes una suscripción y quieres renovarla, puedes registrar el pedido en Cuentas de ChatGPT.",
      page: "cuentas", contact: true,
    },
    rubric: {
      match: /\b(rubrica[s]?|criterios de evaluacion|niveles de desempeno|lista de cotejo)\b/,
      text: "Define qué producto vas a evaluar y elige tres o cuatro criterios observables. Describe qué se espera en cada nivel con evidencias que puedas encontrar en el trabajo. Para una lista de cotejo, redacta cada criterio como algo que puedas marcar como presente o ausente.",
      example: "En una exposición, para el criterio «Uso de evidencias», el nivel logrado puede decir: «Sustenta la idea principal con dos datos pertinentes e identifica sus fuentes».",
      page: "prompts",
    },
    lesson: {
      match: /\b(sesion(es)? de (aprendizaje|clase)|planific\w* (docente|una clase)|plan (de clase|de leccion)|clase[s]?|secuencia didactica)\b/,
      text: "Define qué deben aprender tus estudiantes y cómo lo demostrarán. En el inicio, recupera lo que ya saben. Durante la clase, incluye práctica guiada y una tarea breve. Cierra con una pregunta que te permita comprobar el aprendizaje.",
      example: "Para una sesión de 45 minutos sobre fracciones, usa 5 minutos para explorar un ejemplo, 25 para resolver ejercicios en parejas, 10 para comparar estrategias y 5 para una pregunta de salida.",
      page: "biblioteca",
    },
    sources: {
      match: /\b(fuentes?|bibliografia|referencias?|citas?|citar|apa|antecedentes|articulos cientificos|revision (bibliografica|de literatura))\b/,
      text: "Combina palabras clave del tema, la población y el contexto. Guarda el autor, año, título y enlace de cada fuente. Antes de citar, abre el texto original y comprueba que respalda tu afirmación. Usa el formato que te pida tu institución.",
      example: "Para investigar hábitos de estudio, prueba «hábitos de estudio» y «rendimiento académico». Registra qué población estudia cada artículo y qué resultado puedes usar en tu trabajo.",
      page: "prompts",
    },
    research: {
      match: /\b(tesis|investig\w*|metodolog\w*|hipotesis|variables?|muestra|encuesta[s]?|objetivo (general|especifico)|planteamiento del problema)\b/,
      text: "Delimita el tema, la población y el periodo. Redacta una pregunta que puedas contestar con datos disponibles. Alinea el objetivo con lo que medirás u observarás y elige el método según la pregunta.",
      example: "Pregunta: «¿Qué relación hay entre el tiempo de estudio y el rendimiento en Matemática en estudiantes de tercer año?». Define cómo medirás ambas variables antes de recoger datos.",
      page: "prompts",
    },
    exam: {
      match: /\b(examen(?:es)?|prueba escrita|evaluacion(es)?|cuestionario[s]?|repas\w*|prueba de practica)\b/,
      text: (area, key) => {
        const studying = /\b(estudi\w*|repas\w*|rendir|mi examen|aprobar)\b/.test(key);
        const teaching = /\b(elabor\w*|disen\w*|redact\w*|crea\w*|tomar un examen|para mis (alumnos|estudiantes))\b/.test(key);
        return !studying && (teaching || area === "docencia")
          ? "Lista los aprendizajes que quieres evaluar y asigna preguntas a cada uno. Combina dificultades, redacta una clave de respuestas y comprueba que cada consigna sea clara."
          : "Divide los temas en bloques. Responde preguntas sin mirar tus apuntes, corrige tus errores y vuelve a practicar los temas que más te cuestan.";
      },
      example: "Para fracciones, prepara una pregunta de comparación, una de suma y un problema de aplicación. Escribe la respuesta y explica el razonamiento en cada caso.",
      page: "prompts",
    },
    writing: {
      match: /\b(tareas?|trabajos?|informes?|ensayos?|monografias?|exposicion(?:es)?|diapositivas?|resumen(?:es)?|introduccion|conclusion(?:es)?)\b/,
      text: "Revisa qué debes entregar, en qué formato y con qué plazo. Prepara un esquema con una idea principal por apartado y anota qué ejemplo o fuente la respalda. Redacta con tus palabras y contrasta el borrador con la consigna.",
      example: "Para un informe sobre el reciclaje en tu distrito, puedes organizarlo en cuatro partes: problema, evidencia local, propuestas y conclusión.",
      page: "biblioteca",
    },
    study: {
      match: /\b(estudi\w*|aprender|memorizar|organizar (mi tiempo|horario)|cronograma)\b/,
      text: "Haz una lista de temas y empieza por el que menos dominas. Después de cada bloque, intenta explicarlo de memoria y anota tus dudas. Retoma las preguntas que fallaste en la siguiente sesión.",
      example: "En un bloque de 30 minutos, estudia 15, responde preguntas sin apuntes durante 10 y dedica los últimos 5 a revisar errores.",
      page: "prompts",
    },
    saved: {
      match: /\b(guardad[oa]s?|favoritos?|guardar (una guia|un recurso|recursos))\b/,
      text: "Pulsa el marcador de una guía en la biblioteca. Luego abre Mis guardados para volver a encontrarla en este navegador.",
      page: "guardados",
    },
    prompts: {
      match: /\b(prompts?|chat\s?gpt|copiar|usar la ia|inteligencia artificial|plantilla[s]?)\b/,
      text: "Abre el Banco de prompts y busca por tema o filtra por campo o función. Pulsa Personalizar, completa los datos de tu actividad y copia la instrucción. Pégala en ChatGPT y comprueba que la respuesta respete tu consigna.",
      example: "Para pedir ayuda con un informe: «Propón un esquema de cuatro apartados sobre el reciclaje en mi distrito. Indica qué datos debería buscar para sustentar cada apartado».",
      page: "prompts",
    },
    portal: {
      match: /\b(que es unhia|como funciona unhia|que puedo hacer|por donde empiezo|biblioteca|guias?|perfil|mi area)\b/,
      text: "UNHIA reúne guías y un Banco de prompts para estudiar, enseñar e investigar. Tu perfil orienta las guías de inicio. Cuentas de ChatGPT te permite enviar solicitudes al equipo y consultar sus respuestas.",
      page: "inicio",
    },
  };

  const priority = ["contact", "access", "tracking", ...Object.keys(topics).filter(id => !["contact", "access", "tracking"].includes(id))];

  function reply(question, area, previousTopic) {
    const key = question.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
    const extras = /\b(canva|cap\s?cut|extras para estudiar)\b/.test(key);
    if (extras || /\b(netflix|youtube|disney|amazon|prime video|crunchyroll|entretenimiento)\b/.test(key)) {
      return {
        topic: "services",
        page: extras ? "extras" : "entretenimiento",
        text: `En ${extras ? "Extras para estudiar" : "Entretenimiento"}, elige el servicio y pulsa Solicitar servicio. El equipo de UNHIA confirmará el precio y la disponibilidad. Puedes escribirle desde la conversación de tu solicitud.`,
      };
    }
    const example = /\b(ejemplos?|como (seria|quedaria))\b/.test(key);
    const shortQuestion = key.replace(/[¿?¡!.,]/g, "").trim();
    const continuation = /^(?:y |ahora )?(?:(?:me (?:puedes|podrias) (?:dar|mostrar|poner) |me (?:das|darias) |dame |muestrame |ponme |quiero )?(?:un )?ejemplo|como (?:seria|quedaria)|explicame (?:mejor|mas)|paso a paso)(?: por favor)?$/.test(shortQuestion);
    const match = continuation && Object.hasOwn(topics, previousTopic)
      ? previousTopic
      : priority.find(id => topics[id].match.test(key));
    if (match) {
      const { text, example: illustration, page, contact } = topics[match];
      const guidance = typeof text === "function" ? text(area, key) : text;
      const detail = illustration && (example || continuation);
      return { text: detail ? (continuation && example ? illustration : `${guidance}\n\n${illustration}`) : guidance, page, contact, topic: match };
    }
    if (/^(hola|buen(?:os dias|as tardes|as noches)|buenas)[!.\s]*$/.test(key)) {
      return { text: "¡Hola! Puedo ayudarte con una tarea, una clase, una investigación o una solicitud de ChatGPT. ¿Qué necesitas hacer?" };
    }
    if (/^(muchas )?gracias[!.\s]*$/.test(key)) return { text: "De nada. Si tienes otra duda, puedes escribirla aquí." };
    return { text: "¿Qué quieres lograr y en qué paso necesitas ayuda? Prueba con una pregunta concreta, como «¿Cómo cito una fuente?» o «¿Dónde veo mi renovación?». Si necesitas que alguien revise tu caso, puedes hablar con un asesor.", contact: true };
  }

  function whatsappLink(number) {
    if (!/^[1-9]\d{7,14}$/.test(number)) return "";
    return `https://wa.me/${number}?text=${encodeURIComponent("Hola, necesito orientación de un asesor de UNHIA.")}`;
  }

  window.UNHIA_SUPPORT = { suggestions, reply, whatsappLink };
})();
