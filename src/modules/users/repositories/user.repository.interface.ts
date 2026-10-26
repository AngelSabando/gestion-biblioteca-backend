import { IUser } from '../models/user.interface';

export interface IUserRepository {
  create(user: Omit<IUser, 'id_usuario' | 'fecha_registro'>): Promise<IUser>;
  findByEmail(correo: string): Promise<IUser | null>;
  findById(id: number): Promise<IUser | null>;
  findAll(): Promise<IUser[]>;
  updateStatus(id: number, status: IUser['estado']): Promise<boolean>;
}
