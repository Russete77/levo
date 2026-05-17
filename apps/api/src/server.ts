import { env } from './config/env.js';
import { createApp } from './http/app.js';

const app = createApp();
app.listen(env.PORT, () => {
  console.log(`levo-api listening on :${env.PORT}`);
});
