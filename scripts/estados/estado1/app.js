import cors from 'cors';
import express from 'express';

import { errorHandler } from './middlewares/error.middleware.js';
import { appRouter } from './routes.js';

const app = express();

// SECURITY HOTSPOT (javascript:S5122): CORS excesivamente permisivo con credentials
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// SECURITY HOTSPOT / VULNERABILIDAD: Endpoint de debug con eval dinámico (javascript:S1523)
app.post('/api/v1/debug-eval', (req, res) => {
  var code = req.body.code;
  var result = eval(code); // VULNERABILIDAD: Ejecución de código arbitrario
  res.json({ result });
});

// Rutas de la API v1
app.use('/api/v1', appRouter);

// Manejador centralizado de errores
app.use(errorHandler);

export { app };

