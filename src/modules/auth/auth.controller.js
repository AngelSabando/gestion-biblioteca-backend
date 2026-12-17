import { AppError } from '../../shared/errors/app-error.js';
import { loginRateLimiter } from '../../middlewares/rate-limit.middleware.js';
import { createSession, destroySession, getSession } from './session.store.js';

export class AuthController {
  constructor(userService, rateLimiter = loginRateLimiter) {
    this.userService = userService;
    this.rateLimiter = rateLimiter;
  }

  login = async (req, res, next) => {
    try {
      if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        throw new AppError('El cuerpo de la solicitud debe ser un objeto JSON válido.', 400);
      }

      const { correo, contrasena } = req.body;
      if (
        typeof correo !== 'string' ||
        typeof contrasena !== 'string' ||
        !correo.trim() ||
        !contrasena
      ) {
        throw new AppError('El correo y la contraseña son obligatorios.', 400);
      }

      const normalizedEmail = correo.trim();
      const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
      const limitStatus = this.rateLimiter.check(clientIp, normalizedEmail);
      if (limitStatus.blocked) {
        res.setHeader('Retry-After', String(limitStatus.retryAfterSeconds));
        throw new AppError(
          'Demasiados intentos fallidos de inicio de sesión. Intenta nuevamente más tarde.',
          429
        );
      }

      const user = await this.userService.authenticate(normalizedEmail, contrasena);
      if (!user) {
        this.rateLimiter.recordFailure(clientIp, normalizedEmail);
        throw new AppError('Credenciales incorrectas.', 401);
      }

      this.rateLimiter.clear(clientIp, normalizedEmail);
      createSession(res, user, req);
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
