const fs = require('fs');
const path = require('path');

const mundo = require('./mundo');
const verso = require('./verso');
const voz = require('./voz');

// paso 11: función principal que orquesta los tres pasos
async function main() {
  const args = process.argv.slice(2);

  // paso 1: validar y guardar el mundo (JSON)
  if (!mundo.validarArgumentos(args)) {
    return;
  }

  const mundoObj = mundo.crearMundo(args);
  const rutaJson = mundo.guardarMundo(mundoObj);
  console.log('Paso 1: mundo guardado en ' + rutaJson);

  // volver a leer el JSON desde el archivo (no reutilizar el objeto en memoria)
  const mundoLeido = mundo.leerMundo(rutaJson);
  const id = mundoLeido.id;

  // paso 2: obtener el verso (reutilizar si ya existe)
  const versosDir = path.join(__dirname, '..', 'versos');
  const rutaVerso = path.join(versosDir, 'mundo_' + id + '.txt');
  let textoVerso;

  if (fs.existsSync(rutaVerso)) {
    console.log('Paso 2: el verso ya existía, no se llamó al modelo de texto.');
    textoVerso = fs.readFileSync(rutaVerso, 'utf-8');
  } else {
    textoVerso = await verso.escribirVerso(mundoLeido);
    const rutaGuardada = verso.guardarVerso(id, textoVerso);
    console.log('Paso 2: verso guardado en ' + rutaGuardada);
  }

  // paso 3: obtener el audio (reutilizar si ya existe)
  const audiosDir = path.join(__dirname, '..', 'audios');
  const rutaAudio = path.join(audiosDir, 'mundo_' + id + '.wav');

  if (fs.existsSync(rutaAudio)) {
    console.log('Paso 3: el audio ya existía, no se llamó al modelo de voz.');
  } else {
    try {
      // el verso que se envía se lee desde el archivo .txt guardado
      const textoParaVoz = fs.readFileSync(rutaVerso, 'utf-8');
      const bytes = await voz.generarVoz(textoParaVoz);
      const rutaGuardada = voz.guardarAudio(id, bytes);
      console.log('Paso 3: audio guardado en ' + rutaGuardada);
    } catch (errorVoz) {
      console.log('Paso 3: no se pudo generar el audio (' + errorVoz.message + '). El programa continua sin audio.');
    }
  }

  console.log('Listo. Revisa las carpetas data/, versos/ y audios/');
}

main().catch(function (error) {
  console.error('Error: ' + error.message);
  process.exitCode = 1;
});
