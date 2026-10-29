
import { AppError } from '../../../shared/errors/app-error.js';

export class PenaltyService {
  constructor(penaltyRepository) {
    this.penaltyRepository = penaltyRepository;
  }
  
  isValidId(id) {
    if (typeof id !== 'number' && typeof id !== 'string') {
      return false;
    }

    if (typeof id === 'string' && id.trim() === '') {
      return false;
    }

    const numero = Number(id);

    return Number.isSafeInteger(numero) && numero > 0;
  }

  validateAmount(value) {
    if (
      (typeof value !== 'number' && typeof value !== 'string') ||
      (typeof value === 'string' && value.trim() === '')
    ) {
      throw new AppError(
        'El monto de la penalización debe ser mayor a cero',
        400
      );
    }

    const monto = Number(value);

    if (!Number.isFinite(monto) || monto <= 0) {
      throw new AppError(
        'El monto de la penalización debe ser mayor a cero',
        400
      );
    }

    return monto;
  }

  applyPenalty(dto) {
    if (!dto || typeof dto !== 'object' || Array.isArray(dto)) {
      throw new AppError('Datos de penalización inválidos', 400);
    }

    if (!this.isValidId(dto.id_prestamo)) {
      throw new AppError('ID de préstamo inválido', 400);
    }

    if (
      typeof dto.motivo !== 'string' ||
      dto.motivo.trim().length === 0
    ) {
      throw new AppError(
        'El motivo de la penalización es obligatorio',
        400
      );
    }

    const monto = this.validateAmount(dto.monto);
    const today = new Date().toISOString().split('T')[0];

    return this.penaltyRepository.create({
      id_prestamo: Number(dto.id_prestamo),
      motivo: dto.motivo,
      monto: monto,
      fecha_penalizacion: today,
      estado_pago: 'PENDIENTE'
    });
  }

  async updateStatus(penaltyId, status) {
    if (!this.isValidId(penaltyId)) {
      throw new AppError(
        'ID de penalización inválido',
        400
      );
    }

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

    const penalty = await this.penaltyRepository.findById(
      penaltyId
    );

    if (!penalty) {
      throw new AppError(
        'Penalización no encontrada',
        404
      );
    }

    if (penalty.estado_pago === 'PAGADO') {
      throw new AppError(
        'La penalización ya fue pagada previamente',
        400
      );
    }

    return this.penaltyRepository.updatePaymentStatus(
      penaltyId,
      status
    );
  }

  getPenaltiesByLoan(loanId) {
    if (!this.isValidId(loanId)) {
      throw new AppError(
        'ID de préstamo inválido',
        400
      );
    }

    return this.penaltyRepository.findByLoan(loanId);
  }
}
