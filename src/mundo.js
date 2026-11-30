const fs = require('fs');
const path = require('path');
const hash = require('object-hash');

// paso 1: valida los argumentos recibidos por process.argv
function validarArgumentos(args) {
  // args son los argumentos después de "npm start --"
  // deben ser exactamente 5: situación, mundo, sentimiento1, sentimiento2, sentimiento3
  if (args.length !== 5) {
    console.error('Error: se requieren exactamente 5 argumentos.');
    console.error('Uso: npm start -- "<situación>" "<mundo>" <sentimiento1> <sentimiento2> <sentimiento3>');
    process.exitCode = 1;
    return false;
  }

  for (let i = 0; i < args.length; i++) {
    if (!args[i] || args[i].trim() === '') {
      console.error('Error: el argumento ' + (i + 1) + ' no puede estar vacío ni tener solo espacios.');
      console.error('Uso: npm start -- "<situación>" "<mundo>" <sentimiento1> <sentimiento2> <sentimiento3>');
      process.exitCode = 1;
      return false;
    }
  }

  // los 3 sentimientos deben ser distintos (sin distinguir mayúsculas de minúsculas)
  const sentimientos = [args[2], args[3], args[4]];
  const sentimientosMinusculas = sentimientos.map(function (s) { return s.toLowerCase(); });
  for (let i = 0; i < sentimientosMinusculas.length; i++) {
    for (let j = i + 1; j < sentimientosMinusculas.length; j++) {
      if (sentimientosMinusculas[i] === sentimientosMinusculas[j]) {
        console.error('Error: los 3 sentimientos deben ser distintos (sin distinguir mayúsculas de minúsculas).');
        console.error('Uso: npm start -- "<situación>" "<mundo>" <sentimiento1> <sentimiento2> <sentimiento3>');
        process.exitCode = 1;
        return false;
      }
    }
  }

  return true;
}

// paso 2: crea el objeto mundo con id, situacion, mundo, sentimientos y creadoEn
function crearMundo(args) {
  const situacion = args[0];
  const mundo = args[1];
  const sentimientos = [args[2], args[3], args[4]];

  // el id son los primeros 8 caracteres del hash de { situacion, mundo, sentimientos }
  // sin incluir creadoEn: si se incluyera, el id cambiaria en cada ejecucion
  // y nunca se podrian reutilizar los archivos generados
  const id = hash({ situacion, mundo, sentimientos }).slice(0, 8);

  return {
    id: id,
    situacion: situacion,
    mundo: mundo,
    sentimientos: sentimientos,
    creadoEn: new Date().toISOString()
  };
}

// paso 3: guarda el objeto mundo en un archivo JSON
function guardarMundo(mundo) {
  const dataDir = path.join(__dirname, '..', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const ruta = path.join(dataDir, 'mundo_' + mundo.id + '.json');
  fs.writeFileSync(ruta, JSON.stringify(mundo, null, 2));
  return ruta;
}

// paso 4: lee el JSON desde una ruta dada
function leerMundo(ruta) {
  const contenido = fs.readFileSync(ruta, 'utf-8');
  return JSON.parse(contenido);
}

module.exports = {
  validarArgumentos: validarArgumentos,
  crearMundo: crearMundo,
  guardarMundo: guardarMundo,
  leerMundo: leerMundo
};
