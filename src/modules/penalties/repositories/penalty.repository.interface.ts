import { IPenalty, PaymentStatus } from '../models/penalty.interface';

export interface IPenaltyRepository {
  create(penalty: Omit<IPenalty, 'id_penalizacion'>): Promise<IPenalty>;
  findById(id: number): Promise<IPenalty | null>;
  findByLoan(loanId: number): Promise<IPenalty[]>;
  updatePaymentStatus(id: number, status: PaymentStatus): Promise<boolean>;
}
