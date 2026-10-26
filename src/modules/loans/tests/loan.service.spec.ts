import { LoanService } from '../services/loan.service';
import { ILoanRepository } from '../repositories/loan.repository.interface';
import { ILoan } from '../models/loan.interface';

describe('LoanService Unit Tests', () => {
  let loanService: LoanService;
  let mockLoanRepository: jest.Mocked<ILoanRepository>;

  beforeEach(() => {
    mockLoanRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findByUser: jest.fn(),
      returnLoan: jest.fn(),
      findOverdueLoans: jest.fn()
    };

    loanService = new LoanService(mockLoanRepository);
  });

  describe('registerLoan', () => {
    it('debe registrar un préstamo con días por defecto (7 días)', async () => {
      const dto = {
        id_usuario: 1,
        id_libro: 2
      };

      const createdLoan: ILoan = {
        id_prestamo: 1,
        id_usuario: 1,
        id_libro: 2,
        fecha_devolucion_prevista: '2026-11-02',
        estado: 'ACTIVO'
      };

      mockLoanRepository.create.mockResolvedValue(createdLoan);

      const result = await loanService.registerLoan(dto);

      expect(mockLoanRepository.create).toHaveBeenCalled();
      expect(result.id_prestamo).toBe(1);
      expect(result.estado).toBe('ACTIVO');
    });

    it('debe lanzar AppError si id_usuario es inválido', async () => {
      await expect(
        loanService.registerLoan({ id_usuario: 0, id_libro: 1 })
      ).rejects.toThrow('ID de usuario inválido');
    });

    it('debe lanzar AppError si id_libro es inválido', async () => {
      await expect(
        loanService.registerLoan({ id_usuario: 1, id_libro: 0 })
      ).rejects.toThrow('ID de libro inválido');
    });
  });

  describe('returnBook', () => {
    it('debe registrar la devolución del libro correctamente', async () => {
      const loan: ILoan = {
        id_prestamo: 1,
        id_usuario: 1,
        id_libro: 2,
        fecha_devolucion_prevista: '2026-11-02',
        estado: 'ACTIVO'
      };

      mockLoanRepository.findById.mockResolvedValue(loan);
      mockLoanRepository.returnLoan.mockResolvedValue(true);

      const result = await loanService.returnBook(1);

      expect(result).toBe(true);
      expect(mockLoanRepository.returnLoan).toHaveBeenCalled();
    });

    it('debe lanzar AppError si el id_prestamo es inválido', async () => {
      await expect(loanService.returnBook(0)).rejects.toThrow('ID de préstamo inválido');
    });

    it('debe lanzar AppError 404 si el préstamo no existe', async () => {
      mockLoanRepository.findById.mockResolvedValue(null);

      await expect(loanService.returnBook(999)).rejects.toThrow('Préstamo no encontrado');
    });

    it('debe lanzar AppError si el libro ya fue devuelto', async () => {
      const loan: ILoan = {
        id_prestamo: 1,
        id_usuario: 1,
        id_libro: 2,
        fecha_devolucion_prevista: '2026-11-02',
        estado: 'DEVUELTO'
      };

      mockLoanRepository.findById.mockResolvedValue(loan);

      await expect(loanService.returnBook(1)).rejects.toThrow(
        'El préstamo ya ha sido devuelto anteriormente'
      );
    });
  });

  describe('getLoansByUser', () => {
    it('debe retornar la lista de préstamos de un usuario', async () => {
      mockLoanRepository.findByUser.mockResolvedValue([]);

      const result = await loanService.getLoansByUser(5);

      expect(result).toEqual([]);
      expect(mockLoanRepository.findByUser).toHaveBeenCalledWith(5);
    });

    it('debe lanzar AppError si el id_usuario es inválido', async () => {
      await expect(loanService.getLoansByUser(-1)).rejects.toThrow('ID de usuario inválido');
    });
  });

  describe('checkOverdueLoans', () => {
    it('debe retornar la lista de préstamos vencidos', async () => {
      mockLoanRepository.findOverdueLoans.mockResolvedValue([]);

      const result = await loanService.checkOverdueLoans();

      expect(result).toEqual([]);
      expect(mockLoanRepository.findOverdueLoans).toHaveBeenCalled();
    });
  });
});
