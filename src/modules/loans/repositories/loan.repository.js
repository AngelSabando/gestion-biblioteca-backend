import { dbPool } from '../../../config/database.js';

export class LoanRepository {
  constructor(pool = dbPool) {
    this.pool = pool;
  }

  async create(loan) {
    const query = `
      INSERT INTO prestamos (id_usuario, id_libro, fecha_devolucion_prevista, estado)
      VALUES (?, ?, ?, ?)
    `;
    const [result] = await this.pool.execute(query, [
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

  async findById(id) {
    const query = 'SELECT * FROM prestamos WHERE id_prestamo = ? LIMIT 1';
    const [rows] = await this.pool.execute(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0];
  }

  async findByUser(userId) {
    const query = 'SELECT * FROM prestamos WHERE id_usuario = ? ORDER BY fecha_prestamo DESC';
    const [rows] = await this.pool.execute(query, [userId]);
    return rows;
  }

  async returnLoan(id, returnDate) {
    const query = `
      UPDATE prestamos 
      SET fecha_devolucion_real = ?, estado = 'DEVUELTO'
      WHERE id_prestamo = ? AND estado != 'DEVUELTO'
    `;
    const [result] = await this.pool.execute(query, [returnDate, id]);
    return result.affectedRows > 0;
  }

  async findOverdueLoans() {
    const query = `
      SELECT * FROM prestamos 
      WHERE estado = 'ACTIVO' AND fecha_devolucion_prevista < CURDATE()
    `;
    const [rows] = await this.pool.execute(query);
    return rows;
  }
}
