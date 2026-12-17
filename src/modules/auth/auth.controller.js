import { AppError } from '../../shared/errors/app-error.js';
import { createSession, destroySession, getSession } from './session.store.js';

export class AuthController {
  constructor(userService) {
    this.userService = userService;
  }

  login = async (req, res, next) => {
    try {
      const { correo, contrasena } = req.body;
      if (!correo || !contrasena) {
        throw new AppError('El correo y la contraseña son obligatorios.', 400);
      }

      const user = await this.userService.authenticate(correo, contrasena);
      if (!user) {
        throw new AppError('Credenciales incorrectas.', 401);
      }

      createSession(res, user);
      res.status(200).json({ status: 'success', data: user });
    } catch (error) {
      next(error);
    }
  };

  me = (req, res) => {
    const session = getSession(req);
    res.status(200).json({ status: 'success', data: session.user });
  };

  logout = (req, res) => {
    destroySession(req, res);
    res.status(200).json({ status: 'success', message: 'Sesión cerrada.' });
  };
}
