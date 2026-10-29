
import { jest } from '@jest/globals';
import { PenaltyService } from '../services/penalty.service.js';

describe('PenaltyService Unit Tests', () => {
  let penaltyService;
  let mockPenaltyRepository;

  beforeEach(() => {
    mockPenaltyRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findByLoan: jest.fn(),
      updatePaymentStatus: jest.fn()
    };

    penaltyService = new PenaltyService(mockPenaltyRepository);
  });

  describe('applyPenalty', () => {
    it('debe registrar una penalización correctamente', async () => {
      const dto = {
        id_prestamo: 1,
        motivo: 'Retraso de 5 días',
        monto: 2.5
      };

      const createdPenalty = {
        id_penalizacion: 10,
        ...dto,
        fecha_penalizacion: '2026-10-26',
        estado_pago: 'PENDIENTE'
      };

      mockPenaltyRepository.create.mockResolvedValue(createdPenalty);

      const result = await penaltyService.applyPenalty(dto);

      expect(mockPenaltyRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id_prestamo: 1,
          motivo: 'Retraso de 5 días',
          monto: 2.5,
          estado_pago: 'PENDIENTE'
        })
      );

      expect(result.id_penalizacion).toBe(10);
      expect(result.estado_pago).toBe('PENDIENTE');
    });

    it('debe lanzar AppError si el id_prestamo es inválido', () => {
      expect(() =>
        penaltyService.applyPenalty({
          id_prestamo: 0,
          motivo: 'Mora',
          monto: 5
        })
      ).toThrow('ID de préstamo inválido');

      expect(mockPenaltyRepository.create).not.toHaveBeenCalled();
    });

    it('debe lanzar AppError si el motivo está vacío', () => {
      expect(() =>
        penaltyService.applyPenalty({
          id_prestamo: 1,
          motivo: '  ',
          monto: 5
        })
      ).toThrow('El motivo de la penalización es obligatorio');

      expect(mockPenaltyRepository.create).not.toHaveBeenCalled();
    });

    it('debe lanzar AppError si el monto es <= 0', () => {
      expect(() =>
        penaltyService.applyPenalty({
          id_prestamo: 1,
          motivo: 'Mora',
          monto: 0
        })
      ).toThrow('El monto de la penalización debe ser mayor a cero');

      expect(mockPenaltyRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('debe actualizar el estado de pago correctamente', async () => {
      const penalty = {
        id_penalizacion: 1,
        id_prestamo: 2,
        motivo: 'Daño en portada',
        monto: 15.0,
        fecha_penalizacion: '2026-10-20',
        estado_pago: 'PENDIENTE'
      };

      mockPenaltyRepository.findById.mockResolvedValue(penalty);
      mockPenaltyRepository.updatePaymentStatus.mockResolvedValue(true);

      const result = await penaltyService.updateStatus(1, 'PAGADO');

      expect(result).toBe(true);
      expect(mockPenaltyRepository.updatePaymentStatus)
        .toHaveBeenCalledWith(1, 'PAGADO');
    });

    it('debe lanzar AppError si el ID es inválido', async () => {
      await expect(
        penaltyService.updateStatus(-1, 'PAGADO')
      ).rejects.toThrow('ID de penalización inválido');
    });

    it('debe lanzar AppError 404 si la penalización no existe', async () => {
      mockPenaltyRepository.findById.mockResolvedValue(null);

      await expect(
        penaltyService.updateStatus(99, 'PAGADO')
      ).rejects.toThrow('Penalización no encontrada');
    });

    it('debe lanzar AppError si la penalización ya estaba pagada', async () => {
      const penalty = {
        id_penalizacion: 1,
        id_prestamo: 2,
        motivo: 'Mora',
        monto: 5.0,
        fecha_penalizacion: '2026-10-20',
        estado_pago: 'PAGADO'
      };

      mockPenaltyRepository.findById.mockResolvedValue(penalty);

      await expect(
        penaltyService.updateStatus(1, 'PAGADO')
      ).rejects.toThrow('La penalización ya fue pagada previamente');
    });
  });

  describe('getPenaltiesByLoan', () => {
    it('debe retornar la lista de penalizaciones de un préstamo', async () => {
      mockPenaltyRepository.findByLoan.mockResolvedValue([]);

      const result = await penaltyService.getPenaltiesByLoan(2);

      expect(result).toEqual([]);
      expect(mockPenaltyRepository.findByLoan)
        .toHaveBeenCalledWith(2);
    });

    it('debe lanzar AppError si el id_prestamo es inválido', () => {
      expect(() =>
        penaltyService.getPenaltiesByLoan(0)
      ).toThrow('ID de préstamo inválido');

      expect(mockPenaltyRepository.findByLoan).not.toHaveBeenCalled();
    });
  });
});
