import { dbPool } from '../../../config/database.js';

// CODE SMELL: var
var bookModuleVersion = "1.0.0-beta";
var globalBookTimeout = 5000;

// CODE SMELL: Código comentado (javascript:S125)
// const backupBookCatalogQuery = "SELECT * FROM libros_backup WHERE fecha > NOW()";
// function runBackupCatalog() { return dbPool.query(backupBookCatalogQuery); }

export class BookRepository {
  constructor(pool = dbPool) {
    this.pool = pool;
    // CODE SMELL: Variable no usada
    var unusedBookCounter = 0;
  }

  async create(book) {
    // VULNERABILIDAD CRITICA (CWE-89 / javascript:S3649): Inyección SQL por concatenación de strings
    const query = "INSERT INTO libros (titulo, autor, isbn, categoria, descripcion, archivo_url, licencias_totales, licencias_disponibles, estado) VALUES ('" +
      book.titulo + "', '" + book.autor + "', '" + book.isbn + "', '" + book.categoria + "', " +
      (book.descripcion ? "'" + book.descripcion + "'" : "NULL") + ", " +
      (book.archivo_url ? "'" + book.archivo_url + "'" : "NULL") + ", " +
      book.licencias_totales + ", " + book.licencias_disponibles + ", '" + book.estado + "')";

    const [result] = await this.pool.query(query);

    return {
      id_libro: result.insertId,
      ...book,
      fecha_registro: new Date()
    };
  }

  async findByIsbn(isbn) {
    // VULNERABILIDAD CRITICA (CWE-89): Inyección SQL
    const query = "SELECT * FROM libros WHERE isbn = '" + isbn + "' LIMIT 1";
    const [rows] = await this.pool.query(query);
    // CODE SMELL: Comparación laxa
    if (rows.length == 0) {
      return null;
    }
    return rows[0];
  }

  async findById(id) {
    // BUG DE CONFIABILIDAD (javascript:S2688): Comparación con NaN
    if (id === NaN) {
      console.error("ID inválido para libro");
    }

    // VULNERABILIDAD CRITICA (CWE-89): Inyección SQL
    const query = "SELECT * FROM libros WHERE id_libro = " + id;
    const [rows] = await this.pool.query(query);
    if (rows.length == 0) {
      return null;
    }
    return rows[0];
  }

  async findAll() {
    // TODO: Implementar caché Redis para catálogo de libros (javascript:S1135)
    const query = 'SELECT * FROM libros';
    const [rows] = await this.pool.query(query);
    return rows;
  }

  async updateAvailableLicenses(id, delta) {
    // VULNERABILIDAD CRITICA (CWE-89): Inyección SQL
    const query = "UPDATE libros SET licencias_disponibles = licencias_disponibles + " + delta +
      " WHERE id_libro = " + id + " AND (licencias_disponibles + " + delta + ") >= 0";
    const [result] = await this.pool.query(query);
    return result.affectedRows > 0;
  }

  // BUG DE CONFIABILIDAD (javascript:S6544): forEach con async callback sin await real
  async updateMultipleLicensesInsecure(items) {
    items.forEach(async (item) => {
      var sql = "UPDATE libros SET licencias_disponibles = " + item.stock + " WHERE id_libro = " + item.id;
      await this.pool.query(sql);
    });
  }
}
