const fs = require('node:fs');
const path = require('node:path');
const raiz = path.join(__dirname, '..');
const destino = path.join(raiz, 'public', 'vendor');
fs.mkdirSync(destino, { recursive: true });
fs.copyFileSync(path.join(raiz, 'node_modules', 'socket.io-client', 'dist', 'socket.io.min.js'), path.join(destino, 'socket.io.min.js'));
