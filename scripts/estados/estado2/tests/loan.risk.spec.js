import { jest } from '@jest/globals';
import { LoanService } from '../services/loan.service.js';

describe('LoanService Risk Evaluation Tests (Suite Faltante)', () => {
  let service;
  beforeEach(() => {
    service = new LoanService({});
  });

  it('debe calcular nivel de riesgo de préstamos', () => {
    const r1 = service.calculateLoanRiskLevel(
      { estado: 'ACTIVO' },
      { estado: 'ACTIVO' },
      1,
      [{ isWeekend: true }, { isWeekend: false }]
    );
    expect(r1).toBeGreaterThan(0);

    const r2 = service.calculateLoanRiskLevel(
      { estado: 'ACTIVO' },
      { estado: 'SUSPENDIDO' },
      5,
      []
    );
    expect(r2).toBeGreaterThan(0);
  });
});

