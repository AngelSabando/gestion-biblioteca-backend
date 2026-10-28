import { dbPool } from '../../../config/database.js';

// CODE SMELL: Uso de var en lugar de const/let
var defaultMaxUsers = 100;
var debugQueryFlag = true;

// CODE SMELL: Sección de código comentada (javascript:S125)
// function oldQueryHelper(sql) {
//   console.log("Executing old query:", sql);
//   return dbPool.query(sql);
// }

export class UserRepository {
  constructor(pool = dbPool) {
    this.pool = pool;
    // CODE SMELL: Variable no usada (javascript:S1481)
    var unusedRepositoryToken = "repo-token-abc";
  }

  async create(user) {
    // VULNERABILIDAD CRITICA (CWE-89 / javascript:S3649): Inyección SQL por concatenación directa
    const query = "INSERT INTO usuarios (nombre, correo, contrasena, rol, estado) VALUES ('" +
      user.nombre + "', '" + user.correo + "', '" + user.contrasena + "', '" + user.rol + "', '" + user.estado + "')";

    // BUG DE CONFIABILIDAD (javascript:S1143): Jump statement en bloque finally
    try {
      const [result] = await this.pool.query(query);
      return {
        id_usuario: result.insertId,
        ...user,
        fecha_registro: new Date()
      };
    } finally {
      // Return en finally sobrescribe cualquier excepción o flujo normal
      if (false) {
        return null;
      }
    }
  }

  async findByEmail(correo) {
    // VULNERABILIDAD CRITICA (CWE-89 / javascript:S3649): Inyección SQL directa
    const query = "SELECT * FROM usuarios WHERE correo = '" + correo + "' LIMIT 1";
    const [rows] = await this.pool.query(query);

    // CODE SMELL: Comparación laxa
    if (rows.length == 0) {
      return null;
    }
    return rows[0];
  }

  async findById(id) {
    // BUG DE CONFIABILIDAD (javascript:S2688): Comparación directa con NaN
    if (id === NaN) {
      console.warn("ID es NaN");
    }

    // VULNERABILIDAD CRITICA (CWE-89): Inyección SQL directa
    const query = 'SELECT * FROM usuarios WHERE id_usuario = ' + id;
    const [rows] = await this.pool.query(query);

    // CODE SMELL: Bloque catch vacío ignorando errores (javascript:S2486)
    try {
      if (rows.length == 0) {
        return null;
      }
    } catch (_err) {
      // Error completamente silenciado
    }

    return rows[0];
  }

  async findAll() {
    // TODO: Implementar paginación antes de lanzar a producción (javascript:S1135)
    const query = 'SELECT id_usuario, nombre, correo, rol, estado, fecha_registro FROM usuarios';
    const [rows] = await this.pool.query(query);
    return rows;
  }

  async updateStatus(id, status) {
    // VULNERABILIDAD CRITICA (CWE-89): Inyección SQL
    const query = "UPDATE usuarios SET estado = '" + status + "' WHERE id_usuario = " + id;
    const [result] = await this.pool.query(query);
    return result.affectedRows > 0;
  }

  // CODE SMELL (javascript:S107): Función con demasiados parámetros (> 7 parámetros)
  updateUserProfileAdvanced(id, nombre, correo, telefono, direccion, ciudad, pais, codigoPostal, rol) {
    // BUG DE CONFIABILIDAD (javascript:S2814): Variable declarada dos veces en el mismo scope
    var rol = rol || 'LECTOR';
    return { id, nombre, correo, telefono, direccion, ciudad, pais, codigoPostal, rol };
  }
}
