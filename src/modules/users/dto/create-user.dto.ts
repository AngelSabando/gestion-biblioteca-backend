import { UserRole } from '../models/user.interface';

export interface ICreateUserDto {
  nombre: string;
  correo: string;
  contrasena: string;
  rol?: UserRole;
}

export interface IUserResponseDto {
  id_usuario: number;
  nombre: string;
  correo: string;
  rol: UserRole;
  estado: string;
  fecha_registro?: Date;
}
