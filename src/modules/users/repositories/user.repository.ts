import { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';

import { dbPool } from '../../../config/database';
import { IUser } from '../models/user.interface';
import { IUserRepository } from './user.repository.interface';

interface IUserRow extends RowDataPacket, IUser {}

export class UserRepository implements IUserRepository {
  private pool: Pool;

  constructor(pool: Pool = dbPool) {
    this.pool = pool;
  }

  public async create(user: Omit<IUser, 'id_usuario' | 'fecha_registro'>): Promise<IUser> {
    const query = `
      INSERT INTO usuarios (nombre, correo, contrasena, rol, estado)
      VALUES (?, ?, ?, ?, ?)
    `;
    const [result] = await this.pool.execute<ResultSetHeader>(query, [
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

  public async findByEmail(correo: string): Promise<IUser | null> {
    const query = 'SELECT * FROM usuarios WHERE correo = ? LIMIT 1';
    const [rows] = await this.pool.execute<IUserRow[]>(query, [correo]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0];
  }

  public async findById(id: number): Promise<IUser | null> {
    const query = 'SELECT * FROM usuarios WHERE id_usuario = ? LIMIT 1';
    const [rows] = await this.pool.execute<IUserRow[]>(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0];
  }

  public async findAll(): Promise<IUser[]> {
    const query = 'SELECT id_usuario, nombre, correo, rol, estado, fecha_registro FROM usuarios';
    const [rows] = await this.pool.execute<IUserRow[]>(query);
    return rows;
  }

  public async updateStatus(id: number, status: IUser['estado']): Promise<boolean> {
    const query = 'UPDATE usuarios SET estado = ? WHERE id_usuario = ?';
    const [result] = await this.pool.execute<ResultSetHeader>(query, [status, id]);
    return result.affectedRows > 0;
  }
}
