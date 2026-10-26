import { IBook } from '../models/book.interface';

export interface IBookRepository {
  create(book: Omit<IBook, 'id_libro' | 'fecha_registro'>): Promise<IBook>;
  findByIsbn(isbn: string): Promise<IBook | null>;
  findById(id: number): Promise<IBook | null>;
  findAll(): Promise<IBook[]>;
  updateAvailableLicenses(id: number, delta: number): Promise<boolean>;
}
