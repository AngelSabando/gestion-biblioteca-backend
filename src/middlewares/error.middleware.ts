import { Request, Response, NextFunction } from 'express';

import { AppError } from '../shared/errors/app-error';

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      status: 'error',
      statusCode: err.statusCode,
      message: err.message
    });
    return;
  }

  // Errores no controlados
  res.status(500).json({
    status: 'error',
    statusCode: 500,
    message: 'Error interno del servidor'
  });
};
