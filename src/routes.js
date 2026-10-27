import { Router } from 'express';

import { usersRouter } from './modules/users/routes/user.routes.js';
import { booksRouter } from './modules/books/routes/book.routes.js';
import { loansRouter } from './modules/loans/routes/loan.routes.js';
import { penaltiesRouter } from './modules/penalties/routes/penalty.routes.js';

const rootRouter = Router();

// Healthcheck
rootRouter.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

// Módulos por desarrollador
rootRouter.use('/users', usersRouter);
rootRouter.use('/books', booksRouter);
rootRouter.use('/loans', loansRouter);
rootRouter.use('/penalties', penaltiesRouter);

export const appRouter = rootRouter;
