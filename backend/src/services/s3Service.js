const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const path = require('path');
const {
  S3Client,
  HeadBucketCommand,
  CreateBucketCommand,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const config = require('../config');

const s3Client = new S3Client({
  endpoint: config.s3.endpoint,
  region: config.s3.region,
  forcePathStyle: config.s3.forcePathStyle,
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
  credentials: {
    accessKeyId: config.s3.accessKey,
    secretAccessKey: config.s3.secretKey,
  },
});

const BUCKET = config.s3.bucket;
let bucketEnsured = false;
let startupPromise = null;

function isPortOpen(host, port, timeoutMs = 400) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    const done = (ok) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

async function ensureObjectStorageRunning() {
  if (process.env.AUTO_START_S3 === 'false' || process.env.NODE_ENV === 'test') {
    return false;
  }
  if (startupPromise) return startupPromise;

  startupPromise = (async () => {
    try {
      const endpointUrl = new URL(config.s3.endpoint);
      const port = parseInt(endpointUrl.port || '8333', 10);
      const host = endpointUrl.hostname === 'localhost' ? '127.0.0.1' : endpointUrl.hostname;

      if (await isPortOpen(host, port)) return true;
      if (host !== '127.0.0.1' && host !== '::1') return false;

      const storageDir = path.resolve(__dirname, '../../../storage');
      const weedBin = path.join(storageDir, process.platform === 'win32' ? 'weed.exe' : 'weed');
      const dataDir = path.join(storageDir, 'data');
      const s3Config = path.join(storageDir, 's3.json');

      if (!fs.existsSync(weedBin)) return false;

      fs.mkdirSync(dataDir, { recursive: true });
      console.log('[S3 Service] SeaweedFS S3 not running on port ' + port + '. Auto-starting...');

      const child = spawn(
        weedBin,
        ['server', `-dir=${dataDir}`, '-s3', `-s3.port=${port}`, `-s3.config=${s3Config}`, '-ip=127.0.0.1'],
        { cwd: storageDir, detached: true, stdio: 'ignore', windowsHide: true }
      );
      child.unref();

      const deadline = Date.now() + 10000;
      while (Date.now() < deadline) {
        if (await isPortOpen('127.0.0.1', port, 300)) {
          console.log('[S3 Service] SeaweedFS S3 auto-started on http://127.0.0.1:' + port);
          return true;
        }
        await new Promise((r) => setTimeout(r, 350));
      }
      console.warn('[S3 Service] SeaweedFS S3 startup timed out; uploads may retry shortly.');
      return false;
    } catch (err) {
      console.warn('[S3 Service] Auto-start warning:', err.message);
      return false;
    } finally {
      startupPromise = null;
    }
  })();

  return startupPromise;
}

async function withAutoStartRetry(fn) {
  try {
    return await fn();
  } catch (err) {
    const isConnRefused =
      err?.code === 'ECONNREFUSED' ||
      (Array.isArray(err?.errors) && err.errors.some((e) => e?.code === 'ECONNREFUSED'));
    if (isConnRefused && (await ensureObjectStorageRunning())) {
      return await fn();
    }
    throw err;
  }
}

async function ensureBucket() {
  if (bucketEnsured) return;
  await ensureObjectStorageRunning();
  await withAutoStartRetry(async () => {
    try {
      await s3Client.send(new HeadBucketCommand({ Bucket: BUCKET }));
      bucketEnsured = true;
    } catch (err) {
      const status = err.$metadata && err.$metadata.httpStatusCode;
      if (status === 404 || err.name === 'NotFound' || err.name === 'NoSuchBucket') {
        await s3Client.send(new CreateBucketCommand({ Bucket: BUCKET }));
        bucketEnsured = true;
      } else {
        throw err;
      }
    }
  });
}

async function createPresignedUploadUrl(key, contentType, expiresIn = 300) {
  await ensureBucket();
  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: contentType,
  });
  return getSignedUrl(s3Client, command, { expiresIn });
}

async function createPresignedDownloadUrl(key, expiresIn = 300) {
  await ensureBucket();
  const command = new GetObjectCommand({
    Bucket: BUCKET,
    Key: key,
  });
  return getSignedUrl(s3Client, command, { expiresIn });
}

async function uploadBuffer(key, buffer, contentType) {
  await ensureBucket();
  await withAutoStartRetry(() =>
    s3Client.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: buffer,
        ContentType: contentType,
      })
    )
  );
  return { bucket: BUCKET, key };
}

async function getObjectBuffer(key) {
  const response = await withAutoStartRetry(() =>
    s3Client.send(
      new GetObjectCommand({
        Bucket: BUCKET,
        Key: key,
      })
    )
  );
  const chunks = [];
  for await (const chunk of response.Body) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function deleteObject(key) {
  try {
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: BUCKET,
        Key: key,
      })
    );
  } catch (err) {
    console.warn('[S3 Service] Delete object warning:', err.message);
  }
}

module.exports = {
  BUCKET,
  s3Client,
  ensureObjectStorageRunning,
  ensureBucket,
  createPresignedUploadUrl,
  createPresignedDownloadUrl,
  uploadBuffer,
  getObjectBuffer,
  deleteObject,
};
