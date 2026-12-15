# Aula Ascenso

Frontend gratuito de preparación para el Examen de Ascenso Docente de Perú. Incluye los niveles de Educación Primaria e Inicial y funciona sin registro. React 19, Vite 7, Tailwind CSS 4 y Lucide React.

## Abrir sin instalar nada

Descomprime el ZIP y abre **Aula-Ascenso.html** con un navegador moderno. El archivo lleva dentro las fuentes, las ilustraciones, las figuras y las preguntas. Puedes copiar solo ese HTML para trabajar sin conexión. La página de referencia del MINEDU en Ayuda requiere internet.

El navegador puede limitar el almacenamiento al abrir archivos locales o usar una ventana privada. Para conservar tu historial usa el mismo navegador, perfil y ubicación. Si el navegador bloquea el almacenamiento, puedes seguir practicando.

## Trabajar con React

Usa Node.js 22.12 o posterior. En la carpeta que contiene `package.json`, ejecuta lo siguiente en una terminal.

```sh
npm ci
npm run dev
```

Abre la dirección que imprima Vite. Para comprobar el proyecto y generar las dos versiones, ejecuta estos comandos.

```sh
npm test
npm run build
npm run portable
```

- La compilación web queda en `dist/`. Sirve esa carpeta completa mediante HTTP o HTTPS. Las rutas con # permiten instalarla también en una subcarpeta. Cada nivel se carga al entrar. Para revisar la compilación local, ejecuta `npm run preview`.
- El comando portátil regenera `Aula-Ascenso.html` con todos los recursos locales y las licencias. Este archivo incluye ambos bancos para que se pueda abrir desde disco. Vuelve a generarlo después de editar el código o los datos.
- No se necesita servidor de aplicación, base de datos ni una clave de API. Las claves de respuesta forman parte del cliente, por lo que el proyecto está pensado para el estudio personal.

## Recorrido

- **Empezar** lleva a una pantalla con dos opciones, Primaria e Inicial. **Iniciar un simulacro ahora** abre el mismo selector y deja seleccionado Simulacro al entrar al nivel.
- **Practicar** permite elegir tema, cantidad y escala. La primera respuesta se conserva. El verde explica el acierto y el ámbar explica el error que se eligió.
- **Simulacro** permite elegir año, forma, cantidad, escala y tiempo. El valor inicial es de tres minutos por pregunta. Sesenta preguntas disponen de 180 minutos en total. Si eliges menos preguntas, se conservan las primeras en su orden original. Puedes pausar, desactivar el límite al configurar, cambiar respuestas y marcar preguntas antes de terminar.
- **Mis errores** agrupa por pregunta el último intento contestado en las diez sesiones recientes del nivel. Si aciertas en otro intento terminado, sale de la lista. Omitir una pregunta no la elimina.
- **Resultados** permite revisar una pregunta a la vez y filtrar por correctas, incorrectas, omitidas o marcadas. Para crear un PDF, pulsa **Imprimir o guardar en PDF** y elige **Guardar como PDF** en el navegador. El informe incluye el resumen, la respuesta marcada, la clave y las explicaciones.
- Cada acierto vale 1,5 puntos. Los errores y las omisiones suman cero. En una sesión corta se muestra la distancia al mínimo de 60 preguntas sin extrapolar la puntuación. El resultado es orientativo y no acredita el ascenso.

| Escala | Aciertos mínimos | Puntos |
| --- | ---: | ---: |
| 2.ª | 36 | 54 |
| 3.ª | 38 | 57 |
| 4.ª | 40 | 60 |
| 5.ª | 42 | 63 |
| 6.ª | 44 | 66 |
| 7.ª y 8.ª | 46 | 69 |

## Material y criterios de edición

Los cuadernillos y las claves corresponden al MINEDU. La aplicación es independiente. Se redactaron explicaciones didácticas propias para la respuesta correcta y para cada una de las dos alternativas incorrectas. Los temas son una clasificación de estudio.

| Nivel | Años | Formas por año | Posiciones de simulacro | Preguntas para práctica sin repeticiones entre años |
| --- | --- | ---: | ---: | ---: |
| Primaria | 2021, 2023 y 2024 | 2 | 360 | 178 |
| Inicial | 2021, 2023 y 2024 | 2 | 360 | 175 |

