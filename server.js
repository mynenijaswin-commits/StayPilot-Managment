import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');

app.use(
  '/assets',
  express.static(path.join(__dirname, 'assets'), {
    maxAge: 0,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'no-store');
    },
  })
);

const publicFiles = [
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'sw.js',
  '404.html',
  'enhancements.css',
  'enhancements.js',
];

for (const file of publicFiles) {
  app.get(`/${file}`, (_req, res) => {
    if (file === 'sw.js' || file === 'enhancements.css' || file === 'enhancements.js' || file === '404.html') {
      res.setHeader('Cache-Control', 'no-store');
    }
    res.sendFile(path.join(__dirname, file));
  });
}

app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return next();
  }
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`StayPilot running at http://${HOST}:${PORT}`);
});
