# Aula Ascenso

Frontend de preparación para el Examen de Ascenso Docente del Perú. Funciona en el navegador con React, Vite, Tailwind CSS y Lucide React. Incluye dos casos de ejemplo de Primaria, escritos para demostrar la interfaz. La herramienta es independiente del MINEDU.

## Probar sin instalar

Si descargaste el ZIP, descomprímelo y abre `Aula-Ascenso.html` en tu navegador. Las dos plantillas, la aplicación, la fuente y los dibujos están incluidos en el archivo. Para el desarrollo, la publicación o un historial estable, usa el proyecto Vite.

## Ejecutar el proyecto

Usa Node.js 22.12 o posterior y npm. Desde la carpeta que contiene `package.json`, ejecuta lo siguiente.

```sh
npm ci
npm run dev
```

Abre la dirección local que muestra Vite. La app no requiere iniciar sesión, configurar una API ni crear una base de datos.

| Comando | Función |
| --- | --- |
| `npm test` | Valida el banco y ejecuta pruebas de selección, puntuación, sesiones, reloj y guardado. |
| `npm run build` | Crea el sitio estático en `dist/`. |
| `npm run preview` | Sirve la última compilación de producción. |
| `npm run portable` | Regenera también `Aula-Ascenso.html` para abrir con doble clic. |

## Incorporar tus preguntas

1. Reemplaza los dos registros de `src/data/questions.json` por los tuyos. Conserva el arreglo JSON, los nombres exactos de los campos, las comillas dobles y un identificador de texto único por pregunta.
2. Define `nivel`, `especialidad` y `tema`. El selector reúne las combinaciones existentes. Si nivel y especialidad coinciden, el nombre se muestra una sola vez. Cada tema se ofrece solo para su nivel y especialidad.
3. Usa `a`, `b` y `c` en minúscula como claves de `alternativas`. Indica una de esas letras en `respuestaCorrecta`. Escribe su explicación en `explicacionCorrecta` y las otras dos en `explicacionDistractores`, usando la letra que corresponde a cada error.
4. Para separar párrafos, escribe `\n\n` dentro de `enunciado`. El contenido se presenta como texto.
5. Deja `imagenUrl` en `null` si no hay imagen. Si guardas una en `public/imagenes/caso.webp`, usa `"./imagenes/caso.webp"`. Puedes añadir `imagenAlt` con una descripción que comunique los datos de la figura sin revelar la solución. Cuando la imagen sea esencial, conserva una alternativa textual equivalente en el caso. Para la versión portátil copia esa carpeta de imágenes al lado del HTML. Una URL externa necesita conexión.
6. Ejecuta `npm test`. Mientras usas `npm run dev` verás los cambios al guardar. Vuelve a compilar después de cada edición para actualizar la versión de distribución.

Los registros incompletos o duplicados se omiten y la pantalla de inicio avisa de sus posiciones. La validez sintáctica del JSON es necesaria para compilar.

## Cómo funciona

- **Práctica por tema.** Se registra el primer intento. Al responder se identifica la alternativa correcta y aparece su explicación. Solo se explica un distractor si se eligió.
- **Simulacro real.** Permite cambiar o quitar respuestas y marcar preguntas independientes de su estado. El reloj usa un plazo total, tres minutos por pregunta de forma predeterminada. La pausa guarda el tiempo restante y oculta las preguntas. Abrir la ayuda también pausa el reloj. El tiempo sigue corriendo si cambias de pestaña sin pausar. Al agotarse, se guarda la sesión automáticamente. También puedes desactivar el límite antes de comenzar.
- **Cantidad.** Se usan hasta 60 preguntas por sesión. Si hay más disponibles que las solicitadas, la selección es aleatoria sin reemplazo. En otro caso se mantiene el orden del archivo.
- **Resultados.** Cada acierto suma 1,5 puntos. Errores y omisiones suman cero y se revisan por separado. Las sesiones cortas muestran el puntaje real y la distancia al mínimo sin extrapolar. La indicación de clasificación corresponde únicamente a un simulacro completo de 60 preguntas y no acredita un resultado oficial.
- **Historial.** El navegador conserva las preferencias y hasta diez sesiones en `localStorage`. `sessionStorage` permite recuperar el intento activo al recargar la pestaña. Para evitar correcciones obsoletas, la app excluye intentos cuyas preguntas se hayan modificado o eliminado. El historial es local a cada navegador y dirección. El almacenamiento de archivos abiertos con doble clic depende del navegador. Se puede practicar aunque el almacenamiento esté bloqueado.
- **Privacidad.** Las claves y explicaciones están en el frontend y pueden inspeccionarse. La app está pensada para estudiar. No tiene servidor de calificaciones ni analítica.

## Mantenimiento

| Archivo o carpeta | Responsabilidad |
| --- | --- |
| `src/App.jsx` | Vistas, preferencias, almacenamiento y foco de navegación. |
| `src/components/` | Cabecera, configuración, preguntas, reloj, mapa, resultados y diálogos. |
| `src/lib/bank.js` | Validación, escalas, agrupación y muestreo. |
| `src/lib/session.js` | Reloj, estados de respuesta, puntuación y restauración. |
| `src/lib/state.js` | Transiciones de la interfaz y acceso al almacenamiento local. |
| `src/styles.css` y `src/session.css` | Tipografía, contraste, controles y adaptación a pantallas pequeñas. |
| `tests/session.test.js` | Pruebas con el ejecutor integrado de Node.js. |

## Accesibilidad y referencias

La letra parte de 19 px y se ajusta entre 18 y 32 px, respetando también las preferencias del navegador. Usa Tab y Mayús + Tab para desplazarte, las flechas para cambiar de modalidad, Espacio para responder y Escape para cerrar diálogos. Las opciones tienen un mínimo de 56 px de altura. El texto y los símbolos acompañan a los colores de estado.

Las comprobaciones de teclado, contraste, tamaño y navegación no constituyen una certificación de conformidad WCAG AAA. Es recomendable validar el banco definitivo con lectores de pantalla y docentes, especialmente tras incorporar imágenes.

- [MINEDU — Prueba Nacional de Ascenso 2026](https://evaluaciondocente.perueduca.pe/ascenso26/prueba-nacional/)
- [MINEDU — Tabla de mínimos por escala, anexo I, cuadro 1, página 46](https://evaluaciondocente.perueduca.pe/media/11763130952RVMN1262025MINEDU.pdf#page=46)
- [W3C — WCAG 2.2](https://www.w3.org/TR/WCAG22/)
