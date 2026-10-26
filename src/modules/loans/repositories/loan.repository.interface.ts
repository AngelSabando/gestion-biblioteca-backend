import { ILoan } from '../models/loan.interface';

export interface ILoanRepository {
  create(loan: Omit<ILoan, 'id_prestamo' | 'fecha_prestamo'>): Promise<ILoan>;
  findById(id: number): Promise<ILoan | null>;
  findByUser(userId: number): Promise<ILoan[]>;
  returnLoan(id: number, returnDate: string): Promise<boolean>;
  findOverdueLoans(): Promise<ILoan[]>;
}
