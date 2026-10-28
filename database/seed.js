import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';

import { envConfig } from '../src/config/env.config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runSeed() {
  console.info('[SEED] Iniciando población de datos simulados...');

  // Conexión directa con multipleStatements habilitado para scripts SQL masivos
  const connection = await mysql.createConnection({
    host: envConfig.dbHost,
    port: envConfig.dbPort,
    user: envConfig.dbUser,
    password: envConfig.dbPass,
    database: envConfig.dbName,
    multipleStatements: true
  });

  try {
    const seedSqlPath = path.join(__dirname, 'seed.sql');
    const sqlContent = fs.readFileSync(seedSqlPath, 'utf8');

    console.info(`[SEED] Ejecutando sentencias desde: ${seedSqlPath}`);
    await connection.query(sqlContent);

    console.info('========================================================');
    console.info(' [SEED EXITOSO] Datos simulados insertados correctamente:');
    console.info(' - 5 Usuarios (Admin, Bibliotecario, Lectores, Suspendido)');
    console.info(' - 5 Libros (Disponibles, Agotados, con Licencias)');
    console.info(' - 4 Préstamos (Activos a tiempo, Devueltos, y en Mora)');
    console.info(' - 3 Penalizaciones (Pendientes y Pagadas)');
    console.info('========================================================');
  } catch (error) {
    console.error('[SEED ERROR] Error al insertar datos simulados:', error.message);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

runSeed();
