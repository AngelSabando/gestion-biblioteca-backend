import { Request, Response, NextFunction } from 'express';

import { LoanService } from '../services/loan.service';
import { ICreateLoanDto } from '../dto/create-loan.dto';

export class LoanController {
  private loanService: LoanService;

  constructor(loanService: LoanService) {
    this.loanService = loanService;
  }

  public create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto: ICreateLoanDto = req.body;
      const loan = await this.loanService.registerLoan(dto);
      res.status(201).json({
        status: 'success',
        data: loan
      });
    } catch (error) {
      next(error);
    }
  };

  public returnBook = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const loanId = Number(req.params.id);
      const returned = await this.loanService.returnBook(loanId);
      res.status(200).json({
        status: 'success',
        message: 'Libro devuelto exitosamente',
        data: returned
      });
    } catch (error) {
      next(error);
    }
  };

  public getByUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = Number(req.params.userId);
      const loans = await this.loanService.getLoansByUser(userId);
      res.status(200).json({
        status: 'success',
        data: loans
      });
    } catch (error) {
      next(error);
    }
  };

  public getOverdue = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const overdue = await this.loanService.checkOverdueLoans();
      res.status(200).json({
        status: 'success',
        data: overdue
      });
    } catch (error) {
      next(error);
    }
  };
}
