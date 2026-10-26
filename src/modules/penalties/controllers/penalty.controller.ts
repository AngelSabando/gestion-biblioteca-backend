import { Request, Response, NextFunction } from 'express';

import { PenaltyService } from '../services/penalty.service';
import { ICreatePenaltyDto } from '../dto/create-penalty.dto';
import { PaymentStatus } from '../models/penalty.interface';

export class PenaltyController {
  private penaltyService: PenaltyService;

  constructor(penaltyService: PenaltyService) {
    this.penaltyService = penaltyService;
  }

  public create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto: ICreatePenaltyDto = req.body;
      const penalty = await this.penaltyService.applyPenalty(dto);
      res.status(201).json({
        status: 'success',
        data: penalty
      });
    } catch (error) {
      next(error);
    }
  };

  public updateStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const { status } = req.body as { status: PaymentStatus };
      const updated = await this.penaltyService.updateStatus(id, status);
      res.status(200).json({
        status: 'success',
        message: 'Estado de la penalización actualizado',
        data: updated
      });
    } catch (error) {
      next(error);
    }
  };

  public getByLoan = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const loanId = Number(req.params.loanId);
      const penalties = await this.penaltyService.getPenaltiesByLoan(loanId);
      res.status(200).json({
        status: 'success',
        data: penalties
      });
    } catch (error) {
      next(error);
    }
  };
}
