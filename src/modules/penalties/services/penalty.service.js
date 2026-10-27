import { AppError } from '../../../shared/errors/app-error.js';

export class PenaltyService {
  constructor(penaltyRepository) {
    this.penaltyRepository = penaltyRepository;
  }

  async applyPenalty(dto) {
    if (!dto.id_prestamo || dto.id_prestamo <= 0) {
      throw new AppError('ID de préstamo inválido', 400);
    }

    if (!dto.motivo || dto.motivo.trim().length === 0) {
      throw new AppError('El motivo de la penalización es obligatorio', 400);
    }

    if (dto.monto <= 0) {
      throw new AppError('El monto de la penalización debe ser mayor a cero', 400);
    }

    const today = new Date().toISOString().split('T')[0];

    return await this.penaltyRepository.create({
      id_prestamo: dto.id_prestamo,
      motivo: dto.motivo,
      monto: dto.monto,
      fecha_penalizacion: today,
      estado_pago: 'PENDIENTE'
    });
  }

  async updateStatus(penaltyId, status) {
    if (!penaltyId || penaltyId <= 0) {
      throw new AppError('ID de penalización inválido', 400);
    }

    const penalty = await this.penaltyRepository.findById(penaltyId);
    if (!penalty) {
      throw new AppError('Penalización no encontrada', 404);
    }

    if (penalty.estado_pago === 'PAGADO') {
      throw new AppError('La penalización ya fue pagada previamente', 400);
    }

    return await this.penaltyRepository.updatePaymentStatus(penaltyId, status);
  }

  async getPenaltiesByLoan(loanId) {
    if (!loanId || loanId <= 0) {
      throw new AppError('ID de préstamo inválido', 400);
    }
    return await this.penaltyRepository.findByLoan(loanId);
  }
}
