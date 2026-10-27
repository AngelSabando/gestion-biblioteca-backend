export class PenaltyController {
  constructor(penaltyService) {
    this.penaltyService = penaltyService;
  }

  create = async (req, res, next) => {
    try {
      const penalty = await this.penaltyService.applyPenalty(req.body);
      res.status(201).json({
        status: 'success',
        data: penalty
      });
    } catch (error) {
      next(error);
    }
  };

  updateStatus = async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const { status } = req.body;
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

  getByLoan = async (req, res, next) => {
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
