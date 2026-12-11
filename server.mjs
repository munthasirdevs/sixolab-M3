import { createServer } from 'node:http';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { createReadStream, mkdirSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { assessWorkflow, calculateScenario, CONSENT_VERSION, normalizeScenario } from './src/model.mjs';
import { moduleById, moduleList } from './src/catalog.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT ?? 4173);
const host = process.env.SIXOLAB_HOST ?? '127.0.0.1';
const primaryRoutes = ['', 'build', 'discover', 'capabilities', 'company', 'ecosystem', 'work', 'work/famewoven', 'connect', 'privacy', 'staff'];
const routes = new Set([...primaryRoutes, ...moduleList.map(({ id }) => 'capabilities/' + id)]);
const clientModules = new Set(['main', 'ui', 'paths', 'model', 'lab', 'catalog', 'catalog-ui', 'builder', 'discovery', 'inquiry', 'staff']);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const leadTypes = ['project', 'workflow', 'founder', 'partnership'];
const stages = ['New', 'Reviewing', 'Discovery Scheduled', 'Qualified', 'Proposal', 'Won', 'Lost', 'Nurture'];
const adminToken = process.env.SIXOLAB_ADMIN_TOKEN?.trim();
const dbFile = process.env.SIXOLAB_LEADS_DB;
const sessions = new Map();
let db;

function ensureDatabase() {
  if (db || !dbFile) return db;
  if (dbFile !== ':memory:') mkdirSync(dirname(resolve(dbFile)), { recursive: true, mode: 0o700 });
  db = new DatabaseSync(dbFile);
  db.exec(`PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY, created_at TEXT NOT NULL, stage TEXT NOT NULL, payload TEXT NOT NULL,
    owner TEXT NOT NULL DEFAULT '', next_action TEXT NOT NULL DEFAULT '', due TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, lead_id TEXT NOT NULL REFERENCES leads(id), created_at TEXT NOT NULL, body TEXT NOT NULL);`);
  return db;
}

function cleanText(v, limit) { return typeof v === 'string' ? v.trim().slice(0, limit) : ''; }
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const known = (id) => typeof id === 'string' && Object.hasOwn(moduleById, id);

function approvedImage(value) {
  if (!value) return null;
  if (/^\/assets\/[\w.-]+\.(png|jpe?g|webp)$/i.test(value)) {
    return statSync(join(root, value), { throwIfNoEntry: false })?.isFile() ? value : null;
  }
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
function approvedBooking(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && ['calendly.com', 'www.calendly.com'].includes(url.hostname) && /^\/[\w-]+\/[\w-]+\/?$/.test(url.pathname) ? url.origin + url.pathname : null;
  } catch { return null; }
}
const config = {
  serverAvailable: true,
  booking: approvedBooking(process.env.SIXOLAB_CALENDLY_URL),
  portrait: approvedImage(process.env.SIXOLAB_FOUNDER_IMAGE),
  desktop: approvedImage(process.env.SIXOLAB_WORK_DESKTOP),
  mobile: approvedImage(process.env.SIXOLAB_WORK_MOBILE),
};

function headers(response) {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
}
function json(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(value));
}
function failure(status, message) { return Object.assign(new Error(message), { status }); }
function body(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') throw failure(415, 'Send JSON data.');
  return (async () => {
    const pieces = [];
    let total = 0;
    for await (const data of request.iterator({ destroyOnReturn: false })) {
      total += data.length;
      if (total > 60000) {
        request.resume();
        throw failure(413, 'The inquiry is too large.');
      }
      pieces.push(data);
    }
    try {
      const payload = JSON.parse(Buffer.concat(pieces).toString('utf8'));
      if (!object(payload)) throw new Error();
      return payload;
    } catch { throw failure(400, 'The request contains invalid data.'); }
  })();
}
function throttle(request) {
  const now = Date.now();
  for (const [ip, entry] of sessions) if (now - entry.time > 600000) sessions.delete(ip);
  const ip = request.socket.remoteAddress;
  const entry = sessions.get(ip) ?? { time: now, attempts: 0 };
  entry.attempts++;
  sessions.set(ip, entry);
  if (entry.attempts > 10) throw failure(429, 'Too many attempts. Try again in a few minutes.');
}
function isAuthorized(request) {
  if (!adminToken || !request.headers.authorization) return false;
  const hash = (text) => createHash('sha256').update(text).digest();
  return timingSafeEqual(hash(request.headers.authorization), hash('Bearer ' + adminToken));
}

