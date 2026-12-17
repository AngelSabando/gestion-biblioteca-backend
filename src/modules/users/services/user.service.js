import { AppError } from '../../../shared/errors/app-error.js';
import { hashPassword, verifyPassword } from '../../../shared/security/password.js';

export class UserService {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async register(dto) {
    if (
      !dto ||
      typeof dto !== 'object' ||
      Array.isArray(dto) ||
      typeof dto.nombre !== 'string' ||
      typeof dto.correo !== 'string' ||
      typeof dto.contrasena !== 'string' ||
      !dto.nombre.trim() ||
      !dto.correo.trim() ||
      !dto.contrasena
    ) {
      throw new AppError('Todos los campos son obligatorios', 400);
    }

    const nombre = dto.nombre.trim();
    const correo = dto.correo.trim();

    if (!correo.includes('@')) {
      throw new AppError('El formato de correo es inválido', 400);
    }

    if (dto.contrasena.length < 6) {
      throw new AppError('La contraseña debe tener al menos 6 caracteres', 400);
    }

    const existing = await this.userRepository.findByEmail(correo);

    if (existing) {
      throw new AppError('El correo ya se encuentra registrado', 409);
    }

    const user = await this.userRepository.create({
      nombre,
      correo,
      contrasena: await hashPassword(dto.contrasena),
      rol: 'LECTOR',
      estado: 'ACTIVO'
    });

    return this.mapToResponse(user);
  }

  async authenticate(correo, contrasena) {
    const user = await this.userRepository.findByEmail(correo);
    if (!user || user.estado !== 'ACTIVO') {
      return null;
    }

    const passwordMatches = await verifyPassword(contrasena, user.contrasena);
    if (!passwordMatches) {
      return null;
    }

    if (!user.contrasena.startsWith('scrypt$')) {
      user.contrasena = await hashPassword(contrasena);
      await this.userRepository.updatePassword(user.id_usuario, user.contrasena);
    }

    return this.mapToResponse(user);
  }

  async getProfile(id) {
    if (!id || id <= 0) {
      throw new AppError('ID de usuario inválido', 400);
    }

    const user = await this.userRepository.findById(id);

    if (!user) {
      throw new AppError('Usuario no encontrado', 404);
    }

    return this.mapToResponse(user);
  }

  async listAll() {
    const users = await this.userRepository.findAll();
    return users.map(user => this.mapToResponse(user));
  }

  async deactivateUser(id) {
    if (!id || id <= 0) {
      throw new AppError('ID de usuario inválido', 400);
    }

    const user = await this.userRepository.findById(id);

    if (!user) {
      throw new AppError('Usuario no encontrado para desactivar', 404);
    }

    return this.userRepository.updateStatus(id, 'INACTIVO');
  }

  mapToResponse(user) {
    return {
      id_usuario: user.id_usuario,
      nombre: user.nombre,
      correo: user.correo,
      rol: user.rol,
      estado: user.estado,
      fecha_registro: user.fecha_registro
    };
  }
}