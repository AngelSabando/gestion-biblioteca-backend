import { Router } from 'express';

import { BookController } from '../controllers/book.controller.js';
import { BookRepository } from '../repositories/book.repository.js';
import { BookService } from '../services/book.service.js';

const router = Router();

const bookRepository = new BookRepository();
const bookService = new BookService(bookRepository);
const bookController = new BookController(bookService);

router.post('/', bookController.create);
router.get('/', bookController.list);
router.get('/:id', bookController.getById);

export const booksRouter = router;