function cleanContext(context) {
  if (!object(context)) return {};
  const safe = {};
  if (object(context.assessment)) safe.assessment = assessWorkflow(context.assessment);
  if (object(context.scenario)) safe.scenario = { version: 1, ...calculateScenario(context.scenario) };
  if (object(context.module) && known(context.module.id)) safe.module = { id: context.module.id };
  const graph = context.blueprint;
  if (object(graph) && graph.version === 1) {
    const fields = ['business', 'stage', 'team', 'objectives', 'systems', 'kpi', 'target', 'notes'];
    const nodes = (Array.isArray(graph.nodes) ? graph.nodes : []).filter((node) => object(node) && known(node.id)).slice(0, 12).map(({ id, notes, x, y }) => ({ id, notes: cleanText(notes, 900), x: Number.isFinite(x) ? x : 0, y: Number.isFinite(y) ? y : 0 }));
    const ids = new Set(nodes.map(({ id }) => id));
    const edges = (Array.isArray(graph.edges) ? graph.edges : []).filter((edge) => object(edge) && ids.has(edge.from) && ids.has(edge.to) && edge.from !== edge.to).slice(0, 132).map(({ from, to, status }) => ({ from, to, status: status === 'confirmed' && moduleById[to].dependencies.includes(from) ? status : 'unverified' }));
    safe.blueprint = {
      version: 1, nodes, edges, context: Object.fromEntries(fields.map((key) => [key, cleanText(graph.context?.[key], 900)])),
      questions: Array.isArray(graph.questions) ? graph.questions.slice(0, 150).map((question) => cleanText(question, 240)) : [],
      scenario: graph.includeScenario && object(graph.scenario) ? normalizeScenario(graph.scenario) : null,
    };
  }
  return safe;
}

function storeLead(data) {
  const name = cleanText(data.name, 100), email = cleanText(data.email, 180);
  const organization = cleanText(data.organization, 120), message = cleanText(data.message, 3000);
  if (data.website || !name || !organization || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !leadTypes.includes(data.type)) throw failure(400, 'Check your name, organization, email, conversation type, and message.');
  if (data.consent !== true || data.consentVersion !== CONSENT_VERSION) throw failure(400, 'Consent is required before an inquiry can be sent.');
  const lead = { type: data.type, name, email, organization, message, role: cleanText(data.role, 100), consent: true, consentVersion: CONSENT_VERSION, source: cleanText(data.source, 150), context: cleanContext(data.context) };
  const now = new Date().toISOString();
  const requestId = cleanText(data.requestId, 60);
  if (requestId && !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(requestId)) throw failure(400, 'The inquiry reference is invalid.');
  const id = requestId || randomUUID();
  const database = ensureDatabase();
  const payload = JSON.stringify(lead);
  const existing = database.prepare('SELECT payload FROM leads WHERE id=?').get(id);
  if (existing) {
    if (existing.payload !== payload) throw failure(409, 'This reference already belongs to another inquiry.');
    return id;
  }
  database.prepare('INSERT INTO leads(id, created_at, stage, payload) VALUES (?, ?, ?, ?)').run(id, now, stages[0], payload);
  return id;
}

function staffLead(row, includeContext = true) {
  const payload = JSON.parse(row.payload);
  return { id: row.id, date: row.created_at, stage: row.stage, owner: row.owner, nextAction: row.next_action, due: row.due, ...(includeContext ? payload : { name: payload.name, organization: payload.organization, type: payload.type }) };
}

