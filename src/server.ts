import { DatabaseSync } from 'node:sqlite';
import { createApp } from './app.ts';
import { loadConfig, requireEnv } from './config.ts';

const config = loadConfig();
const port = Number(requireEnv('PORT'));
const db = new DatabaseSync(requireEnv('DB_PATH'));

createApp(config, db).listen(port, (error) => {
  if (error) throw error;
  console.log(`${config.companyName} is running at ${config.baseUrl} (port ${port})`);
});
