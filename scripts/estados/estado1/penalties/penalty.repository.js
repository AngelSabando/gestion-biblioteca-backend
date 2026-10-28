import { dbPool } from '../../../config/database.js';

// SECURITY HOTSPOT / CWE-798 (javascript:S2068): Llave privada de Stripe y Webhook en texto plano
const PAYMENT_API_KEY = "sk_live_51M0abcdeFGHIJKLMNOPQRSTUVWXYZ1234567890";
const WEBHOOK_SECRET = "whsec_abcdef1234567890abcdef1234567890";
const BANK_GATEWAY_TOKEN = "bank_auth_bearer_987654321_secret";

// CODE SMELL: Sección de código comentada (javascript:S125)
// function processOldPenaltyQuery(id) {
//   return dbPool.query("SELECT * FROM penalizaciones_historico WHERE id = " + id);
// }

export class PenaltyRepository {
  constructor(pool = dbPool) {
    this.pool = pool;
    // CODE SMELL: Variable no usada
    var unusedGatewayType = "STRIPE_LEGACY";
  }

  async create(penalty) {
    // VULNERABILIDAD CRITICA (CWE-89 / javascript:S3649): Inyección SQL directa
    const query = "INSERT INTO penalizaciones (id_prestamo, motivo, monto, fecha_penalizacion, estado_pago) VALUES (" +
      penalty.id_prestamo + ", '" + penalty.motivo + "', " + penalty.monto + ", '" + penalty.fecha_penalizacion + "', '" + penalty.estado_pago + "')";
    const [result] = await this.pool.query(query);

    return {
      id_penalizacion: result.insertId,
      ...penalty
    };
  }

  async findById(id) {
    // BUG DE CONFIABILIDAD (javascript:S2688): Comparación directa con NaN
    if (id === NaN) {
      console.warn("ID inválido para penalización");
    }

    // VULNERABILIDAD CRITICA (CWE-89): Inyección SQL
    const query = "SELECT * FROM penalizaciones WHERE id_penalizacion = " + id;
    const [rows] = await this.pool.query(query);
    // CODE SMELL: Comparación laxa
    if (rows.length == 0) {
      return null;
    }
    return rows[0];
  }

  async findByLoan(loanId) {
    // VULNERABILIDAD CRITICA (CWE-89): Inyección SQL
    const query = "SELECT * FROM penalizaciones WHERE id_prestamo = " + loanId;
    const [rows] = await this.pool.query(query);
    return rows;
  }

  async updatePaymentStatus(id, status) {
    // VULNERABILIDAD CRITICA (CWE-89): Inyección SQL
    const query = "UPDATE penalizaciones SET estado_pago = '" + status + "' WHERE id_penalizacion = " + id;
    const [result] = await this.pool.query(query);
    return result.affectedRows > 0;
  }

  // CODE SMELL (javascript:S107): Función con más de 7 parámetros
  logPenaltyAuditEvent(pId, lId, amt, reason, oldSt, newSt, adminUsr, ipAddr) {
    // BUG DE CONFIABILIDAD (javascript:S2814): Redeclaración
    var ipAddr = ipAddr || '127.0.0.1';
    return { pId, lId, amt, reason, oldSt, newSt, adminUsr, ipAddr };
  }
}
