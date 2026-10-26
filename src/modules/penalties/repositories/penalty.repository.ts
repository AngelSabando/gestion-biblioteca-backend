import { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';

import { dbPool } from '../../../config/database';
import { IPenalty, PaymentStatus } from '../models/penalty.interface';
import { IPenaltyRepository } from './penalty.repository.interface';

interface IPenaltyRow extends RowDataPacket, IPenalty {}

export class PenaltyRepository implements IPenaltyRepository {
  private pool: Pool;

  constructor(pool: Pool = dbPool) {
    this.pool = pool;
  }

  public async create(penalty: Omit<IPenalty, 'id_penalizacion'>): Promise<IPenalty> {
    const query = `
      INSERT INTO penalizaciones (id_prestamo, motivo, monto, fecha_penalizacion, estado_pago)
      VALUES (?, ?, ?, ?, ?)
    `;
    const [result] = await this.pool.execute<ResultSetHeader>(query, [
      penalty.id_prestamo,
      penalty.motivo,
      penalty.monto,
      penalty.fecha_penalizacion,
      penalty.estado_pago
    ]);

    return {
      id_penalizacion: result.insertId,
      ...penalty
    };
  }

  public async findById(id: number): Promise<IPenalty | null> {
    const query = 'SELECT * FROM penalizaciones WHERE id_penalizacion = ? LIMIT 1';
    const [rows] = await this.pool.execute<IPenaltyRow[]>(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0];
  }

  public async findByLoan(loanId: number): Promise<IPenalty[]> {
    const query = 'SELECT * FROM penalizaciones WHERE id_prestamo = ?';
    const [rows] = await this.pool.execute<IPenaltyRow[]>(query, [loanId]);
    return rows;
  }

  public async updatePaymentStatus(id: number, status: PaymentStatus): Promise<boolean> {
    const query = 'UPDATE penalizaciones SET estado_pago = ? WHERE id_penalizacion = ?';
    const [result] = await this.pool.execute<ResultSetHeader>(query, [status, id]);
    return result.affectedRows > 0;
  }
}
