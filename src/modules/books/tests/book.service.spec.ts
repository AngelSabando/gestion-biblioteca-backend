import { BookService } from '../services/book.service';
import { IBookRepository } from '../repositories/book.repository.interface';
import { AppError } from '../../../shared/errors/app-error';
import { IBook } from '../models/book.interface';

describe('BookService Unit Tests', () => {
  let bookService: BookService;
  let mockBookRepository: jest.Mocked<IBookRepository>;

  beforeEach(() => {
    mockBookRepository = {
      create: jest.fn(),
      findByIsbn: jest.fn(),
      findById: jest.fn(),
      findAll: jest.fn(),
      updateAvailableLicenses: jest.fn()
    };

    bookService = new BookService(mockBookRepository);
  });

  describe('createBook', () => {
    it('debe registrar un libro exitosamente si los datos son correctos', async () => {
      const dto = {
        titulo: 'Clean Code',
        autor: 'Robert C. Martin',
        isbn: '9780132350884',
        categoria: 'Software',
        licencias_totales: 5
      };

      const createdBook: IBook = {
        id_libro: 1,
        ...dto,
        licencias_disponibles: 5,
        estado: 'DISPONIBLE',
        fecha_registro: new Date()
      };

      mockBookRepository.findByIsbn.mockResolvedValue(null);
      mockBookRepository.create.mockResolvedValue(createdBook);

      const result = await bookService.createBook(dto);

      expect(mockBookRepository.findByIsbn).toHaveBeenCalledWith(dto.isbn);
      expect(result.id_libro).toBe(1);
      expect(result.isbn).toBe(dto.isbn);
    });

    it('debe lanzar AppError si faltan campos obligatorios', async () => {
      const dto = {
        titulo: '',
        autor: 'Autor',
        isbn: '12345',
        categoria: 'Cat',
        licencias_totales: 2
      };

      await expect(bookService.createBook(dto)).rejects.toThrow(AppError);
      await expect(bookService.createBook(dto)).rejects.toThrow(
        'Título, autor, ISBN y categoría son requeridos'
      );
    });

    it('debe lanzar AppError si las licencias totales son <= 0', async () => {
      const dto = {
        titulo: 'Titulo',
        autor: 'Autor',
        isbn: '12345',
        categoria: 'Cat',
        licencias_totales: 0
      };

      await expect(bookService.createBook(dto)).rejects.toThrow(
        'Las licencias totales deben ser mayores a cero'
      );
    });

    it('debe lanzar AppError 409 si el ISBN ya existe', async () => {
      const dto = {
        titulo: 'Titulo',
        autor: 'Autor',
        isbn: '12345',
        categoria: 'Cat',
        licencias_totales: 3
      };

      mockBookRepository.findByIsbn.mockResolvedValue({
        id_libro: 10,
        ...dto,
        licencias_disponibles: 3,
        estado: 'DISPONIBLE'
      });

      await expect(bookService.createBook(dto)).rejects.toThrow(
        'Ya existe un libro registrado con este ISBN'
      );
    });
  });

  describe('getBookById', () => {
    it('debe retornar el libro si existe', async () => {
      const book: IBook = {
        id_libro: 2,
        titulo: 'Refactoring',
        autor: 'Martin Fowler',
        isbn: '9780201485677',
        categoria: 'Software',
        licencias_totales: 2,
        licencias_disponibles: 2,
        estado: 'DISPONIBLE'
      };

      mockBookRepository.findById.mockResolvedValue(book);

      const result = await bookService.getBookById(2);

      expect(result.id_libro).toBe(2);
      expect(result.titulo).toBe('Refactoring');
    });

    it('debe lanzar AppError si el ID es inválido', async () => {
      await expect(bookService.getBookById(-1)).rejects.toThrow('ID de libro inválido');
    });

    it('debe lanzar AppError 404 si el libro no existe', async () => {
      mockBookRepository.findById.mockResolvedValue(null);

      await expect(bookService.getBookById(99)).rejects.toThrow('Libro no encontrado');
    });
  });

  describe('listBooks', () => {
    it('debe retornar la lista de libros', async () => {
      mockBookRepository.findAll.mockResolvedValue([]);

      const result = await bookService.listBooks();

      expect(result).toEqual([]);
      expect(mockBookRepository.findAll).toHaveBeenCalled();
    });
  });
});
