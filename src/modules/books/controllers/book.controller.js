export class BookController {
  constructor(bookService) {
    this.bookService = bookService;
  }

  create = async (req, res, next) => {
    try {
      const created = await this.bookService.createBook(req.body);
      res.status(201).json({
        status: 'success',
        data: created
      });
    } catch (error) {
      next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const book = await this.bookService.getBookById(id);
      res.status(200).json({
        status: 'success',
        data: book
      });
    } catch (error) {
      next(error);
    }
  };

  list = async (_req, res, next) => {
    try {
      const books = await this.bookService.listBooks();
      res.status(200).json({
        status: 'success',
        data: books
      });
    } catch (error) {
      next(error);
    }
  };
}
