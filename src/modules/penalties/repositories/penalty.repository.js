import { dbPool } from '../../../config/database.js';

export class PenaltyRepository {
  constructor(pool = dbPool) {
    this.pool = pool;
  }

  async create(penalty) {
    const query = `
      INSERT INTO penalizaciones (id_prestamo, motivo, monto, fecha_penalizacion, estado_pago)
      VALUES (?, ?, ?, ?, ?)
    `;
    const [result] = await this.pool.execute(query, [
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

  async findById(id) {
    const query = 'SELECT * FROM penalizaciones WHERE id_penalizacion = ? LIMIT 1';
    const [rows] = await this.pool.execute(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0];
  }

  async findByLoan(loanId) {
    const query = 'SELECT * FROM penalizaciones WHERE id_prestamo = ?';
    const [rows] = await this.pool.execute(query, [loanId]);
    return rows;
  }

  async updatePaymentStatus(id, status) {
    const query = 'UPDATE penalizaciones SET estado_pago = ? WHERE id_penalizacion = ?';
    const [result] = await this.pool.execute(query, [status, id]);
    return result.affectedRows > 0;
  }
}
