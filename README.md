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

## Activar el asistente Masi con IA

En Railway, guarda las claves de los proveedores autorizados como variables secretas del servicio **UNHIA Portal** y aplica el cambio. En una instalación local con cuentas reales, puedes guardarlas en `.env`.

| Proveedor | Variable secreta | Modelo predeterminado |
| --- | --- | --- |
| [API de OpenAI](https://developers.openai.com/api/docs/quickstart) | `OPENAI_API_KEY` | `gpt-6.2-sol`, ajustable mediante `UNHIA_AI_MODEL` |
| [API de Google Gemini](https://aistudio.google.com/docs/openai) | `GEMINI_API_KEY` | `gemini-4-hydrogen`, ajustable mediante `MASI_GEMINI_MODEL` |
| [API de OpenRouter](https://openrouter.ai/docs/quickstart) | `OPENROUTER_API_KEY` | `openai/gpt-5-mini`, ajustable mediante `MASI_OPENROUTER_MODEL` |

Masi prueba las conexiones habilitadas en ese orden y pasa a la siguiente ante errores explícitos de cuota, disponibilidad o configuración. Usa solo claves y modelos autorizados para atender al público de UNHIA. En OpenRouter, Masi exige salida estructurada y restringe la ruta por política de retención. Si faltan claves, ofrece el modo guiado. La instalación privada de FreeLLMAPI es opcional mediante `UNHIA_AI_BACKEND=freellmapi`, `UNHIA_FREELLMAPI_URL`, `UNHIA_FREELLMAPI_KEY` y un modelo autorizado en `UNHIA_AI_MODEL`.

Los mensajes se mantienen en la pestaña y se envían al proveedor al pedir una respuesta. Cada cuenta recibe un cupo inicial de 120 000 tokens al mes, con un límite inicial de 1 500 000 tokens para el portal. **Administración → Créditos de Masi** permite ajustar ambos niveles. El cupo incluye tokens de entrada y salida, se renueva el primer día de cada mes en UTC y es un límite de uso dentro de UNHIA. Las cuotas y cargos externos se administran en cada proveedor. El servidor conserva los contadores y mantiene la protección diaria de 30 consultas por cuenta y 200 en el portal.

## Publicar la demostración en GitHub Pages

1. Crea un repositorio para UNHIA y sube el contenido de esta carpeta a la rama `main`.
2. En **Settings → Pages**, elige **Deploy from a branch**, después `main` y `/docs`.
3. Guarda el cambio. GitHub mostrará la dirección de la página cuando termine el despliegue.

[GitHub Pages aloja archivos estáticos](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site). Publicará la demostración. El inicio de sesión real y los cambios compartidos entre personas requieren el servidor anterior.

Las plantillas se adaptan y descargan desde el portal.

La portada utiliza el logotipo original en `docs/logo.svg` y un fondo generado para UNHIA en `docs/landing-hero.jpg`, con un escritorio académico y montañas andinas inspiradas en Huancavelica. El portal conserva su ilustración de biblioteca en `docs/hero.png`.

## Verificación de estabilidad antes de publicar

Con Node.js 24 o posterior, ejecuta `npm run check` para verificar la sintaxis de los módulos del servidor y cliente, y `npm test` para ejecutar las pruebas automatizadas del portal con la base temporal de demostración. No ejecutes las pruebas contra la base de producción.

En Railway, el servicio **UNHIA Portal** debe estar conectado a la rama `main` de este repositorio con despliegue automático habilitado. Conserva el volumen persistente y las variables secretas existentes al actualizar. Verifica que el despliegue activo corresponda al commit actual y comprueba en la web pública el inicio, los formularios de acceso y registro, la navegación móvil y el asistente Masi. El acceso a las vistas privadas requiere una cuenta de prueba autorizada.
