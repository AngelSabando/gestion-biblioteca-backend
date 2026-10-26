import cors from 'cors';
import express, { Application } from 'express';

import { errorHandler } from './middlewares/error.middleware';
import { appRouter } from './routes';

const app: Application = express();

// Middlewares globales
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas de la API v1
app.use('/api/v1', appRouter);

// Manejador centralizado de errores
app.use(errorHandler);

export { app };
