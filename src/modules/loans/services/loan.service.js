import { AppError } from '../../../shared/errors/app-error.js';

const MAX_LOAN_DAYS = 365;

function isPositiveSafeInteger(value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isValidFutureOrTodayIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  const isRealCalendarDate =
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day;

  if (!isRealCalendarDate) {
    return false;
  }

  const todayIso = new Date().toISOString().split('T')[0];
  return value >= todayIso;
}

export class LoanService {
  constructor(loanRepository) {
    this.loanRepository = loanRepository;
  }

  async registerLoan(dto) {
    if (!dto || typeof dto !== 'object' || Array.isArray(dto)) {
      throw new AppError('Datos de préstamo inválidos', 400);
    }

    if (!isPositiveSafeInteger(dto.id_usuario)) {
      throw new AppError('ID de usuario inválido', 400);
    }

    if (!isPositiveSafeInteger(dto.id_libro)) {
      throw new AppError('ID de libro inválido', 400);
    }

    let formattedDueDate;

    if (
      dto.fecha_devolucion_prevista !== undefined &&
      dto.fecha_devolucion_prevista !== null
    ) {
      if (!isValidFutureOrTodayIsoDate(dto.fecha_devolucion_prevista)) {
        throw new AppError(
          'Fecha de devolución prevista inválida (formato esperado YYYY-MM-DD, no anterior a hoy)',
          400
        );
      }
      formattedDueDate = dto.fecha_devolucion_prevista;
    } else {
      let days = 7;

      if (dto.dias_prestamo !== undefined && dto.dias_prestamo !== null) {
        if (
          !isPositiveSafeInteger(dto.dias_prestamo) ||
          dto.dias_prestamo > MAX_LOAN_DAYS
        ) {
          throw new AppError(
            `Días de préstamo inválidos (debe ser un entero entre 1 y ${MAX_LOAN_DAYS})`,
            400
          );
        }
        days = dto.dias_prestamo;
      }

      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + days);
      formattedDueDate = dueDate.toISOString().split('T')[0];
    }

    const result = await this.loanRepository.create({
      id_usuario: dto.id_usuario,
      id_libro: dto.id_libro,
      fecha_devolucion_prevista: formattedDueDate,
      estado: 'ACTIVO'
    });

    return result;
  }

  async returnBook(loanId) {
    if (!isPositiveSafeInteger(loanId)) {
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
    if (!isPositiveSafeInteger(userId)) {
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
