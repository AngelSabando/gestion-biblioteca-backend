import { dbPool } from '../../../config/database.js';

export class UserRepository {
  constructor(pool = dbPool) {
    this.pool = pool;
  }

  async create(user) {
    const sql = `
      INSERT INTO usuarios (nombre, correo, contrasena, rol, estado)
      VALUES (?, ?, ?, ?, ?)
    `;

    const [result] = await this.pool.execute(sql, [
      user.nombre,
      user.correo,
      user.contrasena,
      user.rol,
      user.estado
    ]);

    return {
      id_usuario: result.insertId,
      ...user,
      fecha_registro: new Date()
    };
  }

  async findByEmail(correo) {
    const [rows] = await this.pool.execute(
      'SELECT * FROM usuarios WHERE correo = ? LIMIT 1',
      [correo]
    );

    return rows[0] || null;
  }

  async findById(id) {
    const [rows] = await this.pool.execute(
      'SELECT * FROM usuarios WHERE id_usuario = ? LIMIT 1',
      [id]
    );

    return rows[0] || null;
  }

  async findAll() {
    const [rows] = await this.pool.execute(
      'SELECT id_usuario, nombre, correo, rol, estado, fecha_registro FROM usuarios'
    );

    return rows;
  }

  async updateStatus(id, status) {
    const [result] = await this.pool.execute(
      'UPDATE usuarios SET estado = ? WHERE id_usuario = ?',
      [status, id]
    );

    return result.affectedRows > 0;
  }

  async updatePassword(id, passwordHash) {
    await this.pool.execute(
      'UPDATE usuarios SET contrasena = ? WHERE id_usuario = ?',
      [passwordHash, id]
    );
  }
}