# UNHIA · Espacio académico

Primera versión del portal educativo de UNHIA, pensado para facilitar el acceso a herramientas de apoyo académico en Docencia, Estudio e Investigación.

## Explorar la demostración

Abre `docs/index.html` en un navegador para explorar la biblioteca. En el menú de cuenta, elige **Cambiar cuenta** y luego **Probar como administrador** para ver la gestión de guías y usuarios.

| Cuenta de prueba | Correo | Contraseña de prueba |
| --- | --- | --- |
| Administrador | `admin@unhia.demo` | `AdminDemo2026!` |
| Usuario | `estudiante@unhia.demo` | `UsuarioDemo2026!` |

En la demostración estática, los cambios a los recursos viven en la pestaña y las cuentas nuevas se pierden al recargar. Usa únicamente datos ficticios. La biblioteca incluye nueve guías con pasos y plantillas descargables. Los guardados quedan en el navegador.

## Ejecutar la plataforma con cuentas reales

Requiere Node.js 24 o posterior. Desde la carpeta `UNHIA`, ejecuta `node server.mjs --demo` y visita `http://127.0.0.1:3000` para probar los permisos de servidor con las cuentas de ejemplo. En este modo la base de datos se restablece al cerrar el servidor.

Para usar datos persistentes, copia `.env.example` a `.env` y configura un correo y una contraseña propios. Ejecuta:

```sh
node --env-file=.env server.mjs
```

El primer inicio crea la cuenta de administrador y la biblioteca inicial. En **Administración → Usuarios** podrás crear las cuentas que accederán al portal. En **Administración → Recursos** podrás añadir, actualizar o retirar guías. SQLite guarda estos cambios en `unhia.sqlite`, excluido de Git. Guarda una copia de la base de datos antes de cambiar de equipo o proveedor.

Para alojar el portal con sesiones reales, publica el servidor Node y usa almacenamiento persistente para SQLite. Habilita HTTPS, configura `UNHIA_ORIGIN` con el dominio de acceso y `UNHIA_COOKIE_SECURE=1`. La contraseña de administrador y la base de datos pertenecen al entorno privado del servidor.

## Publicar la demostración en GitHub Pages

1. Crea un repositorio para UNHIA y sube el contenido de esta carpeta a la rama `main`.
2. En **Settings → Pages**, elige **Deploy from a branch**, después `main` y `/docs`.
3. Guarda el cambio. GitHub mostrará la dirección de la página cuando termine el despliegue.

[GitHub Pages aloja archivos estáticos](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site). Publicará la demostración. El inicio de sesión real y los cambios compartidos entre personas requieren el servidor anterior.

Las plantillas se adaptan y descargan desde el portal. Esta versión todavía está centrada en recursos editables y no incluye un generador conectado a un modelo de IA.

La portada usa una ilustración generada para este proyecto en `docs/hero.png`, con un cuaderno abierto, un lápiz y una lupa sobre un fondo verde oscuro.
