// Copies ../web into ./web so the desktop app bundles the same files as the website.
const fs = require('fs'), path = require('path');
const from = path.join(__dirname, '..', 'web'), to = path.join(__dirname, 'web');
fs.rmSync(to, { recursive: true, force: true });
fs.cpSync(from, to, { recursive: true });
console.log('web copied to desktop/web');
