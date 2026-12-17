import mysql from 'mysql2/promise';

import { envConfig } from './env.config.js';

export const dbPool = mysql.createPool({
  host: envConfig.dbHost,
  port: envConfig.dbPort,
  user: envConfig.dbUser,
  password: envConfig.dbPass,
  database: envConfig.dbName,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 20,
  connectTimeout: 10000,
  queueLimit: 0
});
