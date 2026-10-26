import { Request, Response, NextFunction } from 'express';

import { UserService } from '../services/user.service';
import { ICreateUserDto } from '../dto/create-user.dto';

export class UserController {
  private userService: UserService;

  constructor(userService: UserService) {
    this.userService = userService;
  }

  public register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto: ICreateUserDto = req.body;
      const created = await this.userService.register(dto);
      res.status(201).json({
        status: 'success',
        data: created
      });
    } catch (error) {
      next(error);
    }
  };

  public getProfile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = Number(req.params.id);
      const profile = await this.userService.getProfile(userId);
      res.status(200).json({
        status: 'success',
        data: profile
      });
    } catch (error) {
      next(error);
    }
  };

  public listAll = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const users = await this.userService.listAll();
      res.status(200).json({
        status: 'success',
        data: users
      });
    } catch (error) {
      next(error);
    }
  };

  public deactivate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = Number(req.params.id);
      const success = await this.userService.deactivateUser(userId);
      res.status(200).json({
        status: 'success',
        message: 'Usuario desactivado exitosamente',
        deactivated: success
      });
    } catch (error) {
      next(error);
    }
  };
}
