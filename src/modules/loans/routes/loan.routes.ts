import { Router } from 'express';

import { LoanController } from '../controllers/loan.controller';
import { LoanRepository } from '../repositories/loan.repository';
import { LoanService } from '../services/loan.service';

const router = Router();

const loanRepository = new LoanRepository();
const loanService = new LoanService(loanRepository);
const loanController = new LoanController(loanService);

router.post('/', loanController.create);
router.patch('/:id/return', loanController.returnBook);
router.get('/user/:userId', loanController.getByUser);
router.get('/status/overdue', loanController.getOverdue);

export const loansRouter: Router = router;
