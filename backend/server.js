const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from backend/.env regardless of process CWD.
dotenv.config({ path: path.join(__dirname, '.env') });

const app = require('./src/app');
const { ping } = require('./src/config/db');

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await ping();
    console.log('Database connected.');
  } catch (err) {
    console.error('Database connection failed:', err.message);
    console.error('Server will still start so you can fix .env and retry.');
  }

  app.listen(PORT, () => {
    console.log(`S3 Publications API listening on port ${PORT}`);
  });
}

start();
