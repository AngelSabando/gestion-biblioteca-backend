import { Router } from 'express';
import { UserController } from '../controllers/user.controller.js';
import { UserRepository } from '../repositories/user.repository.js';
import { UserService } from '../services/user.service.js';
import { requireAuth } from '../../auth/session.store.js';

const router = Router();

const repository = new UserRepository();
const service = new UserService(repository);
const controller = new UserController(service);

router.post('/register', controller.register);
router.use(requireAuth);
router.get('/', controller.listAll);
router.get('/:id', controller.getProfile);
router.patch('/:id/deactivate', controller.deactivate);

export const usersRouter = router;