Se transcribieron 180 preguntas por nivel antes de agrupar las repeticiones entre años. Cada forma de 60 preguntas conserva su orden y sus claves. Los 12 cuadernillos representan 720 posiciones, con 360 registros base y 1080 explicaciones. En cuatro preguntas de Primaria se conserva una variación de redacción entre formas. Para practicar se agrupan siete repeticiones o versiones muy próximas entre convocatorias. Los simulacros mantienen todos los registros originales.

Se normalizaron espacios, cortes de línea, caracteres de imprenta y representación de algunas tablas. Se conservaron 17 figuras en WebP con texto alternativo y ampliación. En Primaria 2021, preguntas 16 y 17 de la forma 1 y 46 y 47 de la forma 2, se resumió el procedimiento del caso de ciencias. La interfaz lo indica. No se incluyen los PDF originales.

- La hoja adjunta para Primaria 2024, forma 1, repetía la de Inicial. Se usó la [hoja de respuestas oficial A04-EBRP-11](https://evaluaciondocente.perueduca.pe/media/11733431330A04_EBR-Primaria_11_clv.pdf).
- La hoja adjunta de Primaria 2023, forma 2, indica «forma 1» en el subtítulo. Su código A05-EBRP-12 y sus 60 claves corresponden al orden de la forma 2.
- Los mínimos de escala se encuentran en `src/lib/bank.js`. Antes de utilizar una convocatoria nueva, consulta la [información de la prueba nacional](https://evaluaciondocente.perueduca.pe/ascenso26/prueba-nacional/).

## Añadir una pregunta de práctica

Edita el arreglo vacío en `src/data/questions.json`. Cada registro debe tener un identificador nuevo. Usa exactamente «Primaria» o «Inicial» como nivel. La interfaz muestra un selector de especialidad cuando hay más de una en el nivel. El ejemplo siguiente solo ilustra el formato y no está cargado en la aplicación.

```json
[
  {
    "id": "propia-001",
    "nivel": "Primaria",
    "especialidad": "Primaria",
    "tema": "Matemática",
    "enunciado": "¿Cuál es la mitad de 12?",
    "imagenUrl": null,
    "alternativas": { "a": "4", "b": "6", "c": "8" },
    "respuestaCorrecta": "b",
    "explicacionCorrecta": "Al repartir 12 en dos grupos iguales, cada grupo tiene 6.",
    "explicacionDistractores": {
      "a": "Al juntar dos grupos de 4 se obtiene 8. Faltan 4 para completar 12.",
      "c": "Dos grupos de 8 sumarían 16. Esa cantidad supera el total de 12."
    }
  }
]
```

Puedes añadir `contexto` para una lectura inicial. Si hay una figura, guárdala en `public/figuras/`, escribe una ruta como `./figuras/ejemplo.webp` en `imagenUrl` y agrega una descripción en `imagenAlt`. Usa imágenes locales para que el HTML portátil funcione sin conexión.

## Organización del proyecto

- `src/data/primaria.json` y `src/data/inicial.json` contienen las preguntas históricas. En cada nivel, `contextos` guarda las lecturas compartidas, `preguntas` guarda los registros y `examenes` define el orden de las dos formas de cada año. El campo `variantes` conserva cambios de redacción. El campo `equivalente` enlaza repeticiones entre años.
- `src/components/` agrupa portada, selector de nivel, configuración, preguntas, reloj, mapa, resultados, ayuda y confirmaciones.
- `src/lib/` reúne la validación del banco, selección de preguntas, cronómetro, calificación, almacenamiento y recuperación de sesiones. El navegador conserva las preferencias y los diez últimos resultados por nivel en localStorage. La sesión activa usa sessionStorage en la pestaña actual. El reloj sigue corriendo durante una recarga salvo que el simulacro esté en pausa.
- `tests/keys.json` es una copia de control de las claves. Las pruebas cotejan las 720 posiciones, revisan las referencias de las figuras, la integridad de las explicaciones, los límites de puntaje, el temporizador y la recuperación. Al ampliar el banco histórico actualiza las pruebas de cantidades y las claves de control.
- `scripts/portable.mjs` construye la versión para abrir con doble clic.

## Accesibilidad

Usa A−, Normal y A+ para ajustar el texto entre 18 y 32 píxeles. Tab avanza entre controles, las flechas recorren las modalidades y Esc cierra los diálogos. La primera pantalla alterna tres ilustraciones cada siete segundos y permite pausar o avanzar. El selector de nivel respeta la preferencia del sistema de reducir movimiento. La corrección usa texto, símbolos y color.

Se han realizado pruebas funcionales y de presentación a distintos anchos. La conformidad integral con WCAG AAA requiere una auditoría específica con tecnologías de asistencia.
