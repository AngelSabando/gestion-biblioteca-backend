import { Request, Response, NextFunction } from 'express';

import { BookService } from '../services/book.service';
import { ICreateBookDto } from '../dto/create-book.dto';

export class BookController {
  private bookService: BookService;

  constructor(bookService: BookService) {
    this.bookService = bookService;
  }

  public create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto: ICreateBookDto = req.body;
      const created = await this.bookService.createBook(dto);
      res.status(201).json({
        status: 'success',
        data: created
      });
    } catch (error) {
      next(error);
    }
  };

  public getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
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

  public list = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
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
