const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const DATA = path.join(__dirname, 'data');
const MENU = path.join(__dirname, 'menu.json');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json' };

const orders = [];

const server = http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];
  const file = urlPath === '/menu.json' ? MENU
    : path.join(PUBLIC, urlPath === '/' ? 'table.html' : urlPath);
  if (file !== MENU && !file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });
const send = (ws, msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };
const broadcast = msg => wss.clients.forEach(ws => send(ws, msg));

wss.on('connection', ws => {
  send(ws, { type: 'snapshot', orders });

  ws.on('message', raw => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }

    if (m.type === 'order') {
      const o = m.order;
      if (!orders.find(x => x.orderId === o.orderId)) {
        orders.push(o);
        broadcast({ type: 'order', order: o });
      }
      send(ws, { type: 'ack', orderId: o.orderId });
    }

    if (m.type === 'status') {
      const o = orders.find(x => x.orderId === m.orderId);
      if (o) {
        o.status = m.status;
        broadcast({ type: 'status', orderId: o.orderId, table: o.table, status: o.status });
      }
    }

    if (m.type === 'closing') {
      fs.mkdirSync(DATA, { recursive: true });
      const day = new Date().toISOString().slice(0, 10);
      fs.writeFileSync(path.join(DATA, `closing-${day}.json`),
        JSON.stringify({ savedAt: new Date().toISOString(), ...m.report }, null, 2));
      send(ws, { type: 'closed', day });
    }
  });
});

server.listen(PORT, () => console.log(`Table Talk running at http://localhost:${PORT}`));
