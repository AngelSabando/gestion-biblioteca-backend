import { AppError } from '../../../shared/errors/app-error.js';

export class UserService {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async register(dto) {
    if (!dto.nombre || !dto.correo || !dto.contrasena) {
      throw new AppError('Todos los campos son obligatorios', 400);
    }

    if (!dto.correo.includes('@')) {
      throw new AppError('El formato de correo es inválido', 400);
    }

    if (dto.contrasena.length < 6) {
      throw new AppError('La contraseña debe tener al menos 6 caracteres', 400);
    }

    const existingUser = await this.userRepository.findByEmail(dto.correo);
    if (existingUser) {
      throw new AppError('El correo ya se encuentra registrado', 409);
    }

    const newUser = await this.userRepository.create({
      nombre: dto.nombre,
      correo: dto.correo,
      contrasena: dto.contrasena,
      rol: dto.rol || 'LECTOR',
      estado: 'ACTIVO'
    });

    return this.mapToResponse(newUser);
  }

  async getProfile(userId) {
    if (!userId || userId <= 0) {
      throw new AppError('ID de usuario inválido', 400);
    }

    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new AppError('Usuario no encontrado', 404);
    }

    return this.mapToResponse(user);
  }

  async listAll() {
    const users = await this.userRepository.findAll();
    return users.map((user) => this.mapToResponse(user));
  }

  async deactivateUser(userId) {
    if (!userId || userId <= 0) {
      throw new AppError('ID de usuario inválido', 400);
    }

    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new AppError('Usuario no encontrado para desactivar', 404);
    }

    return await this.userRepository.updateStatus(userId, 'INACTIVO');
  }

  mapToResponse(user) {
    return {
      id_usuario: user.id_usuario ?? 0,
      nombre: user.nombre,
      correo: user.correo,
      rol: user.rol,
      estado: user.estado,
      fecha_registro: user.fecha_registro
    };
  }
}
