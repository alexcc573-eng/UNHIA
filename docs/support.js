"use strict";

(() => {
  const suggestions = [
    "¿Por dónde empiezo con mi tarea?",
    "¿Cómo uso un prompt?",
    "Quiero hablar con un asesor",
  ];
  const answers = [
    [/\b(asesor[ae]?|whats\s?app|humano|contacto|contactar|soporte)\b/, () => ({ text: "Puedes abrir WhatsApp para hablar con un asesor de UNHIA. Escribe allí en qué necesitas ayuda.", contact: true })],
    [/\b(contrasenas?|password|iniciar sesion|sesion expirada|suspendid[ao]|acceso|credenciales|no puedo entrar)\b/, () => ({ text: "Usa el usuario y la contraseña que te entregó UNHIA. Si necesitas restablecer tu contraseña o tu cuenta está suspendida, un asesor puede ayudarte a revisar el acceso.", contact: true })],
    [/\b(pago|pagos|precio|precios|planes?|costo|cuesta|suscripcion|comprar)\b/, () => ({ text: "Consulta con un asesor los planes y precios disponibles para tu cuenta. No compartas datos de pago ni contraseñas en este chat.", contact: true })],
    [/\b(prompt[s]?|chatgpt|copiar|usar la ia)\b/, () => ({ text: "En el Banco de prompts, elige una tarea y pulsa Personalizar. Completa el tema y los requisitos, copia la instrucción y pégala en tu herramienta de IA. Revisa el resultado y ajústalo a tu actividad.", page: "prompts" })],
    [/\b(rubrica[s]?|criterios de evaluacion)\b/, () => ({ text: "Define qué actividad evaluarás y qué evidencia esperas. Elige 3 o 4 criterios observables y describe cómo cambia el desempeño en cada nivel. Prueba la rúbrica con un ejemplo antes de aplicarla.", page: "prompts" })],
    [/\b(sesion de aprendizaje|clase[s]?|planificacion docente|evaluacion)\b/, () => ({ text: "Empieza por el objetivo y cómo sabrás que se logró. Luego organiza una actividad de inicio, una de práctica y un cierre para comprobar el aprendizaje. Ajusta los tiempos a tu grupo.", page: "biblioteca" })],
    [/\b(fuentes?|bibliografia|citas?|apa|antecedentes)\b/, () => ({ text: "Busca con dos o tres palabras clave y anota por separado el autor, el año, el enlace y el aporte de cada fuente. Abre la referencia original y comprueba que respalde la afirmación antes de citarla.", page: "prompts" })],
    [/\b(tesis|investigacion|metodologia|hipotesis|objetivos)\b/, () => ({ text: "Delimita el tema, el contexto y el plazo. Redacta una pregunta que puedas responder con datos disponibles y un objetivo general que use un verbo preciso. Comprueba que el método elegido pueda responder esa pregunta.", page: "prompts" })],
    [/\b(examen(?:es)?|estudiar|repasar|repaso)\b/, area => ({ text: area === "docencia" ? "Lista los aprendizajes que quieres evaluar y asigna preguntas a cada uno. Combina dificultades, prepara la clave y revisa que cada consigna sea clara." : "Divide los temas en bloques. Intenta responder preguntas sin mirar tus apuntes, corrige tus errores y vuelve a practicar los temas que más te cuestan.", page: "prompts" })],
    [/\b(tarea[s]?|trabajo[s]?|informe[s]?|ensayo[s]?|empezar|consejo)\b/, () => ({ text: "Lee la consigna y apunta qué debes entregar, qué formato te piden y cuándo vence. Haz un esquema con las ideas principales y empieza por el apartado que puedas desarrollar con tus propios apuntes o fuentes.", page: "biblioteca" })],
  ];

  function reply(question, area) {
    const key = question.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const match = answers.find(([pattern]) => pattern.test(key));
    if (match) return match[1](area);
    return { text: "¿Qué quieres lograr y en qué paso te trabaste? Puedo orientarte sobre tareas, docencia, investigación, el Banco de prompts o el acceso a tu cuenta. Si la consulta requiere una revisión personal, contacta a un asesor.", contact: true };
  }

  function whatsappLink(number) {
    if (!/^[1-9]\d{7,14}$/.test(number)) return "";
    return `https://wa.me/${number}?text=${encodeURIComponent("Hola, necesito orientación de un asesor de UNHIA.")}`;
  }

  window.UNHIA_SUPPORT = { suggestions, reply, whatsappLink };
})();
