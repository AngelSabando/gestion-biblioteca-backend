
import { jest } from '@jest/globals';

import { UserService } from '../services/user.service.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { verifyPassword } from '../../../shared/security/password.js';

describe('UserService Unit Tests', () => {
  let userService;
  let mockUserRepository;

  beforeEach(() => {
    mockUserRepository = {
      create: jest.fn(),
      findByEmail: jest.fn(),
      findById: jest.fn(),
      findAll: jest.fn(),
      updateStatus: jest.fn()
    };

    userService = new UserService(mockUserRepository);
  });

  describe('register', () => {
    it('debe registrar un usuario exitosamente con rol por defecto LECTOR', async () => {
      const dto = {
        nombre: 'Carlos Perez',
        correo: 'carlos@biblioteca.com',
        contrasena: 'clave123'
      };

      const createdUser = {
        id_usuario: 1,
        nombre: dto.nombre,
        correo: dto.correo,
        contrasena: dto.contrasena,
        rol: 'LECTOR',
        estado: 'ACTIVO',
        fecha_registro: new Date()
      };

      mockUserRepository.findByEmail.mockResolvedValue(null);
      mockUserRepository.create.mockResolvedValue(createdUser);

      const result = await userService.register(dto);

      expect(mockUserRepository.findByEmail).toHaveBeenCalledWith(
        dto.correo
      );

      expect(mockUserRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          nombre: dto.nombre,
          correo: dto.correo,
          rol: 'LECTOR',
          estado: 'ACTIVO'
        })
      );
      const savedPassword = mockUserRepository.create.mock.calls[0][0].contrasena;
      expect(savedPassword).not.toBe(dto.contrasena);
      await expect(verifyPassword(dto.contrasena, savedPassword)).resolves.toBe(true);

      expect(result.id_usuario).toBe(1);
      expect(result.correo).toBe(dto.correo);
    });

    it('debe lanzar AppError si faltan campos obligatorios', async () => {
      const dto = {
        nombre: '',
        correo: 'carlos@biblioteca.com',
        contrasena: 'clave123'
      };

      await expect(userService.register(dto)).rejects.toThrow(
        AppError
      );

      await expect(userService.register(dto)).rejects.toThrow(
        'Todos los campos son obligatorios'
      );
    });

    it('debe lanzar AppError si el formato de correo no contiene @', async () => {
      const dto = {
        nombre: 'Carlos',
        correo: 'correoinvalido',
        contrasena: 'clave123'
      };

      await expect(userService.register(dto)).rejects.toThrow(
        'El formato de correo es inválido'
      );
    });

    it('debe lanzar AppError si la contraseña tiene menos de 6 caracteres', async () => {
      const dto = {
        nombre: 'Carlos',
        correo: 'carlos@correo.com',
        contrasena: '123'
      };

      await expect(userService.register(dto)).rejects.toThrow(
        'La contraseña debe tener al menos 6 caracteres'
      );
    });

    it('debe lanzar AppError 409 si el correo ya existe', async () => {
      const dto = {
        nombre: 'Carlos',
        correo: 'carlos@correo.com',
        contrasena: 'clave123'
      };

      mockUserRepository.findByEmail.mockResolvedValue({
        id_usuario: 2,
        nombre: 'Existente',
        correo: dto.correo,
        contrasena: 'otra',
        rol: 'LECTOR',
        estado: 'ACTIVO'
      });

      await expect(userService.register(dto)).rejects.toThrow(
        AppError
      );

      await expect(userService.register(dto)).rejects.toThrow(
        'El correo ya se encuentra registrado'
      );
    });
  });

  describe('getProfile', () => {
    it('debe obtener el perfil de un usuario existente', async () => {
      const mockUser = {
        id_usuario: 5,
        nombre: 'Ana Lopez',
        correo: 'ana@biblioteca.com',
        contrasena: 'secreto',
        rol: 'ADMIN',
        estado: 'ACTIVO'
      };

      mockUserRepository.findById.mockResolvedValue(mockUser);

      const result = await userService.getProfile(5);

      expect(mockUserRepository.findById).toHaveBeenCalledWith(5);
      expect(result.id_usuario).toBe(5);
      expect(result.nombre).toBe('Ana Lopez');
    });

    it('debe lanzar AppError si el id_usuario es inválido (<= 0)', async () => {
      await expect(
        userService.getProfile(0)
      ).rejects.toThrow('ID de usuario inválido');
    });

    it('debe lanzar AppError 404 si el usuario no existe', async () => {
      mockUserRepository.findById.mockResolvedValue(null);

      await expect(
        userService.getProfile(999)
      ).rejects.toThrow('Usuario no encontrado');
    });
  });

  describe('listAll', () => {
    it('debe listar todos los usuarios mapeados', async () => {
      const mockUsers = [
        {
          id_usuario: 1,
          nombre: 'U1',
          correo: 'u1@test.com',
          contrasena: '123456',
          rol: 'LECTOR',
          estado: 'ACTIVO'
        }
      ];

      mockUserRepository.findAll.mockResolvedValue(mockUsers);

      const result = await userService.listAll();

      expect(result).toHaveLength(1);
      expect(result[0].correo).toBe('u1@test.com');
    });
  });

  describe('deactivateUser', () => {
    it('debe desactivar un usuario existente exitosamente', async () => {
      const mockUser = {
        id_usuario: 3,
        nombre: 'User 3',
        correo: 'u3@test.com',
        contrasena: '123456',
        rol: 'LECTOR',
        estado: 'ACTIVO'
      };

      mockUserRepository.findById.mockResolvedValue(mockUser);
      mockUserRepository.updateStatus.mockResolvedValue(true);

      const result = await userService.deactivateUser(3);

      expect(result).toBe(true);

      expect(
        mockUserRepository.updateStatus
      ).toHaveBeenCalledWith(3, 'INACTIVO');
    });

    it('debe lanzar error al desactivar si el usuario no existe', async () => {
      mockUserRepository.findById.mockResolvedValue(null);

      await expect(
        userService.deactivateUser(44)
      ).rejects.toThrow(
        'Usuario no encontrado para desactivar'
      );
    });
  });
});
