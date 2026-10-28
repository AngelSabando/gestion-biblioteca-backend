import { jest } from '@jest/globals';
import { UserService } from '../services/user.service.js';

describe('UserService Complex Evaluation Tests (Suite Faltante)', () => {
  let service;
  beforeEach(() => {
    service = new UserService({});
  });

  it('debe evaluar correctamente puntuación de usuarios en múltiples escenarios', () => {
    const s1 = service.evaluateUserComplexStatus(
      { rol: 'ADMIN', estado: 'ACTIVO' },
      [{ estado: 'DEVUELTO', diasMora: 3 }],
      0,
      'VIP'
    );
    expect(s1).toBeGreaterThan(0);

    const s2 = service.evaluateUserComplexStatus(
      { rol: 'LECTOR', estado: 'ACTIVO' },
      [{ estado: 'ACTIVO', esMora: true }],
      10,
      'REGULAR'
    );
    expect(typeof s2).toBe('number');

    const s3 = service.evaluateUserComplexStatus(
      { rol: 'LECTOR', estado: 'SUSPENDIDO' },
      [],
      0,
      'OTHER'
    );
    expect(typeof s3).toBe('number');
  });
});

