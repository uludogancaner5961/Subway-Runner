// Üretim sunucusu: `npm start` (build + Express). Geliştirme için `npm run dev` kullanın.
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(__dirname, 'dist');
if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/ bulunamadı. Önce "npm run build" çalıştırın.');
  process.exit(1);
}
const app = express();
app.use(express.static(dist, { maxAge: '1h' }));
app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => console.log(`Subway Runner hazır: http://localhost:${PORT}`));
