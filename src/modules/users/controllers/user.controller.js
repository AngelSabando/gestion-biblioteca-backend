export class UserController {
  constructor(userService) {
    this.userService = userService;
  }

  register = async (req, res, next) => {
    try {
      const created = await this.userService.register(req.body);
      res.status(201).json({
        status: 'success',
        data: created
      });
    } catch (error) {
      next(error);
    }
  };

  getProfile = async (req, res, next) => {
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

  listAll = async (_req, res, next) => {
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

  deactivate = async (req, res, next) => {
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
