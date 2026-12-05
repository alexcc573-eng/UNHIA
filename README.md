# UNHIA · Espacio académico

Portal educativo de UNHIA para facilitar el acceso a la inteligencia artificial y al apoyo académico en Docencia, Estudio e Investigación. `docs/index.html` contiene la portada pública y `docs/portal.html` contiene la biblioteca y la administración.

## Explorar la demostración

Abre `docs/index.html` en un navegador y pulsa **Explorar el portal** para ver la biblioteca. En el menú de cuenta, elige **Cambiar cuenta** y luego **Probar como administrador** para ver la gestión de guías y usuarios.

| Cuenta de prueba | Correo | Contraseña de prueba |
| --- | --- | --- |
| Administrador | `admin@unhia.demo` | `AdminDemo2026!` |
| Usuario | `estudiante@unhia.demo` | `UsuarioDemo2026!` |

La demostración estática incluye un administrador y diez perfiles ficticios. Guarda los cambios de demostración en el navegador y utilízala solo con datos ficticios. La biblioteca incluye nueve guías con pasos y plantillas descargables.

## Ejecutar la plataforma con cuentas reales

Requiere Node.js 24 o posterior. Desde la carpeta `UNHIA`, ejecuta `node server.mjs --demo` y visita `http://127.0.0.1:3000` para probar los permisos de servidor con las cuentas de ejemplo. En este modo la base de datos se restablece al cerrar el servidor.

Para usar datos persistentes, copia `.env.example` a `.env` y configura un correo y una contraseña propios. Ejecuta:

```sh
node --env-file=.env server.mjs
```

El primer inicio crea la cuenta de administrador y la biblioteca inicial. En **Administración** puedes consultar el resumen, gestionar recursos y cuentas, y revisar la actividad. Para usuarios normales puedes asignar un área, suspender o reactivar el acceso, restablecer la contraseña y eliminar cuentas. Una suspensión o un cambio de contraseña cierra las sesiones abiertas de esa cuenta.

Para emitir diez accesos individuales en una instalación nueva, ejecuta `node --env-file=.env server.mjs --provision`. El comando crea los perfiles que falten y muestra únicamente sus credenciales iniciales recién emitidas. Entrega cada acceso de forma privada. En una instalación alojada también puedes indicar `UNHIA_INITIAL_USERS` como variable secreta con un JSON de hasta diez objetos `{name,email,password,area}`. El servidor aplica ese lote una sola vez.

Para alojar el portal con sesiones reales, el `Dockerfile` usa Node.js 24. Monta un disco persistente en `/data` o configura `UNHIA_DB` con una ruta persistente. Habilita HTTPS y configura `UNHIA_ORIGIN` con el dominio de acceso. La contraseña de administrador y la base de datos pertenecen al entorno privado del servidor.

## Activar el asistente Uni con IA

En Railway, guarda una clave de un [proyecto de la API de OpenAI](https://developers.openai.com/api/docs/quickstart) como variable secreta `OPENAI_API_KEY` del servicio **UNHIA Portal** y aplica el cambio. En una instalación local con cuentas reales, puedes guardarla en `.env`. Usa `UNHIA_AI_MODEL` solo si necesitas configurar otro modelo compatible con Responses API, salidas estructuradas y el nivel de razonamiento `low`. El modelo predeterminado es `gpt-6.2-sol`.

Uni usa el contexto reciente de la conversación y entrega los prompts como texto listo para copiar. Los mensajes se mantienen en la pestaña y se envían al proveedor al pedir una respuesta con IA. UNHIA guarda únicamente contadores de uso para aplicar un límite de 30 consultas por usuario y 200 en el portal cada día (UTC). La demostración y el portal sin la clave usan el modo guiado.

## Publicar la demostración en GitHub Pages

1. Crea un repositorio para UNHIA y sube el contenido de esta carpeta a la rama `main`.
2. En **Settings → Pages**, elige **Deploy from a branch**, después `main` y `/docs`.
3. Guarda el cambio. GitHub mostrará la dirección de la página cuando termine el despliegue.

[GitHub Pages aloja archivos estáticos](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site). Publicará la demostración. El inicio de sesión real y los cambios compartidos entre personas requieren el servidor anterior.

Las plantillas se adaptan y descargan desde el portal.

La portada utiliza el logotipo original en `docs/logo.svg` y un fondo generado para UNHIA en `docs/landing-hero.jpg`, con un escritorio académico y montañas andinas inspiradas en Huancavelica. El portal conserva su ilustración de biblioteca en `docs/hero.png`.
