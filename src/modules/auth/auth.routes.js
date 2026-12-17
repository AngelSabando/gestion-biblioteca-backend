import { Router } from 'express';
import { UserRepository } from '../users/repositories/user.repository.js';
import { UserService } from '../users/services/user.service.js';
import { AuthController } from './auth.controller.js';
import { requireAuth } from './session.store.js';

const router = Router();
const controller = new AuthController(new UserService(new UserRepository()));

router.post('/login', controller.login);
router.get('/me', requireAuth, controller.me);
router.post('/logout', requireAuth, controller.logout);

export const authRouter = router;
