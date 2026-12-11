const http = require('node:http');
const fs = require('node:fs');
const [port, metadataPath, zipPath] = process.argv.slice(2);
http.createServer((req, res) => {
  if (req.url.startsWith('/latest.json')) {
    res.setHeader('Content-Type', 'application/json');
    res.end(fs.readFileSync(metadataPath));
  } else if (req.url === '/release.zip') {
    setTimeout(() => { res.setHeader('Content-Type', 'application/zip'); res.end(fs.readFileSync(zipPath)); }, 3000);
  } else { res.writeHead(404).end(); }
}).listen(Number(port), '127.0.0.1');
