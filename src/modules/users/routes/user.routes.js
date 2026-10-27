import { Router } from 'express';

import { UserController } from '../controllers/user.controller.js';
import { UserRepository } from '../repositories/user.repository.js';
import { UserService } from '../services/user.service.js';

const router = Router();

const userRepository = new UserRepository();
const userService = new UserService(userRepository);
const userController = new UserController(userService);

router.post('/register', userController.register);
router.get('/', userController.listAll);
router.get('/:id', userController.getProfile);
router.patch('/:id/deactivate', userController.deactivate);

export const usersRouter = router;
