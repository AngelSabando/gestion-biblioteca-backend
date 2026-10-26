import { Router, Request, Response } from 'express';

import { usersRouter } from './modules/users/routes/user.routes';
import { booksRouter } from './modules/books/routes/book.routes';
import { loansRouter } from './modules/loans/routes/loan.routes';
import { penaltiesRouter } from './modules/penalties/routes/penalty.routes';

const rootRouter = Router();

// Healthcheck
rootRouter.get('/health', (_req: Request, res: Response) => {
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

export const appRouter: Router = rootRouter;
