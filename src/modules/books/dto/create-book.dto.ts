export interface ICreateBookDto {
  titulo: string;
  autor: string;
  isbn: string;
  categoria: string;
  descripcion?: string;
  archivo_url?: string;
  licencias_totales: number;
}
