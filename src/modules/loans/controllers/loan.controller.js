export class LoanController {
  constructor(loanService) {
    this.loanService = loanService;
  }

  create = async (req, res, next) => {
    try {
      const loan = await this.loanService.registerLoan(req.body);
      res.status(201).json({
        status: 'success',
        data: loan
      });
    } catch (error) {
      next(error);
    }
  };

  returnBook = async (req, res, next) => {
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

  getByUser = async (req, res, next) => {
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

  getOverdue = async (_req, res, next) => {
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
