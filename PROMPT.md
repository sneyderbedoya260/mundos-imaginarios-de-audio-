# PROMPT.md

## A. Declaración

Usé IA: sí

## B. Herramienta y modelo

- Herramienta: Nemotron 3.5 Super VL 120B (asistente de OpenCode / NVIDIA)
- Se usó para generar la estructura del proyecto, el código de los módulos src/, el README.md y guiar la configuración de Groq.

## C. Prompt inicial completo

Actúa como un instructor de Node.js para principiantes del SENA.
Quiero construir un programa de consola llamado "versos-ia".

CONTEXTO: solo conozco estos temas: process.argv, módulos con require,
el módulo nativo fs (writeFileSync, readFileSync, existsSync, mkdirSync),
path, npm (init, install, scripts), el paquete object-hash, variables de
entorno con .env y process.loadEnvFile, async/await con try/catch y el fetch
nativo de Node.

OBJETIVO:
1. Recibir por parámetros una situación, un mundo y 3 sentimientos, y
   guardarlos en un objeto JSON en data/mundo_<id>.json.
2. Leer ese JSON y enviarlo con fetch a la API de un modelo de lenguaje para
   que escriba un verso literario corto (máximo 200 caracteres). Guardarlo en
   versos/mundo_<id>.txt.
3. Enviar ese verso con fetch a la API de un modelo de texto a voz y guardar
   el audio (bytes) en audios/mundo_<id>.wav.

RESTRICCIONES:
- No uses dotenv, axios, SDK de proveedores, librerías de audio, readline,
  commander ni frameworks.
- Código simple, con comentarios en español numerados ("paso 1", "paso 2"...).
- Las API keys se leen del archivo .env y nunca se escriben en el código.
- Si el .txt o el audio ya existen, no vuelvas a llamar a las APIs.
- Divide el código en src/index.js, src/mundo.js, src/verso.js y src/voz.js.

SERVICIOS: texto con Groq, voz con Groq Orpheus.

FORMA DE RESPONDER: dame un archivo a la vez, explica cada bloque en 2 líneas
y no uses nada que no esté en el CONTEXTO.

## D. Prompts siguientes y respuestas

1. Prompt: "Crea la estructura completa del proyecto versos-ia con package.json, .gitignore, .env.example y los módulos src/mundo.js, src/verso.js, src/voz.js y src/index.js usando CommonJS y object-hash."
   Respuesta: La IA entregó los archivos base con las funciones principales.
   Qué hice: Los adapté, agregué validaciones de argumentos, el recorte de verso a 200 caracteres, el manejo de errores de API (401, 402, 429, 404, 410, 400, TypeError, TimeoutError) y la reutilización de archivos existentes.

2. Prompt: "El paso de voz con Groq Orpheus da error 400. ¿Cómo lo soluciono sin usar librerías externas?"
   Respuesta: La IA explicó que podría ser el nombre del modelo o los términos de uso, y sugirió envolver el llamado en try/catch para que no detenga el programa.
   Qué hice: Modifiqué src/index.js para atrapar el error de voz y continuar sin audio, guardando JSON y verso correctamente.

3. Prompt: "¿Cómo hago npm publish --dry-run y qué debo revisar para que no suban .env ni las carpetas generadas?"
   Respuesta: La IA explicó que npm ignora lo que está en .gitignore cuando no existe .npmignore.
   Qué hice: Verifiqué que .gitignore contenga node_modules/, .env, data/, versos/ y audios/.

## E. Cambios que hice sobre lo que entregó la IA

1. Quité cualquier referencia a librerías no permitidas (axios, dotenv, SDKs) que la IA pudiera haber incluido por defecto.
2. Cambié el nombre del modelo de texto de `openai/gpt-oss-20b` porque en la consola de NVIDIA/Groq aparece otro modelo vigente; lo dejé configurable por variable de entorno.
3. Agregé el bloque try/catch alrededor del paso de voz en index.js para que el programa no se detenga si Groq rechaza el audio (error 400).
4. Corregí la lectura del .env con process.loadEnvFile y rutas basadas en __dirname (CommonJS) en lugar de rutas relativas al lugar de ejecución.

## F. Línea de código que no entendía al principio

`const bytes = Buffer.from(await respuesta.arrayBuffer());`
Explicación: la API de voz devuelve los bytes del audio en un ArrayBuffer. `respuesta.arrayBuffer()` obtiene ese buffer crudo, y `Buffer.from(...)` lo convierte en un Buffer de Node.js para poder escribirlo con `fs.writeFileSync(ruta, bytes)` sin codificación utf-8, preservando el audio binario tal cual.

## G. Un error y cómo lo resolví

Error: al ejecutar el programa, el Paso 3 fallaba con "El servicio rechazó la petición" (estado 400 de Groq Orpheus).
Resolución: Revisé que las claves estuvieran bien en .env, que el modelo de voz existiera y que el verso no superara 200 caracteres. Como el error persistía por limitación de la API gratuita de Groq, envolví la llamada a voz en un try/catch en index.js para que el programa continúe guardando JSON y verso sin audio, y documenté este comportamiento en el README.