async function api(request, response, pathname) {
  if (pathname === '/api/config' && request.method === 'GET') return json(response, 200, config);
  if (pathname === '/api/discovery/assess' && request.method === 'POST') {
    throttle(request);
    return json(response, 200, assessWorkflow(await body(request)));
  }
  if (pathname === '/api/discovery/leads' && request.method === 'POST') {
    if (!dbFile) throw failure(503, 'Online submission is unavailable. Download your draft or contact SIXOLAB on LinkedIn.');
    throttle(request);
    return json(response, 201, { reference: storeLead(await body(request)) });
  }
  const staff = /^\/api\/admin\/leads(?:\/([\da-f-]{36})(\/notes)?)?$/.exec(pathname);
  if (staff) {
    if (!isAuthorized(request)) throw failure(401, 'Staff authorization required.');
    const database = ensureDatabase();
    if (!database) throw failure(503, 'Lead storage is unavailable.');
    if (!staff[1] && request.method === 'GET') {
      return json(response, 200, { stages, leads: database.prepare('SELECT * FROM leads ORDER BY created_at DESC LIMIT 200').all().map((row) => staffLead(row, false)) });
    }
    if (!staff[1]) throw failure(405, 'Method unavailable.');
    const row = database.prepare('SELECT * FROM leads WHERE id=?').get(staff[1]);
    if (!row) throw failure(404, 'Inquiry not found.');
    if (request.method === 'PATCH' && !staff[2]) {
      const values = await body(request);
      if (!stages.includes(values.stage)) throw failure(400, 'Choose a valid inquiry stage.');
      const due = cleanText(values.due, 10);
      if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) throw failure(400, 'Choose a valid date.');
      database.prepare('UPDATE leads SET stage=?,owner=?,next_action=?,due=? WHERE id=?')
        .run(values.stage, cleanText(values.owner, 100), cleanText(values.nextAction, 300), due, row.id);
    } else if (request.method === 'POST' && staff[2]) {
      const { note } = await body(request);
      const clean = cleanText(note, 1600);
      if (!clean) throw failure(400, 'Enter a note.');
      database.prepare('INSERT INTO notes (lead_id,created_at,body) VALUES (?,?,?)').run(row.id, new Date().toISOString(), clean);
    } else if (request.method !== 'GET' || staff[2]) throw failure(405, 'Method unavailable.');
    const fresh = database.prepare('SELECT * FROM leads WHERE id=?').get(row.id);
    return json(response, 200, { lead: staffLead(fresh), notes: database.prepare('SELECT created_at AS date, body FROM notes WHERE lead_id=? ORDER BY id DESC').all(row.id) });
  }
  return json(response, 404, { error: 'Endpoint unavailable.' });
}

function serve(request, response, pathname) {
  if (!['GET', 'HEAD'].includes(request.method)) throw failure(405, 'Method unavailable.');
  if (pathname === '/assets/config.json') return json(response, 200, config);
  if (pathname.endsWith('/index.html')) {
    const directory = pathname.slice(0, -'index.html'.length);
    if (routes.has(directory.slice(1, -1))) {
      response.writeHead(308, { Location: directory + new URL(request.url, 'http://localhost').search });
      return response.end();
    }
  }
  const route = pathname.replace(/^\/|\/$/g, '');
  let file;
  if (routes.has(route)) {
    if (!pathname.endsWith('/')) {
      response.writeHead(308, { Location: pathname + '/' + new URL(request.url, 'http://localhost').search });
      return response.end();
    }
    file = join(root, route, 'index.html');
  } else if (/^\/assets\/[\w./-]+$/.test(pathname) && !pathname.split('/').includes('..')) {
    const candidate = resolve(root, '.' + pathname);
    if (candidate.startsWith(join(root, 'assets') + sep) && Object.hasOwn(types, extname(candidate)) && extname(candidate) !== '.html') file = candidate;
  } else if (/^\/src\/[\w-]+\.mjs$/.test(pathname) && clientModules.has(pathname.slice(5, -4))) {
    file = join(root, 'src', pathname.slice(5));
  }
  const stat = file && statSync(file, { throwIfNoEntry: false });
  if (!stat?.isFile()) {
    response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    return response.end('<!doctype html><html lang="en"><meta charset="utf-8"><title>Page unavailable | SIXOLAB</title><h1>Page unavailable</h1><p><a href="/">Return to the SIXOLAB homepage</a></p></html>');
  }
  response.writeHead(200, { 'Content-Type': types[extname(file)], 'Content-Length': stat.size });
  if (request.method === 'HEAD') return response.end();
  createReadStream(file).pipe(response);
}

const server = createServer(async (request, response) => {
  headers(response);
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname.startsWith('/api/')) await api(request, response, pathname);
    else serve(request, response, pathname);
  } catch (error) {
    const status = error instanceof URIError ? 400 : error.status;
    if (!response.headersSent) json(response, status ?? 500, { error: status ? (error instanceof URIError ? 'Invalid URL.' : error.message) : 'The request could not be completed.' });
    if (!status) console.error(error.code ?? error.name);
  }
});
server.listen(port, host, () => console.log('SIXOLAB running at http://' + host + ':' + server.address().port));
