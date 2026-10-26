import { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';

import { dbPool } from '../../../config/database';
import { ILoan } from '../models/loan.interface';
import { ILoanRepository } from './loan.repository.interface';

interface ILoanRow extends RowDataPacket, ILoan {}

export class LoanRepository implements ILoanRepository {
  private pool: Pool;

  constructor(pool: Pool = dbPool) {
    this.pool = pool;
  }

  public async create(loan: Omit<ILoan, 'id_prestamo' | 'fecha_prestamo'>): Promise<ILoan> {
    const query = `
      INSERT INTO prestamos (id_usuario, id_libro, fecha_devolucion_prevista, estado)
      VALUES (?, ?, ?, ?)
    `;
    const [result] = await this.pool.execute<ResultSetHeader>(query, [
      loan.id_usuario,
      loan.id_libro,
      loan.fecha_devolucion_prevista,
      loan.estado
    ]);

    return {
      id_prestamo: result.insertId,
      ...loan,
      fecha_prestamo: new Date()
    };
  }

  public async findById(id: number): Promise<ILoan | null> {
    const query = 'SELECT * FROM prestamos WHERE id_prestamo = ? LIMIT 1';
    const [rows] = await this.pool.execute<ILoanRow[]>(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0];
  }

  public async findByUser(userId: number): Promise<ILoan[]> {
    const query = 'SELECT * FROM prestamos WHERE id_usuario = ? ORDER BY fecha_prestamo DESC';
    const [rows] = await this.pool.execute<ILoanRow[]>(query, [userId]);
    return rows;
  }

  public async returnLoan(id: number, returnDate: string): Promise<boolean> {
    const query = `
      UPDATE prestamos 
      SET fecha_devolucion_real = ?, estado = 'DEVUELTO'
      WHERE id_prestamo = ? AND estado != 'DEVUELTO'
    `;
    const [result] = await this.pool.execute<ResultSetHeader>(query, [returnDate, id]);
    return result.affectedRows > 0;
  }

  public async findOverdueLoans(): Promise<ILoan[]> {
    const query = `
      SELECT * FROM prestamos 
      WHERE estado = 'ACTIVO' AND fecha_devolucion_prevista < CURDATE()
    `;
    const [rows] = await this.pool.execute<ILoanRow[]>(query);
    return rows;
  }
}
