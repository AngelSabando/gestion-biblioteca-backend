import { Router } from 'express';

import { PenaltyController } from '../controllers/penalty.controller';
import { PenaltyRepository } from '../repositories/penalty.repository';
import { PenaltyService } from '../services/penalty.service';

const router = Router();

const penaltyRepository = new PenaltyRepository();
const penaltyService = new PenaltyService(penaltyRepository);
const penaltyController = new PenaltyController(penaltyService);

router.post('/', penaltyController.create);
router.patch('/:id/status', penaltyController.updateStatus);
router.get('/loan/:loanId', penaltyController.getByLoan);

export const penaltiesRouter: Router = router;
