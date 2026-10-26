export type UserRole = 'ADMIN' | 'BIBLIOTECARIO' | 'LECTOR';
export type UserStatus = 'ACTIVO' | 'INACTIVO' | 'SUSPENDIDO';

export interface IUser {
  id_usuario?: number;
  nombre: string;
  correo: string;
  contrasena: string;
  rol: UserRole;
  estado: UserStatus;
  fecha_registro?: Date;
}
