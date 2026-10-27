import { AppError } from '../shared/errors/app-error.js';

export const errorHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      status: 'error',
      statusCode: err.statusCode,
      message: err.message
    });
    return;
  }

  res.status(500).json({
    status: 'error',
    statusCode: 500,
    message: 'Error interno del servidor'
  });
};
