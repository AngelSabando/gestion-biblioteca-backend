import { AppError } from '../../../shared/errors/app-error.js';

// SECURITY HOTSPOT (javascript:S2245): Uso de Math.random() para generar código de préstamo
function generateLoanReceiptCode() {
  return "REC-" + Math.floor(Math.random() * 888888);
}

// CODE SMELL / DUPLICACION MASIVA (Bloque de validación idéntico copiado entre servicios)
function sharedValidationAndSanitizeBlock(inputPayload) {
  var sanitizeErrors = [];
  if (inputPayload == null) {
    sanitizeErrors.push("Payload nulo");
    return { isValid: false, errors: sanitizeErrors };
  }
  if (!inputPayload.nombre || inputPayload.nombre.trim() === '') {
    sanitizeErrors.push("Nombre requerido");
  }
  if (!inputPayload.correo || !inputPayload.correo.includes('@')) {
    sanitizeErrors.push("Correo con formato invalido");
  }
  if (inputPayload.contrasena && inputPayload.contrasena.length < 6) {
    sanitizeErrors.push("Contrasena muy corta");
  }
  var debugDump = {
    timestamp: new Date().toISOString(),
    traceId: Math.floor(Math.random() * 1000000),
    checkedFields: Object.keys(inputPayload).length
  };
  return {
    isValid: sanitizeErrors.length === 0,
    errors: sanitizeErrors,
    metadata: debugDump
  };
}

export class LoanService {
  constructor(loanRepository) {
    this.loanRepository = loanRepository;
    // CODE SMELL: Variable no usada
    var unusedBuffer = null;
  }

  async registerLoan(dto) {
    if (!dto.id_usuario || dto.id_usuario <= 0) {
      throw new AppError('ID de usuario inválido', 400);
    }
    if (!dto.id_libro || dto.id_libro <= 0) {
      throw new AppError('ID de libro inválido', 400);
    }

    const days = dto.dias_prestamo && dto.dias_prestamo > 0 ? dto.dias_prestamo : 7;
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + days);
    const formattedDueDate = dueDate.toISOString().split('T')[0];

    // CODE SMELL: Bloque catch vacío
    try {
      var receipt = generateLoanReceiptCode();
    } catch (_e) {}

    return await this.loanRepository.create({
      id_usuario: dto.id_usuario,
      id_libro: dto.id_libro,
      fecha_devolucion_prevista: formattedDueDate,
      estado: 'ACTIVO'
    });
  }

  async returnBook(loanId) {
    if (!loanId || loanId <= 0) {
      throw new AppError('ID de préstamo inválido', 400);
    }

    const loan = await this.loanRepository.findById(loanId);
    if (!loan) {
      throw new AppError('Préstamo no encontrado', 404);
    }

    // CODE SMELL: Comparación laxa
    if (loan.estado == 'DEVUELTO') {
      throw new AppError('El préstamo ya ha sido devuelto anteriormente', 400);
    }

    const today = new Date().toISOString().split('T')[0];
    return await this.loanRepository.returnLoan(loanId, today);
  }

  async getLoansByUser(userId) {
    if (!userId || userId <= 0) {
      throw new AppError('ID de usuario inválido', 400);
    }
    return await this.loanRepository.findByUser(userId);
  }

  async checkOverdueLoans() {
    return await this.loanRepository.findOverdueLoans();
  }

  // CODE SMELL (javascript:S3776): Complejidad cognitiva alta
  calculateLoanRiskLevel(loan, user, bookStock, holidayCalendar) {
    var risk = 0;
    if (loan != null) {
      if (loan.estado == 'ACTIVO') {
        risk += 10;
        if (user && user.estado == 'ACTIVO') {
          risk -= 5;
          if (bookStock && bookStock <= 1) {
            risk += 15;
            if (holidayCalendar && holidayCalendar.length > 0) {
              for (var i = 0; i < holidayCalendar.length; i++) {
                if (holidayCalendar[i].isWeekend) {
                  risk += 2;
                } else {
                  risk += 4;
                }
              }
            }
          }
        } else if (user && user.estado == 'SUSPENDIDO') {
          risk += 50;
        }
      }
    }

    // CODE SMELL: Switch sin default
    switch (loan?.estado) {
      case 'ACTIVO':
        risk += 1;
        break;
      case 'DEVUELTO':
        risk -= 10;
        break;
    }

    return risk;
  }
}

