export type LoanStatus = 'ACTIVO' | 'DEVUELTO' | 'VENCIDO';

export interface ILoan {
  id_prestamo?: number;
  id_usuario: number;
  id_libro: number;
  fecha_prestamo?: Date;
  fecha_devolucion_prevista: string;
  fecha_devolucion_real?: string | null;
  estado: LoanStatus;
}
