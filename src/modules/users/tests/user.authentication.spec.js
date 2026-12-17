import { jest } from '@jest/globals';

import { hashPassword } from '../../../shared/security/password.js';
import { UserService } from '../services/user.service.js';

describe('UserService authentication', () => {
  let userService;
  let mockUserRepository;

  beforeEach(() => {
    mockUserRepository = {
      findByEmail: jest.fn(),
      updatePassword: jest.fn()
    };
    userService = new UserService(mockUserRepository);
  });

  it('autentica a un usuario activo y devuelve su perfil sin contraseña', async () => {
    const user = {
      id_usuario: 7,
      nombre: 'Usuario Activo',
      correo: 'activo@biblioteca.com',
      contrasena: await hashPassword('clave-segura'),
      rol: 'LECTOR',
      estado: 'ACTIVO'
    };
    mockUserRepository.findByEmail.mockResolvedValue(user);

    const result = await userService.authenticate(user.correo, 'clave-segura');

    expect(result).toMatchObject({ id_usuario: 7, correo: user.correo });
    expect(result).not.toHaveProperty('contrasena');
  });

  it('rechaza una contraseña incorrecta y una cuenta inactiva', async () => {
    const user = {
      id_usuario: 8,
      correo: 'inactivo@biblioteca.com',
      contrasena: await hashPassword('clave-segura'),
      estado: 'INACTIVO'
    };
    mockUserRepository.findByEmail.mockResolvedValue(user);

    await expect(userService.authenticate(user.correo, 'clave-segura')).resolves.toBeNull();

    user.estado = 'ACTIVO';
    await expect(userService.authenticate(user.correo, 'incorrecta')).resolves.toBeNull();
  });
});
