export type BookStatus = 'DISPONIBLE' | 'AGOTADO' | 'DESCATALOGADO';

export interface IBook {
  id_libro?: number;
  titulo: string;
  autor: string;
  isbn: string;
  categoria: string;
  descripcion?: string;
  archivo_url?: string;
  licencias_totales: number;
  licencias_disponibles: number;
  estado: BookStatus;
  fecha_registro?: Date;
}
