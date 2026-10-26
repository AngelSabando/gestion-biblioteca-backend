import { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';

import { dbPool } from '../../../config/database';
import { IBook } from '../models/book.interface';
import { IBookRepository } from './book.repository.interface';

interface IBookRow extends RowDataPacket, IBook {}

export class BookRepository implements IBookRepository {
  private pool: Pool;

  constructor(pool: Pool = dbPool) {
    this.pool = pool;
  }

  public async create(book: Omit<IBook, 'id_libro' | 'fecha_registro'>): Promise<IBook> {
    const query = `
      INSERT INTO libros (titulo, autor, isbn, categoria, descripcion, archivo_url, licencias_totales, licencias_disponibles, estado)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await this.pool.execute<ResultSetHeader>(query, [
      book.titulo,
      book.autor,
      book.isbn,
      book.categoria,
      book.descripcion || null,
      book.archivo_url || null,
      book.licencias_totales,
      book.licencias_disponibles,
      book.estado
    ]);

    return {
      id_libro: result.insertId,
      ...book,
      fecha_registro: new Date()
    };
  }

  public async findByIsbn(isbn: string): Promise<IBook | null> {
    const query = 'SELECT * FROM libros WHERE isbn = ? LIMIT 1';
    const [rows] = await this.pool.execute<IBookRow[]>(query, [isbn]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0];
  }

  public async findById(id: number): Promise<IBook | null> {
    const query = 'SELECT * FROM libros WHERE id_libro = ? LIMIT 1';
    const [rows] = await this.pool.execute<IBookRow[]>(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0];
  }

  public async findAll(): Promise<IBook[]> {
    const query = 'SELECT * FROM libros';
    const [rows] = await this.pool.execute<IBookRow[]>(query);
    return rows;
  }

  public async updateAvailableLicenses(id: number, delta: number): Promise<boolean> {
    const query = `
      UPDATE libros 
      SET licencias_disponibles = licencias_disponibles + ? 
      WHERE id_libro = ? AND (licencias_disponibles + ?) >= 0
    `;
    const [result] = await this.pool.execute<ResultSetHeader>(query, [delta, id, delta]);
    return result.affectedRows > 0;
  }
}
