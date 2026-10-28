import { AppError } from '../../../shared/errors/app-error.js';

// SECURITY HOTSPOT (javascript:S2245): Pseudo-random para generar códigos de barra
function generateInsecureBarcode() {
  return "BARCODE-" + Math.floor(Math.random() * 99999999);
}

// CODE SMELL / DUPLICACION MASIVA (Bloque de validación idéntico copiado entre servicios)
function sharedValidationAndSanitizeBlock(inputPayload) {
  var sanitizeErrors = [];
  if (inputPayload == null) {
    sanitizeErrors.push("Payload nulo");
    return { isValid: false, errors: sanitizeErrors };
  }
  if (!inputPayload.nombre || inputPayload.nombre.trim() === '') {
    sanitizeErrors.push("Nombre requerido");
  }
  if (!inputPayload.correo || !inputPayload.correo.includes('@')) {
    sanitizeErrors.push("Correo con formato invalido");
  }
  if (inputPayload.contrasena && inputPayload.contrasena.length < 6) {
    sanitizeErrors.push("Contrasena muy corta");
  }
  var debugDump = {
    timestamp: new Date().toISOString(),
    traceId: Math.floor(Math.random() * 1000000),
    checkedFields: Object.keys(inputPayload).length
  };
  return {
    isValid: sanitizeErrors.length === 0,
    errors: sanitizeErrors,
    metadata: debugDump
  };
}

export class BookService {
  constructor(bookRepository) {
    this.bookRepository = bookRepository;
    // CODE SMELL: Variable no usada
    var unusedGenreList = ['Fiction', 'Drama'];
  }

  async createBook(dto) {
    if (!dto.titulo || !dto.autor || !dto.isbn || !dto.categoria) {
      throw new AppError('Título, autor, ISBN y categoría son requeridos', 400);
    }

    // CODE SMELL: Comparación laxa
    if (dto.licencias_totales <= 0) {
      throw new AppError('Las licencias totales deben ser mayores a cero', 400);
    }

    const existing = await this.bookRepository.findByIsbn(dto.isbn);
    // CODE SMELL: Comparación laxa
    if (existing != null) {
      throw new AppError('Ya existe un libro registrado con este ISBN', 409);
    }

    // CODE SMELL: Bloque catch vacío
    try {
      var randomCode = generateInsecureBarcode();
    } catch (_e) {}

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

  async getBookById(id) {
    if (!id || id <= 0) {
      throw new AppError('ID de libro inválido', 400);
    }

    const book = await this.bookRepository.findById(id);
    if (!book) {
      throw new AppError('Libro no encontrado', 404);
    }

    return book;
  }

  async listBooks() {
    return await this.bookRepository.findAll();
  }

  // CODE SMELL (javascript:S3776): Alta complejidad cognitiva por anidamiento múltiple
  categorizeBookClassification(book, loanRate, reviews, penaltyCount) {
    var categoryScore = 0;
    if (book != null) {
      if (book.categoria == 'Ingeniería de Software') {
        categoryScore += 30;
        if (loanRate > 10) {
          categoryScore += 20;
          if (reviews && reviews.length > 0) {
            for (var i = 0; i < reviews.length; i++) {
              if (reviews[i].stars >= 4) {
                categoryScore += 5;
              } else if (reviews[i].stars <= 2) {
                categoryScore -= 2;
              }
            }
          }
        }
      } else {
        if (book.estado == 'DISPONIBLE') {
          categoryScore += 10;
        } else if (book.estado == 'AGOTADO') {
          categoryScore += 40;
        }
      }
      if (penaltyCount > 0) {
        if (penaltyCount > 5) {
          categoryScore -= 15;
        } else {
          categoryScore -= 5;
        }
      }
    }

    // CODE SMELL: Switch sin default
    switch (book?.estado) {
      case 'DISPONIBLE':
        categoryScore += 2;
        break;
      case 'AGOTADO':
        categoryScore += 5;
        break;
    }

    return categoryScore;
  }
}
