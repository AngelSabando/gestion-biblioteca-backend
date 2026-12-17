import path from 'node:path';
import { fileURLToPath } from 'node:url';

import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { errorHandler } from './middlewares/error.middleware.js';
import { appRouter } from './routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, '..', 'public');

const app = express();

// SEGURIDAD HTTP: Desactivar la cabecera X-Powered-By para evitar divulgación de versión (javascript:S5689)
app.disable('x-powered-by');

// SEGURIDAD HTTP GLOBAL (OWASP ZAP): Helmet antes de todas las rutas, 404 y manejador de errores
// Establece X-Content-Type-Options: nosniff, oculta X-Powered-By y define CSP estricto con directivas sin fallback
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        baseUri: ["'none'"],
        frameAncestors: ["'none'"],
        formAction: ["'none'"]
      }
    }
  })
);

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

// Servir interfaz frontend estática para pruebas de UI (solo archivos reales de public/ ajustan CSP a 'self')
app.use(
  express.static(publicDir, {
    setHeaders: (res) => {
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; base-uri 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; form-action 'none'"
      );
    }
  })
);

// Rutas de la API v1
app.use('/api/v1', appRouter);

// Middleware 404 en formato JSON (evita la respuesta HTML por defecto de Express)
app.use((_req, res) => {
  res.status(404).json({
    status: 'error',
    statusCode: 404,
    message: 'Ruta no encontrada'
  });
});

// Manejador centralizado de errores
app.use(errorHandler);

export { app };
