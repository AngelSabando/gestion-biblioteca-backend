import { jest } from '@jest/globals';
import request from 'supertest';

import { app } from '../../../app.js';
import { LoginRateLimiter } from '../../../middlewares/rate-limit.middleware.js';
import { AuthController } from '../auth.controller.js';
import { destroySession, getSession, requireAuth } from '../session.store.js';

describe('AuthController', () => {
  let userService;
  let rateLimiter;
  let controller;

  beforeEach(() => {
    userService = { authenticate: jest.fn() };
    rateLimiter = new LoginRateLimiter({ windowMs: 60_000, maxAttempts: 3 });
    controller = new AuthController(userService, rateLimiter);
  });

  it('inicia sesión y emite una cookie HttpOnly', async () => {
    const user = { id_usuario: 1, correo: 'admin@biblioteca.com', rol: 'ADMIN' };
    userService.authenticate.mockResolvedValue(user);
    const res = {
      setHeader: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };

    await controller.login(
      { ip: '127.0.0.1', body: { correo: user.correo, contrasena: 'secreto' } },
      res,
      jest.fn()
    );

    const cookie = res.setHeader.mock.calls[0][1];
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ status: 'success', data: user });

    const req = { headers: { cookie: cookie.split(';')[0] } };
    expect(getSession(req).user).toEqual(user);
    destroySession(req, res);
    expect(getSession(req)).toBeNull();
  });

  it('rechaza credenciales inválidas sin crear una sesión', async () => {
    userService.authenticate.mockResolvedValue(null);
    const next = jest.fn();

    await controller.login(
      { ip: '127.0.0.1', body: { correo: 'admin@biblioteca.com', contrasena: 'incorrecta' } },
      { setHeader: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn() },
      next
    );

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 401, message: 'Credenciales incorrectas.' })
    );
  });

  it('rechaza con 400 credenciales con tipos no textuales', async () => {
    const next = jest.fn();

    await controller.login(
      { ip: '127.0.0.1', body: { correo: 'admin@biblioteca.com', contrasena: { bad: true } } },
      { setHeader: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn() },
      next
    );

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 400 })
    );
  });

  it('bloquea con HTTP 429 tras superar el límite de intentos fallidos', async () => {
    userService.authenticate.mockResolvedValue(null);
    const res = { setHeader: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();

    for (let i = 0; i < 3; i += 1) {
      await controller.login(
        { ip: '127.0.0.1', body: { correo: 'bloqueo@biblioteca.com', contrasena: 'mal' } },
        res,
        next
      );
    }

    await controller.login(
      { ip: '127.0.0.1', body: { correo: 'bloqueo@biblioteca.com', contrasena: 'mal' } },
      res,
      next
    );

    expect(res.setHeader).toHaveBeenCalledWith('Retry-After', expect.any(String));
    expect(next).toHaveBeenLastCalledWith(
      expect.objectContaining({ statusCode: 429 })
    );
  });

  it('requiere sesión para acceder a las rutas protegidas', () => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

    requireAuth({ headers: {} }, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Debes iniciar sesión para acceder a este recurso.' })
    );
  });

  it('emite cabeceras de seguridad HTTP estrictas en frontend y API', async () => {
    const rootRes = await request(app).get('/');
    expect(rootRes.status).toBe(200);
    expect(rootRes.headers['x-powered-by']).toBeUndefined();
    expect(rootRes.headers['x-content-type-options']).toBe('nosniff');
    expect(rootRes.headers['permissions-policy']).toContain('geolocation=()');
    expect(rootRes.headers['content-security-policy']).toContain("base-uri 'none'");
    expect(rootRes.headers['content-security-policy']).toContain("object-src 'none'");

    const apiRes = await request(app).get('/api/v1/health');
    expect(apiRes.status).toBe(200);
    expect(apiRes.headers['cache-control']).toContain('no-store');
  });
});
