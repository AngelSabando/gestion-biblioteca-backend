export type PaymentStatus = 'PENDIENTE' | 'PAGADO' | 'CONDONADO';

export interface IPenalty {
  id_penalizacion?: number;
  id_prestamo: number;
  motivo: string;
  monto: number;
  fecha_penalizacion: string;
  estado_pago: PaymentStatus;
}
