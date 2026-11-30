const fs = require('fs');
const path = require('path');

// paso 5: carga las variables de entorno del archivo .env
function cargarEnv() {
  try {
    process.loadEnvFile(path.join(__dirname, '..', '.env'));
  } catch (e) {
    // si no existe .env, se usan las variables de entorno del sistema
  }
}

cargarEnv();

const TEXTO_URL = process.env.TEXTO_URL;
const TEXTO_API_KEY = process.env.TEXTO_API_KEY;
const TEXTO_MODELO = process.env.TEXTO_MODELO;
const VERSO_IDIOMA = process.env.VERSO_IDIOMA || 'español';

// paso 6: consulta al modelo de lenguaje y devuelve el verso
async function escribirVerso(mundo) {
  const mensajeSistema = `Eres un poeta. Escribe un solo verso literario de 2 a 4 líneas, poesía y no una explicación ni un cuento.
El verso debe estar en el idioma: ${VERSO_IDIOMA}.
Máximo 180 caracteres en total, contando espacios y saltos de línea.
Debe evocar la situación y el mundo con imágenes y metáforas.
Debe expresar los 3 sentimientos: sugiérelos con imágenes, no los nombres como una lista.
Sin título, sin markdown, sin comillas, sin corchetes, sin emojis y sin notas aclaratorias.`;

  const cuerpo = {
    model: TEXTO_MODELO,
    messages: [
      { role: 'system', content: mensajeSistema },
      { role: 'user', content: JSON.stringify(mundo) }
    ]
  };

  const opciones = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + TEXTO_API_KEY
    },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(30000)
  };

  let respuesta;
  try {
    respuesta = await fetch(TEXTO_URL, opciones);
  } catch (error) {
    if (error.name === 'TimeoutError') {
      throw new Error('El servicio de texto tardó demasiado en responder.');
    }
    throw new Error('No se pudo conectar con el servicio de texto. Revisa tu internet o la URL.');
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
    throw new Error('El servicio de texto respondió con error: ' + respuesta.status);
  }

  const datos = await respuesta.json();
  let verso = datos.choices[0].message.content;
  verso = verso.trim();

  if (verso === '') {
    throw new Error('El modelo devolvió un verso vacío.');
  }

  // si supera los 200 caracteres, recórtala
  if (verso.length > 200) {
    const corte = verso.lastIndexOf('\n', 200);
    if (corte !== -1) {
      verso = verso.slice(0, corte);
    } else {
      verso = verso.slice(0, 200);
    }
    console.log('Aviso: el verso superó los 200 caracteres y fue recortado.');
  }

  // normalizar para la API de voz: unir líneas con espacios y quitar espacios dobles
  verso = verso.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();

  return verso;
}

// paso 7: guarda el verso en un archivo .txt
function guardarVerso(id, verso) {
  const versosDir = path.join(__dirname, '..', 'versos');
  if (!fs.existsSync(versosDir)) {
    fs.mkdirSync(versosDir, { recursive: true });
  }

  const ruta = path.join(versosDir, 'mundo_' + id + '.txt');
  fs.writeFileSync(ruta, verso, 'utf-8');
  return ruta;
}

module.exports = {
  escribirVerso: escribirVerso,
  guardarVerso: guardarVerso
};
