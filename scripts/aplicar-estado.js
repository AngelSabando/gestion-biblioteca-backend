import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const estado = process.argv[2];

if (!estado || !['1', '2', '3'].includes(estado)) {
  console.error('\n[ERROR] Debe especificar el número de estado: 1, 2 o 3.');
  console.error('Uso: node scripts/aplicar-estado.js <1|2|3>\n');
  process.exit(1);
}

function copyFile(srcRelative, destRelative) {
  const src = path.join(rootDir, srcRelative);
  const dest = path.join(rootDir, destRelative);
  fs.copyFileSync(src, dest);
}

function copyModuleFiles(sourceEstado) {
  const folder = `scripts/estados/${sourceEstado}`;
  copyFile(`${folder}/users/user.repository.js`, 'src/modules/users/repositories/user.repository.js');
  copyFile(`${folder}/users/user.service.js`, 'src/modules/users/services/user.service.js');
  copyFile(`${folder}/books/book.repository.js`, 'src/modules/books/repositories/book.repository.js');
  copyFile(`${folder}/books/book.service.js`, 'src/modules/books/services/book.service.js');
  copyFile(`${folder}/loans/loan.repository.js`, 'src/modules/loans/repositories/loan.repository.js');
  copyFile(`${folder}/loans/loan.service.js`, 'src/modules/loans/services/loan.service.js');
  copyFile(`${folder}/penalties/penalty.repository.js`, 'src/modules/penalties/repositories/penalty.repository.js');
  copyFile(`${folder}/penalties/penalty.service.js`, 'src/modules/penalties/services/penalty.service.js');
  copyFile(`${folder}/app.js`, 'src/app.js');
}

console.info(`\n===============================================================`);
console.info(` APLICANDO ESTADO ${estado} PARA SIMULACIÓN EN SONARQUBE`);
console.info(`===============================================================`);

if (estado === '1') {
  // Estado 1: Código con múltiples vulnerabilidades, bugs, hotspots y muy baja cobertura
  copyModuleFiles('estado1');

  console.info('[1/3] Código vulnerable inyectado:');
  console.info('      - 8+ Inyecciones SQL por concatenación directa.');
  console.info('      - 4 Security Hotspots (Math.random, CORS con credentials, Hardcoded API Keys, MD5).');
  console.info('      - 5 Bugs de confiabilidad (comparaciones con NaN, asignaciones en if, forEach async).');
  console.info('      - 40+ Code Smells (alta complejidad cognitiva, código duplicado, var, código comentado).');
  console.info('[2/3] Generando cobertura reducida (~15%)...');

  try {
    // Corre solo un subconjunto mínimo para generar ~15% de coverage en lcov
    execSync('node --experimental-vm-modules node_modules/jest/bin/jest.js src/modules/users/tests/user.service.spec.js -t "debe obtener el perfil" --coverage --coverageThreshold="{}"', {
      cwd: rootDir,
      stdio: 'inherit'
    });
  } catch (_e) {
    // OK
  }

  console.info('\n---------------------------------------------------------------');
  console.info(' [ESTADO 1 LISTO CON MAXIMO IMPACTO]');
  console.info(' - Vulnerabilidades y Hotspots masivos listos para detección.');
  console.info(' - Cobertura: Reducida (< 20% en coverage/lcov.info).');
  console.info('\n Siguiente paso:');
  console.info('   npm run sonar -- -Dsonar.projectVersion="1.0.0-vulnerable"');
  console.info('---------------------------------------------------------------\n');

} else if (estado === '2') {
  // Estado 2: Código vulnerable + Suite completa de pruebas agregadas (> 75% cobertura)
  copyModuleFiles('estado1');

  // Incorporar los archivos de pruebas unitarias faltantes
  copyFile('scripts/estados/estado2/tests/user.evaluation.spec.js', 'src/modules/users/tests/user.evaluation.spec.js');
  copyFile('scripts/estados/estado2/tests/book.classification.spec.js', 'src/modules/books/tests/book.classification.spec.js');
  copyFile('scripts/estados/estado2/tests/loan.risk.spec.js', 'src/modules/loans/tests/loan.risk.spec.js');
  copyFile('scripts/estados/estado2/tests/penalty.collection.spec.js', 'src/modules/penalties/tests/penalty.collection.spec.js');

  console.info('[1/3] Código vulnerable mantenido en los 4 módulos.');
  console.info('[2/3] Ejecutando suite completa con 43 pruebas unitarias Jest...');

  try {
    execSync('npm test', { cwd: rootDir, stdio: 'inherit' });
  } catch (_e) {
    // OK
  }

  console.info('\n---------------------------------------------------------------');
  console.info(' [ESTADO 2 LISTO]');
  console.info(' - Vulnerabilidades: 12 presentes (Security Rating D/E).');
  console.info(' - Bugs: 9 presentes (Reliability Rating D).');
  console.info(' - Cobertura generada: SALTO A >75% en coverage/lcov.info.');
  console.info('\n Siguiente paso:');
  console.info('   npm run sonar -- -Dsonar.projectVersion="1.1.0-con-pruebas"');
  console.info('---------------------------------------------------------------\n');

} else if (estado === '3') {
  // Estado 3: Código limpio y seguro + Suite completa de pruebas (>94% cobertura)
  copyModuleFiles('estado3');

  // Limpiar tests temporales del estado 2
  const extraTests = [
    'src/modules/users/tests/user.evaluation.spec.js',
    'src/modules/books/tests/book.classification.spec.js',
    'src/modules/loans/tests/loan.risk.spec.js',
    'src/modules/penalties/tests/penalty.collection.spec.js'
  ];
  extraTests.forEach(t => {
    const p = path.join(rootDir, t);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  });

  console.info('[1/3] Archivos limpios y seguros restaurados (Sentencias preparadas, bcrypt/sha, Clean Code).');
  console.info('[2/3] Ejecutando suite completa de 39 pruebas unitarias...');

  try {
    execSync('npm test', { cwd: rootDir, stdio: 'inherit' });
  } catch (_e) {
    // OK
  }

  console.info('\n---------------------------------------------------------------');
  console.info(' [ESTADO 3 LISTO]');
  console.info(' - Vulnerabilidades: 0.');
  console.info(' - Security Hotspots: 0.');
  console.info(' - Code Smells y Secretos: 0.');
  console.info(' - Cobertura: >94%.');
  console.info('\n Siguiente paso (Quality Gate en VERDE):');
  console.info('   npm run sonar -- -Dsonar.projectVersion="1.2.0-clean-code"');
  console.info('---------------------------------------------------------------\n');
}
