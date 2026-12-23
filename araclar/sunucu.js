// Yerel önizleme: npm run baslat
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const KOK = path.join(__dirname, '..', 'site');
const TUR = {
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  json: 'application/json',
  png: 'image/png',
  webmanifest: 'application/manifest+json',
};
const sunucu = () =>
  http.createServer((istek, yanit) => {
    const ad = decodeURIComponent(new URL(istek.url, 'http://x').pathname);
    const dosya = path.join(KOK, ad.endsWith('/') ? ad + 'index.html' : ad);
    if (!dosya.startsWith(KOK) || !fs.existsSync(dosya)) {
      yanit.statusCode = 404;
      return yanit.end('Bulunamadı');
    }
    yanit.setHeader('content-type', (TUR[path.extname(dosya).slice(1)] || 'application/octet-stream') + ';charset=utf-8');
    yanit.setHeader('cache-control', 'no-store');
    yanit.end(fs.readFileSync(dosya));
  });
module.exports = sunucu;
if (require.main === module) {
  const port = process.env.PORT || 5173;
  sunucu().listen(port, '127.0.0.1', () => console.log(`Site hazır: http://localhost:${port}`));
}
