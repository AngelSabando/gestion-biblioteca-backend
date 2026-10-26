import { app } from './app';
import { envConfig } from './config/env.config';

const server = app.listen(envConfig.port, () => {
  // eslint-disable-next-line no-console
  console.info(`[SERVER] Servidor de Biblioteca Digital corriendo en http://localhost:${envConfig.port}`);
  // eslint-disable-next-line no-console
  console.info(`[SERVER] Entorno: ${envConfig.nodeEnv}`);
});

export { server };
