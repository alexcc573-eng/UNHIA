# Auditoría de estabilización — UNHIA

Revisión del código de la portada pública y el portal (HTML, CSS, JavaScript, rutas API, SQLite, formularios, recursos y dependencias). La intervención conserva la identidad gráfica, los servicios existentes y la base de datos; no introduce dependencias ni nuevas funciones comerciales.

## Incidencias y medidas

| Incidencia | Medida |
|---|---|
| Marca superpuesta al acceso y registro | Marca, formulario y ayuda en filas del flujo normal; retirada de la regla obsoleta del logotipo dentro de la tarjeta. |
| Campo «Usuario o correo electrónico» | Etiqueta y teclado de correo alineados con la consulta de autenticación, que solo admite email (sin alterar el backend ni los usuarios). |
| Masi tapa enlaces/acciones | Ayuda pública integrada en el panel y el pie de página; acceso privado integrado en la barra superior, y navegación al asistente completo desde servicios en móvil. |
| Navegación móvil | Menú de portada accesible mediante teclado, cierre por Escape/clic exterior y un único conjunto de enlaces. Menú privado desplazable y navegación rápida en flujo normal. |
| Distribución y espaciado | Ajuste de cuadrícula de autenticación, encabezados, márgenes y altura de menús; no ocultar la introducción de Masi en móvil. |
| Navegación entre páginas | Rutas por query string validadas, soporte de atrás/adelante, persistencia al recargar, área y rol respetados. |
| Enlaces y botones | Conservación de enlaces de portada, registro, servicios, biblioteca y administración; Masi no duplicado en su vista completa. |
| Errores JS/API | Validación de respuestas JSON no válidas; comprobación de sintaxis de todos los scripts; pruebas de rutas, datos y renderización. |

## Arquitectura revisada

- Dos documentos HTML: portada y portal SPA; nueve vistas de usuario, siete pestañas de administración y formularios de acceso/registro.
- JavaScript sin dependencias de runtime de npm: catálogo de recursos, prompts, servicios, soporte, Masi y estado de la SPA.
- Backend Node.js 24 y SQLite integrado, sesiones por cookie, y rutas de acceso protegidas por permisos de usuario/administrador.
- Dockerfile y variables de entorno de Railway: sin cambios. No se han modificado ni migrado datos de producción, credenciales, servicios o proveedores externos.
- Se mantienen las entradas de navegación específicas de escritorio/móvil cuando son necesarias. Se eliminó únicamente CSS redundante cuya falta de uso era verificable.

## Pruebas reproducibles

Con Node.js 24:

```bash
npm run check
npm test
```

La prueba usa SQLite en memoria, datos ficticios y el manejador de solicitudes del servidor. Verifica 40 respuestas de rutas/API (incluidas autorización, registro, sesión, acceso a secciones, logout y disponibilidad de páginas/scripts), renderiza las nueve vistas de usuario y siete secciones de administración, y comprueba inicio de sesión, registro y Masi abierto. Verifica también que no haya IDs duplicados y que las rutas respeten el área asignada y el rol.

Limitación: las pruebas directas no reemplazan una prueba visual en navegador de todas las vistas protegidas ni una prueba en producción de proveedores de IA, cuentas reales, WhatsApp o infraestructura. No se envían solicitudes comerciales ni mensajes reales.
