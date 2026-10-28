import cors from 'cors';
import express from 'express';

import { errorHandler } from './middlewares/error.middleware.js';
import { appRouter } from './routes.js';

const app = express();

// SEGURIDAD HTTP: Desactivar la cabecera X-Powered-By para evitar divulgación de versión (javascript:S5689)
app.disable('x-powered-by');

// SEGURIDAD CORS: Restringir orígenes permitidos explícitos en lugar de comodín abierto (javascript:S5122)
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:4200'
];

app.use(cors({
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas de la API v1
app.use('/api/v1', appRouter);

// Manejador centralizado de errores
app.use(errorHandler);

export { app };
