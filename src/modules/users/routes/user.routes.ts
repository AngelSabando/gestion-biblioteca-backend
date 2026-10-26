import { Router } from 'express';

import { UserController } from '../controllers/user.controller';
import { UserRepository } from '../repositories/user.repository';
import { UserService } from '../services/user.service';

const router = Router();

const userRepository = new UserRepository();
const userService = new UserService(userRepository);
const userController = new UserController(userService);

router.post('/register', userController.register);
router.get('/', userController.listAll);
router.get('/:id', userController.getProfile);
router.patch('/:id/deactivate', userController.deactivate);

export const usersRouter: Router = router;
