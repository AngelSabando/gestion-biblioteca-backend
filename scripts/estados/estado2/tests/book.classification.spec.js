import { jest } from '@jest/globals';
import { BookService } from '../services/book.service.js';

describe('BookService Classification Tests (Suite Faltante)', () => {
  let service;
  beforeEach(() => {
    service = new BookService({});
  });

  it('debe clasificar libros por categoría y reseñas', () => {
    const s1 = service.categorizeBookClassification(
      { categoria: 'Ingeniería de Software', estado: 'DISPONIBLE' },
      15,
      [{ stars: 5 }, { stars: 1 }],
      2
    );
    expect(s1).toBeGreaterThan(0);

    const s2 = service.categorizeBookClassification(
      { categoria: 'Literatura', estado: 'AGOTADO' },
      5,
      [],
      8
    );
    expect(typeof s2).toBe('number');
  });
});

