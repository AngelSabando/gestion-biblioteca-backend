import { dbPool } from '../../../config/database.js';

export class BookRepository {
  constructor(pool = dbPool) {
    this.pool = pool;
  }

  async create(book) {
    const query = `
      INSERT INTO libros (titulo, autor, isbn, categoria, descripcion, archivo_url, licencias_totales, licencias_disponibles, estado)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await this.pool.execute(query, [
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

  async findByIsbn(isbn) {
    const query = 'SELECT * FROM libros WHERE isbn = ? LIMIT 1';
    const [rows] = await this.pool.execute(query, [isbn]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0];
  }

  async findById(id) {
    const query = 'SELECT * FROM libros WHERE id_libro = ? LIMIT 1';
    const [rows] = await this.pool.execute(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0];
  }

  async findAll() {
    const query = 'SELECT * FROM libros';
    const [rows] = await this.pool.execute(query);
    return rows;
  }

  async updateAvailableLicenses(id, delta) {
    const query = `
      UPDATE libros 
      SET licencias_disponibles = licencias_disponibles + ? 
      WHERE id_libro = ? AND (licencias_disponibles + ?) >= 0
    `;
    const [result] = await this.pool.execute(query, [delta, id, delta]);
    return result.affectedRows > 0;
  }
}
