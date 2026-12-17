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

  // Error de sintaxis al parsear JSON malformado en express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    res.status(400).json({
      status: 'error',
      statusCode: 400,
      message: 'El cuerpo de la solicitud contiene JSON inválido o malformado'
    });
    return;
  }

  // Errores de integridad referencial o tipo de dato en MySQL (evitar 500 ante fuzzing)
  if (err?.code === 'ER_NO_REFERENCED_ROW_2' || err?.errno === 1452) {
    // eslint-disable-next-line no-console
    console.error('[DB CONSTRAINT ERROR]:', err.code || err.message);
    res.status(400).json({
      status: 'error',
      statusCode: 400,
      message: 'Referencia inválida: el usuario o libro indicado no existe'
    });
    return;
  }

  if (
    err?.code === 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD' ||
    err?.code === 'ER_BAD_NULL_ERROR' ||
    err?.code === 'WARN_DATA_TRUNCATED'
  ) {
    // eslint-disable-next-line no-console
    console.error('[DB VALIDATION ERROR]:', err.code || err.message);
    res.status(400).json({
      status: 'error',
      statusCode: 400,
      message: 'Datos de entrada inválidos para la operación solicitada'
    });
    return;
  }

  // Registrar detalle completo únicamente en el servidor; nunca exponer stack ni detalles internos
  // eslint-disable-next-line no-console
  console.error('[UNHANDLED ERROR]:', err);

  res.status(500).json({
    status: 'error',
    statusCode: 500,
    message: 'Error interno del servidor'
  });
};
