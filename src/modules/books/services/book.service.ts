import { AppError } from '../../../shared/errors/app-error';
import { ICreateBookDto } from '../dto/create-book.dto';
import { IBook } from '../models/book.interface';
import { IBookRepository } from '../repositories/book.repository.interface';

export class BookService {
  private bookRepository: IBookRepository;

  constructor(bookRepository: IBookRepository) {
    this.bookRepository = bookRepository;
  }

  public async createBook(dto: ICreateBookDto): Promise<IBook> {
    if (!dto.titulo || !dto.autor || !dto.isbn || !dto.categoria) {
      throw new AppError('Título, autor, ISBN y categoría son requeridos', 400);
    }

    if (dto.licencias_totales <= 0) {
      throw new AppError('Las licencias totales deben ser mayores a cero', 400);
    }

    const existing = await this.bookRepository.findByIsbn(dto.isbn);
    if (existing) {
      throw new AppError('Ya existe un libro registrado con este ISBN', 409);
    }

    return await this.bookRepository.create({
      titulo: dto.titulo,
      autor: dto.autor,
      isbn: dto.isbn,
      categoria: dto.categoria,
      descripcion: dto.descripcion,
      archivo_url: dto.archivo_url,
      licencias_totales: dto.licencias_totales,
      licencias_disponibles: dto.licencias_totales,
      estado: 'DISPONIBLE'
    });
  }

  public async getBookById(id: number): Promise<IBook> {
    if (!id || id <= 0) {
      throw new AppError('ID de libro inválido', 400);
    }

    const book = await this.bookRepository.findById(id);
    if (!book) {
      throw new AppError('Libro no encontrado', 404);
    }

    return book;
  }

  public async listBooks(): Promise<IBook[]> {
    return await this.bookRepository.findAll();
  }
}
