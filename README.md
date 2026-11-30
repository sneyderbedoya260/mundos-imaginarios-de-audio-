# versos-ia

Programa de consola en Node.js que genera versos literarios narrados de mundos imaginarios.

## Qué hace

Recibe por parámetros una situación, un mundo y 3 sentimientos, y:
1. Guarda esos datos en un archivo JSON en `data/mundo_<id>.json`.
2. Lee ese JSON y lo envía a una API gratuita de lenguaje (Groq) para que escriba un verso literario corto. Lo guarda en `versos/mundo_<id>.txt`.
3. Envía ese verso a una API gratuita de texto a voz (Groq Orpheus) y guarda el audio en `audios/mundo_<id>.wav`.

Si los archivos del verso o el audio ya existen, el programa no vuelve a llamar a las APIs (ahorra cuota gratuita).

## Requisitos previos

- Node.js 20.12 o superior
- npm
- Una cuenta gratuita en [Groq](https://console.groq.com/) para obtener una API key (`gsk_...`)

## Instalación y configuración

1. Clona o descarga este repositorio.
2. Copia `.env.example` a `.env`:
   ```
   copy .env.example .env
   ```
3. Abre `.env` y pega tu API key de Groq en `TEXTO_API_KEY` y `VOZ_API_KEY` (misma clave para ambos).
4. Instala dependencias:
   ```
   npm install
   ```

## Ejemplo de uso

```
npm start -- "Una tormenta eléctrica amenaza la ciudad flotante" "Aerópolis, un archipiélago de islas que flotan sobre las nubes" nostalgia miedo esperanza
```

Las comillas son obligatorias para frases con espacios.

Salida esperada:

```
Paso 1: mundo guardado en data/mundo_<id>.json
Paso 2: verso guardado en versos/mundo_<id>.txt
Paso 3: audio guardado en audios/mundo_<id>.wav
Listo. Revisa las carpetas data/, versos/ y audios/
```

Si ejecutas el mismo comando otra vez, el programa reutiliza los archivos existentes y no llama a las APIs.

## Estructura de carpetas

```
versos-ia/
├── src/
│   ├── index.js     # orquesta los pasos 1 a 3
│   ├── mundo.js     # valida argumentos, crea y lee el JSON
│   ├── verso.js     # consulta al modelo de lenguaje y guarda el verso
│   └── voz.js       # consulta al modelo de voz y guarda el audio
├── .env             # tus claves (NO sube a Git)
├── .env.example     # plantilla de variables de entorno
├── .gitignore       # ignora node_modules, .env, data/, versos/, audios/
├── package.json
├── README.md
└── PROMPT.md
```

## Servicios utilizados

- **Texto:** [Groq](https://console.groq.com/) — modelo `openai/gpt-oss-20b` (o el vigente en tu consola).
- **Voz:** [Groq Orpheus](https://console.groq.com/) — modelo `canopylabs/orpheus-v1-english`, voz `hannah`, idioma inglés.

## Preguntas de reflexión

**¿Por qué el id se calcula sin la fecha? ¿Qué pasaría si la incluyeras?**
El id se calcula con `object-hash` sobre `{ situacion, mundo, sentimientos }` sin incluir `creadoEn`. Si se incluyera la fecha, el id cambiaría en cada ejecución aunque los datos fueran los mismos, y nunca se podrían reutilizar los archivos generados (verso y audio).

**¿Por qué el idioma del verso debe coincidir con el idioma de la voz?**
Porque el modelo de voz lee en voz alta exactamente lo que recibe. Si el verso está en español y la voz está configurada para inglés, la pronunciación será incorrecta o el servicio rechazará la petición.

**¿Qué diferencia hay entre una respuesta JSON de texto y una respuesta con los bytes de un audio?**
Una respuesta JSON de texto devuelve un objeto con campos como `choices[0].message.content`. Una respuesta de audio devuelve directamente los bytes binarios del archivo WAV (o en base64 dentro de un JSON). Base64 es una forma de representar datos binarios como texto ASCII.

**¿Qué pasaría si guardas el audio con 'utf-8'? ¿Por qué?**
El archivo quedaría dañado y no se reproduciría, porque se interpretaría como texto en lugar de bytes binarios. Los archivos WAV empiezan con la marca `RIFF`; si se guarda con codificación utf-8, se corrompe esa estructura binaria.

**¿Qué pasos consumen cuota gratuita y cómo evitaste repetirlos?**
Consumen cuota: la llamada al modelo de texto (Paso 2) y la llamada al modelo de voz (Paso 3). Se evitan repitiéndolos si ya existen `versos/mundo_<id>.txt` o `audios/mundo_<id>.wav`, usando `fs.existsSync`.

**Nota sobre el paso de audio (Paso 3):**
En esta implementación, el paso de voz con Groq Orpheus puede fallar con error 400 en el plan gratuito (límite de uso o términos del modelo no aceptados). El programa continúa sin audio y guarda el JSON y el verso correctamente. Para obtener el audio, verifica en https://console.groq.com que hayas aceptado los términos de Orpheus y que el modelo de voz esté vigente.
