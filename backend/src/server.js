const config = require('./config');
const app = require('./app');
const { initDatabase } = require('./initDb');
const { ensureObjectStorageRunning } = require('./services/s3Service');
const { warmupPaddleWorker } = require('./services/ocrService');

app.listen(config.port, async () => {
  console.log(`Sahajjo API listening on port ${config.port}`);
  await initDatabase();
  await ensureObjectStorageRunning();
  warmupPaddleWorker();
});
