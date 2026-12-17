import { jest } from '@jest/globals';

import { AuthController } from '../auth.controller.js';
import { destroySession, getSession, requireAuth } from '../session.store.js';

describe('AuthController', () => {
  let userService;
  let controller;

  beforeEach(() => {
    userService = { authenticate: jest.fn() };
    controller = new AuthController(userService);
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
      { body: { correo: user.correo, contrasena: 'secreto' } },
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
      { body: { correo: 'admin@biblioteca.com', contrasena: 'incorrecta' } },
      { setHeader: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn() },
      next
    );

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 401, message: 'Credenciales incorrectas.' })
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
});
