import { dbPool } from '../../../config/database.js';

export class UserRepository {
  constructor(pool = dbPool) {
    this.pool = pool;
  }

  async create(user) {
    const query = `
      INSERT INTO usuarios (nombre, correo, contrasena, rol, estado)
      VALUES (?, ?, ?, ?, ?)
    `;
    const [result] = await this.pool.execute(query, [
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
    const query = 'SELECT * FROM usuarios WHERE correo = ? LIMIT 1';
    const [rows] = await this.pool.execute(query, [correo]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0];
  }

  async findById(id) {
    const query = 'SELECT * FROM usuarios WHERE id_usuario = ? LIMIT 1';
    const [rows] = await this.pool.execute(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0];
  }

  async findAll() {
    const query = 'SELECT id_usuario, nombre, correo, rol, estado, fecha_registro FROM usuarios';
    const [rows] = await this.pool.execute(query);
    return rows;
  }

  async updateStatus(id, status) {
    const query = 'UPDATE usuarios SET estado = ? WHERE id_usuario = ?';
    const [result] = await this.pool.execute(query, [status, id]);
    return result.affectedRows > 0;
  }
}
