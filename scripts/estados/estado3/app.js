import cors from 'cors';
import express from 'express';

import { errorHandler } from './middlewares/error.middleware.js';
import { appRouter } from './routes.js';

const app = express();

// Middlewares globales limpios y seguros
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas de la API v1
app.use('/api/v1', appRouter);

// Manejador centralizado de errores
app.use(errorHandler);

export { app };

