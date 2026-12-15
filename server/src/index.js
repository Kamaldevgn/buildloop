import './config/env.js';
import { app } from './app.js';
import { connectDatabase } from './db/connect.js';

const port = Number(process.env.PORT) || 4000;

async function startServer() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
    throw new Error('Set JWT_SECRET to at least 24 characters in the root .env file.');
  }

  await connectDatabase();
  app.listen(port, () => console.log(`Buildloop API listening on http://localhost:${port}`));
}

startServer().catch((error) => {
  console.error('Could not start Buildloop API:', error.message);
  process.exit(1);
});
