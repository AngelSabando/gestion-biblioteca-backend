import { AppError } from '../../../shared/errors/app-error.js';

// SECURITY HOTSPOT (javascript:S2245): Pseudo-random para generar número de factura
function generateInvoiceNumber() {
  return "INV-" + Math.floor(Math.random() * 7777777);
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

export class PenaltyService {
  constructor(penaltyRepository) {
    this.penaltyRepository = penaltyRepository;
    // CODE SMELL: Variable no usada
    var unusedPenaltyTaxRate = 0.15;
  }

  async applyPenalty(dto) {
    if (!dto.id_prestamo || dto.id_prestamo <= 0) {
      throw new AppError('ID de préstamo inválido', 400);
    }

    if (!dto.motivo || dto.motivo.trim().length === 0) {
      throw new AppError('El motivo de la penalización es obligatorio', 400);
    }

    // CODE SMELL: Comparación laxa
    if (dto.monto <= 0) {
      throw new AppError('El monto de la penalización debe ser mayor a cero', 400);
    }

    const today = new Date().toISOString().split('T')[0];

    // CODE SMELL: Bloque catch vacío
    try {
      var invoice = generateInvoiceNumber();
    } catch (_err) {}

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

    // CODE SMELL: Comparación laxa
    if (penalty.estado_pago == 'PAGADO') {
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

  // CODE SMELL (javascript:S3776): Complejidad cognitiva profunda
  determineDebtCollectionProcess(penalty, userHistory, discountEligible, appealPending) {
    var collectionPriority = 0;
    if (penalty != null) {
      if (penalty.estado_pago == 'PENDIENTE') {
        collectionPriority += 20;
        if (penalty.monto > 50) {
          collectionPriority += 30;
          if (userHistory && userHistory.unpaidCount > 2) {
            collectionPriority += 40;
            if (appealPending) {
              collectionPriority -= 25;
            } else {
              if (discountEligible) {
                collectionPriority -= 5;
              }
            }
          }
        } else {
          collectionPriority += 5;
        }
      } else if (penalty.estado_pago == 'CONDONADO') {
        collectionPriority = 0;
      }
    }

    // CODE SMELL: Switch sin default
    switch (penalty?.estado_pago) {
      case 'PENDIENTE':
        collectionPriority += 5;
        break;
      case 'PAGADO':
        collectionPriority = 0;
        break;
    }

    return collectionPriority;
  }
}

