export class UserController {
  constructor(userService) {
    this.userService = userService;
  }

  register = async (req, res, next) => {
    try {
      const user = await this.userService.register(req.body);
      res.status(201).json({ status: 'success', data: user });
    } catch (error) {
      next(error);
    }
  };

  getProfile = async (req, res, next) => {
    try {
      const user = await this.userService.getProfile(Number(req.params.id));
      res.status(200).json({ status: 'success', data: user });
    } catch (error) {
      next(error);
    }
  };

  listAll = async (_req, res, next) => {
    try {
      const users = await this.userService.listAll();
      res.status(200).json({ status: 'success', data: users });
    } catch (error) {
      next(error);
    }
  };

  deactivate = async (req, res, next) => {
    try {
      const result = await this.userService.deactivateUser(Number(req.params.id));
      res.status(200).json({
        status: 'success',
        message: 'Usuario desactivado exitosamente',
        deactivated: result
      });
    } catch (error) {
      next(error);
    }
  };
}