const fs = require('fs');
const path = require('path');

// paso 8: carga las variables de entorno del archivo .env
function cargarEnv() {
  try {
    process.loadEnvFile(path.join(__dirname, '..', '.env'));
  } catch (e) {
    // si no existe .env, se usan las variables de entorno del sistema
  }
}

cargarEnv();

const VOZ_URL = process.env.VOZ_URL;
const VOZ_API_KEY = process.env.VOZ_API_KEY;
const VOZ_MODELO = process.env.VOZ_MODELO;
const VOZ_NOMBRE = process.env.VOZ_NOMBRE;

// paso 9: envía el texto al modelo de voz y devuelve los bytes del audio
async function generarVoz(texto) {
  // limpiar el texto: quitar saltos de línea y espacios dobles para Groq Orpheus
  texto = texto.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();

  let cuerpo;
  let headers = {
    'Authorization': 'Bearer ' + VOZ_API_KEY
  };

  // Detectar si es Cloudflare (el modelo va dentro de la URL) o Groq (el modelo va en el cuerpo)
  const esCloudflare = VOZ_URL.includes('cloudflare.com');

  if (esCloudflare) {
    cuerpo = {
      text: texto,
      speaker: VOZ_NOMBRE,
      encoding: 'linear16',
      container: 'wav'
    };
    headers['Content-Type'] = 'application/json';
  } else {
    // Groq Orpheus
    cuerpo = {
      model: VOZ_MODELO,
      input: texto,
      voice: VOZ_NOMBRE,
      response_format: 'wav'
    };
    headers['Content-Type'] = 'application/json';
  }

  const opciones = {
    method: 'POST',
    headers: headers,
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(60000)
  };

  let respuesta;
  try {
    respuesta = await fetch(VOZ_URL, opciones);
  } catch (error) {
    if (error.name === 'TimeoutError') {
      throw new Error('El servicio de voz tardó demasiado en responder.');
    }
    throw new Error('No se pudo conectar con el servicio de voz. Revisa tu internet o la URL.');
  }

  if (respuesta.status === 401 || respuesta.status === 403) {
    throw new Error('La API key no es válida. Revisa tu archivo .env.');
  }
  if (respuesta.status === 402 || respuesta.status === 429) {
    const retry = respuesta.headers.get('retry-after');
    let msg = 'Superaste el límite gratuito. Espera un momento';
    if (retry) {
      msg += ' (revisa el encabezado retry-after: ' + retry + ')';
    }
    throw new Error(msg + '.');
  }
  if (respuesta.status === 404 || respuesta.status === 410) {
    throw new Error('El modelo o la URL no existen. Revisa tu configuración.');
  }
  if (respuesta.status === 400) {
    throw new Error('El servicio rechazó la petición. Revisa el modelo, la voz o que el verso no supere los 200 caracteres.');
  }
  if (!respuesta.ok) {
    throw new Error('El servicio de voz respondió con error: ' + respuesta.status);
  }

  const contentType = respuesta.headers.get('content-type') || '';

  let bytes;
  if (contentType.startsWith('audio/')) {
    // los bytes del audio llegan directamente
    bytes = Buffer.from(await respuesta.arrayBuffer());
  } else {
    // el audio viene en base64 dentro de un JSON
    const datosJson = await respuesta.json();
    // buscar el texto base64 en el JSON (puede estar en distintos campos)
    let textoBase64 = '';
    if (typeof datosJson === 'object' && datosJson !== null) {
      textoBase64 = datosJson.audio || datosJson.data || datosJson.base64 || '';
      if (typeof textoBase64 !== 'string') {
        textoBase64 = JSON.stringify(datosJson);
      }
    }
    bytes = Buffer.from(textoBase64, 'base64');
  }

  if (bytes.length === 0) {
    throw new Error('El servicio de voz no devolvió bytes de audio.');
  }

  // validar que empiece por RIFF, la marca de todo archivo WAV
  const inicio = bytes.toString('ascii', 0, 4);
  if (inicio !== 'RIFF') {
    throw new Error('El servicio no devolvió un archivo de audio WAV válido.');
  }

  return bytes;
}

// paso 10: guarda el audio en un archivo .wav
function guardarAudio(id, bytes) {
  const audiosDir = path.join(__dirname, '..', 'audios');
  if (!fs.existsSync(audiosDir)) {
    fs.mkdirSync(audiosDir, { recursive: true });
  }

  const ruta = path.join(audiosDir, 'mundo_' + id + '.wav');
  // los bytes se guardan tal cual, SIN pasar 'utf-8'
  fs.writeFileSync(ruta, bytes);
  return ruta;
}

module.exports = {
  generarVoz: generarVoz,
  guardarAudio: guardarAudio
};
