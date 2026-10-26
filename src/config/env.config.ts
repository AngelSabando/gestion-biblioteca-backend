import dotenv from 'dotenv';

dotenv.config();

export interface IEnvConfig {
  port: number;
  nodeEnv: string;
  dbHost: string;
  dbPort: number;
  dbUser: string;
  dbPass: string;
  dbName: string;
}

export const envConfig: IEnvConfig = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  dbHost: process.env.DB_HOST || 'localhost',
  dbPort: Number(process.env.DB_PORT) || 3306,
  dbUser: process.env.DB_USER || 'root',
  dbPass: process.env.DB_PASSWORD || '',
  dbName: process.env.DB_NAME || 'biblioteca_digital'
};
