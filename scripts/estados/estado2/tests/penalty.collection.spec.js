import { jest } from '@jest/globals';
import { PenaltyService } from '../services/penalty.service.js';

describe('PenaltyService Collection Tests (Suite Faltante)', () => {
  let service;
  beforeEach(() => {
    service = new PenaltyService({});
  });

  it('debe determinar prioridad de cobranza de multas', () => {
    const p1 = service.determineDebtCollectionProcess(
      { estado_pago: 'PENDIENTE', monto: 100 },
      { unpaidCount: 4 },
      false,
      false
    );
    expect(p1).toBeGreaterThan(0);

    const p2 = service.determineDebtCollectionProcess(
      { estado_pago: 'CONDONADO', monto: 20 },
      {},
      true,
      true
    );
    expect(p2).toBe(0);
  });
});

