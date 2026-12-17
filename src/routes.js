import { Router } from 'express';

import { usersRouter } from './modules/users/routes/user.routes.js';
import { booksRouter } from './modules/books/routes/book.routes.js';
import { loansRouter } from './modules/loans/routes/loan.routes.js';
import { penaltiesRouter } from './modules/penalties/routes/penalty.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { requireAuth } from './modules/auth/session.store.js';

const rootRouter = Router();

// Healthcheck
rootRouter.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

rootRouter.use('/auth', authRouter);

// Módulos por desarrollador
rootRouter.use('/users', usersRouter);
rootRouter.use(requireAuth);
rootRouter.use('/books', booksRouter);
rootRouter.use('/loans', loansRouter);
rootRouter.use('/penalties', penaltiesRouter);

export const appRouter = rootRouter;
