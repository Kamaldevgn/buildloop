import dotenv from 'dotenv';

// The root .env file stays out of Git and can hold your Atlas connection string.
dotenv.config({ path: new URL('../../../.env', import.meta.url) });
