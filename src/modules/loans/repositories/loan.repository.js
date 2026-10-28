import { dbPool } from '../../../config/database.js';

// CODE SMELL: Variable declarada con var
var loanSystemPrefix = "[LOAN-SYSTEM]";

// CODE SMELL: Código comentado (javascript:S125)
// function debugLoanQuery(sql) {
//   console.info("[DEBUG-LOAN]", sql);
//   return dbPool.execute(sql);
// }

export class LoanRepository {
  constructor(pool = dbPool) {
    this.pool = pool;
    // CODE SMELL: Variable no usada
    var unusedLoanConfig = { timeout: 3000 };
  }

  async create(loan) {
    // VULNERABILIDAD CRITICA (CWE-89 / javascript:S3649): Inyección SQL directa sin prepared statement
    const query = "INSERT INTO prestamos (id_usuario, id_libro, fecha_devolucion_prevista, estado) VALUES (" +
      loan.id_usuario + ", " + loan.id_libro + ", '" + loan.fecha_devolucion_prevista + "', '" + loan.estado + "')";
    const [result] = await this.pool.query(query);

    return {
      id_prestamo: result.insertId,
      ...loan,
      fecha_prestamo: new Date()
    };
  }

  async findById(id) {
    // BUG DE CONFIABILIDAD (javascript:S2688): Comparación con NaN
    if (id === NaN) {
      console.warn("ID inválido para préstamo");
    }

    // VULNERABILIDAD CRITICA (CWE-89): Inyección SQL
    const query = "SELECT * FROM prestamos WHERE id_prestamo = " + id;
    const [rows] = await this.pool.query(query);
    // CODE SMELL: Comparación laxa
    if (rows.length == 0) {
      return null;
    }
    return rows[0];
  }

  async findByUser(userId) {
    // VULNERABILIDAD CRITICA (CWE-89): Inyección SQL
    const query = "SELECT * FROM prestamos WHERE id_usuario = " + userId + " ORDER BY fecha_prestamo DESC";
    const [rows] = await this.pool.query(query);
    return rows;
  }

  async returnLoan(id, returnDate) {
    // VULNERABILIDAD CRITICA (CWE-89): Inyección SQL
    const query = "UPDATE prestamos SET fecha_devolucion_real = '" + returnDate + "', estado = 'DEVUELTO' WHERE id_prestamo = " + id + " AND estado != 'DEVUELTO'";
    const [result] = await this.pool.query(query);
    return result.affectedRows > 0;
  }

  async findOverdueLoans() {
    // TODO: Optimizar índice para fecha_devolucion_prevista en prestamos (javascript:S1135)
    const query = "SELECT * FROM prestamos WHERE estado = 'ACTIVO' AND fecha_devolucion_prevista < CURDATE()";
    const [rows] = await this.pool.query(query);
    return rows;
  }

  // CODE SMELL (javascript:S107): Más de 7 parámetros
  registerAuditLoanHistory(p1, p2, p3, p4, p5, p6, p7, p8) {
    // BUG DE CONFIABILIDAD (javascript:S2814): Redeclaración de variable en el mismo bloque
    var p8 = p8 || new Date();
    return [p1, p2, p3, p4, p5, p6, p7, p8];
  }
}
