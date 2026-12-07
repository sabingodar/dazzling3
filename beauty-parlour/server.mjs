import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const services = new Set([
  'Nail Extensions', 'Lash Extensions', 'Bridal Makeup',
  'Facials & Beauty Care', 'Hair Styling', 'Professional Training',
]);
const kathmanduDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Kathmandu', year: 'numeric', month: '2-digit', day: '2-digit',
});

const dataDirectory = resolve(process.env.DATA_DIR ?? './data');
mkdirSync(dataDirectory, { recursive: true });
const db = new DatabaseSync(resolve(dataDirectory, 'bookings.sqlite'));
db.exec(`
  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    service TEXT NOT NULL,
    date TEXT NOT NULL,
    requested_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (name, phone, service, date)
  ) STRICT
`);

if (process.argv[2] === 'bookings') {
  const bookings = db.prepare('SELECT * FROM bookings ORDER BY id DESC').all();
  console.log(JSON.stringify(bookings, null, 2));
  db.close();
} else {
  startServer();
}

function startServer() {
  const files = new Map([
    ['/', ['index.html', 'text/html; charset=utf-8']],
    ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
    ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
    ['/hero.jpg', ['hero.jpg', 'image/jpeg']],
  ]);
  for (const [route, [filename, contentType]] of files) {
    files.set(route, [readFileSync(new URL('./public/' + filename, import.meta.url)), contentType]);
  }

  const insertBooking = db.prepare(`
    INSERT INTO bookings (name, phone, service, date) VALUES (?, ?, ?, ?)
    ON CONFLICT (name, phone, service, date) DO UPDATE SET name = excluded.name
    RETURNING id
  `);

  const server = createServer(async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    const path = request.url.split('?')[0];

    if (path === '/health' && request.method === 'GET') {
      return json(response, 200, { status: 'ok' });
    }
    if (path === '/api/bookings') {
      if (request.method !== 'POST') {
        response.setHeader('Allow', 'POST');
        return json(response, 405, { error: 'Use POST to send a booking request.' });
      }
      if (request.headers['content-type']?.split(';')[0].trim() !== 'application/x-www-form-urlencoded') {
        return json(response, 415, { error: 'Please submit the appointment form.' });
      }

      try {
        const chunks = [];
        let size = 0;
        for await (const chunk of request.iterator({ destroyOnReturn: false })) {
          size += chunk.length;
          if (size > 4096) {
            response.setHeader('Connection', 'close');
            return json(response, 413, { error: 'The booking request is too long.' });
          }
          chunks.push(chunk);
        }

        const fields = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
        const name = fields.get('name')?.trim() ?? '';
        const phone = (fields.get('phone') ?? '').replace(/[ ()-]/g, '');
        const service = fields.get('service') ?? '';
        const date = fields.get('date') ?? '';

        const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
          && Number.isFinite(Date.parse(date))
          && new Date(date).toISOString().startsWith(date + 'T')
          && date >= kathmanduDate.format(new Date());

        if (!name || name.length > 80 || !/^\+?\d{7,15}$/.test(phone) || !services.has(service) || !validDate) {
          return json(response, 400, { error: 'Enter your name, a valid phone number, a service, and a date from today onward.' });
        }

        return json(response, 201, insertBooking.get(name, phone, service, date));
      } catch (error) {
        console.error('Booking request failed:', error.code ?? error.name);
        return json(response, 500, { error: 'The studio could not save your request. Please try again.' });
      }
    }

    const file = files.get(path);
    if (!file || !['GET', 'HEAD'].includes(request.method)) {
      return json(response, 404, { error: 'Page not found.' });
    }

    const [body, contentType] = file;
    response.writeHead(200, { 'Content-Type': contentType, 'Content-Length': body.length });
    response.end(request.method === 'HEAD' ? undefined : body);
  });

  const port = Number(process.env.PORT ?? 8080);
  server.listen(port, process.env.BIND_HOST ?? '127.0.0.1', () => {
    console.log('Local site: http://localhost:' + port);
  });
  const stop = () => server.close(() => db.close());
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
}

function json(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(payload));
}
