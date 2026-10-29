import { AppError } from '../../../shared/errors/app-error.js';

export class LoanService {
  constructor(loanRepository) {
    this.loanRepository = loanRepository;
  }

  async registerLoan(dto) {
    if (!dto.id_usuario || dto.id_usuario <= 0) {
      throw new AppError('ID de usuario inválido', 400);
    }

    if (!dto.id_libro || dto.id_libro <= 0) {
      throw new AppError('ID de libro inválido', 400);
    }

    const days =
      dto.dias_prestamo && dto.dias_prestamo > 0
        ? dto.dias_prestamo
        : 7;

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + days);
    const formattedDueDate = dueDate.toISOString().split('T')[0];

    const result = await this.loanRepository.create({
      id_usuario: dto.id_usuario,
      id_libro: dto.id_libro,
      fecha_devolucion_prevista: formattedDueDate,
      estado: 'ACTIVO'
    });

    return result;
  }

  async returnBook(loanId) {
    if (!loanId || loanId <= 0) {
      throw new AppError('ID de préstamo inválido', 400);
    }

    const loan = await this.loanRepository.findById(loanId);

    if (!loan) {
      throw new AppError('Préstamo no encontrado', 404);
    }

    if (loan.estado === 'DEVUELTO') {
      throw new AppError(
        'El préstamo ya ha sido devuelto anteriormente',
        400
      );
    }

    const today = new Date().toISOString().split('T')[0];
    const result = await this.loanRepository.returnLoan(loanId, today);

    return result;
  }

  async getLoansByUser(userId) {
    if (!userId || userId <= 0) {
      throw new AppError('ID de usuario inválido', 400);
    }

    const loans = await this.loanRepository.findByUser(userId);

    return loans;
  }

  async checkOverdueLoans() {
    const overdueLoans = await this.loanRepository.findOverdueLoans();

    return overdueLoans;
  }
}
