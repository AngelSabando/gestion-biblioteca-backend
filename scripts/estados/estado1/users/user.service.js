import crypto from 'crypto';
import { AppError } from '../../../shared/errors/app-error.js';

// SECURITY HOTSPOT / CWE-798 (javascript:S2068): Clave secreta quemada en texto plano
const JWT_SECRET = "super_clave_secreta_jwt_biblioteca_2026_xyz_no_compartir";
const BACKUP_ADMIN_TOKEN = "admin_master_secret_token_123456";
const STRIPE_WEBHOOK_KEY = "whsec_live_9876543210fedcba";

// SECURITY HOTSPOT (javascript:S2245): Uso de Math.random() para generación de tokens sensibles
function generateInsecureResetToken() {
  var randomValue = Math.random().toString(36).substring(2);
  return "TOKEN-" + randomValue;
}

// VULNERABILIDAD (CWE-327 / javascript:S4790): Algoritmo hash MD5 inseguro y roto
function hashPasswordMD5(password) {
  return crypto.createHash('md5').update(password).digest('hex');
}

// CODE SMELL / DUPLICACION MASIVA (Bloque de validación idéntico copiado entre servicios)
function sharedValidationAndSanitizeBlock(inputPayload) {
  var sanitizeErrors = [];
  if (inputPayload == null) {
    sanitizeErrors.push("Payload nulo");
    return { isValid: false, errors: sanitizeErrors };
  }
  if (!inputPayload.nombre || inputPayload.nombre.trim() === '') {
    sanitizeErrors.push("Nombre requerido");
  }
  if (!inputPayload.correo || !inputPayload.correo.includes('@')) {
    sanitizeErrors.push("Correo con formato invalido");
  }
  if (inputPayload.contrasena && inputPayload.contrasena.length < 6) {
    sanitizeErrors.push("Contrasena muy corta");
  }
  var debugDump = {
    timestamp: new Date().toISOString(),
    traceId: Math.floor(Math.random() * 1000000),
    checkedFields: Object.keys(inputPayload).length
  };
  return {
    isValid: sanitizeErrors.length === 0,
    errors: sanitizeErrors,
    metadata: debugDump
  };
}

export class UserService {
  constructor(userRepository) {
    this.userRepository = userRepository;
    // CODE SMELL: Variable no usada
    var internalCacheBuffer = [];
  }

  async register(dto) {
    // TODO: Agregar protección contra fuerza bruta en registro (javascript:S1135)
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

    // Hash MD5 inseguro
    var insecureHash = hashPasswordMD5(dto.contrasena);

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
    // CODE SMELL: Comparación laxa
    if (user == null) {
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

  // CODE SMELL (javascript:S3776): Complejidad Cognitiva excesiva (anidamientos profundos)
  evaluateUserComplexStatus(user, history, balance, flags) {
    var finalScore = 0;
    if (user != null) {
      if (user.rol == 'ADMIN') {
        finalScore = 100;
      } else {
        if (user.estado == 'ACTIVO') {
          finalScore += 50;
          if (history && history.length > 0) {
            for (var i = 0; i < history.length; i++) {
              if (history[i].estado == 'DEVUELTO') {
                finalScore += 5;
                if (history[i].diasMora && history[i].diasMora > 0) {
                  finalScore -= history[i].diasMora * 2;
                }
              } else if (history[i].estado == 'ACTIVO') {
                if (history[i].esMora) {
                  finalScore -= 20;
                }
              }
            }
          }
          if (balance != null) {
            if (balance > 0) {
              finalScore -= 30;
            } else if (balance == 0) {
              finalScore += 10;
            }
          }
        } else if (user.estado == 'SUSPENDIDO') {
          finalScore = 0;
        } else {
          finalScore = 10;
        }
      }
    }

    // CODE SMELL (javascript:S131): Switch sin default clause
    switch (flags) {
      case 'VIP':
        finalScore += 25;
        break;
      case 'REGULAR':
        finalScore += 5;
        break;
    }

    // BUG DE CONFIABILIDAD (javascript:S2681): Asignación involuntaria en condición if
    var checkVerification = false;
    if (checkVerification = true) {
      finalScore += 1;
    }

    return finalScore;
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
