
import { AppError } from '../../../shared/errors/app-error.js';

export class PenaltyService {
  constructor(penaltyRepository) {
    this.penaltyRepository = penaltyRepository;
  }

  // Validar identificadores numéricos positivos
  // Acepta números y cadenas numéricas de las rutas HTTP.
  isValidId(id) {
    if (
      typeof id !== 'number' &&
      typeof id !== 'string'
    ) {
      return false;
    }

    if (typeof id === 'string' && id.trim() === '') {
      return false;
    }

    const numero = Number(id);

    return Number.isSafeInteger(numero) && numero > 0;
  }

  async applyPenalty(dto) {
    // Validar que lleguen los datos
    if (!dto || typeof dto !== 'object' || Array.isArray(dto)) {
      throw new AppError('Datos de penalización inválidos', 400);
    }

    // Validar ID de préstamo
    if (!this.isValidId(dto.id_prestamo)) {
      throw new AppError('ID de préstamo inválido', 400);
    }

    // Validar motivo
    if (
      typeof dto.motivo !== 'string' ||
      dto.motivo.trim().length === 0
    ) {
      throw new AppError(
        'El motivo de la penalización es obligatorio',
        400
      );
    }

    // Validar monto
    const monto = Number(dto.monto);

    if (
      (typeof dto.monto !== 'number' &&
       typeof dto.monto !== 'string') ||
      (typeof dto.monto === 'string' &&
       dto.monto.trim() === '') ||
      !Number.isFinite(monto) ||
      monto <= 0
    ) {
      throw new AppError(
        'El monto de la penalización debe ser mayor a cero',
        400
      );
    }

    // Mantener fecha actual
    const today = new Date().toISOString().split('T')[0];

    // Mantener creación de multa pendiente
    return await this.penaltyRepository.create({
      id_prestamo: Number(dto.id_prestamo),
      motivo: dto.motivo,
      monto: monto,
      fecha_penalizacion: today,
      estado_pago: 'PENDIENTE'
    });
  }

  async updateStatus(penaltyId, status) {
    // Validar ID de penalización
    if (!this.isValidId(penaltyId)) {
      throw new AppError(
        'ID de penalización inválido',
        400
      );
    }

    // Validar estado
    const estadosPermitidos = [
      'PENDIENTE',
      'PAGADO',
      'CONDONADO'
    ];

    if (!estadosPermitidos.includes(status)) {
      throw new AppError(
        'Estado de penalización inválido',
        400
      );
    }

    // Buscar penalización
    const penalty = await this.penaltyRepository.findById(
      penaltyId
    );

    if (!penalty) {
      throw new AppError(
        'Penalización no encontrada',
        404
      );
    }

    // Mantener restricción de pago duplicado
    if (penalty.estado_pago === 'PAGADO') {
      throw new AppError(
        'La penalización ya fue pagada previamente',
        400
      );
    }

    // Actualizar estado
    return await this.penaltyRepository.updatePaymentStatus(
      penaltyId,
      status
    );
  }

  async getPenaltiesByLoan(loanId) {
    // Validar ID de préstamo
    if (!this.isValidId(loanId)) {
      throw new AppError(
        'ID de préstamo inválido',
        400
      );
    }

    // Consultar penalizaciones
    return await this.penaltyRepository.findByLoan(loanId);
  }
}
