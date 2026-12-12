/**
 * Makes the trailer: node trailer/render.mjs wide|tall [--look=scene,scene] [--every=8]
 * The test server has to run (npm run dev). Needs Brave or Chrome and ffmpeg.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const arg = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const kind = process.argv[2] || 'wide', [W, H] = arg('size', { wide: '1920x1080', tall: '1080x1620', square: '1080x1080' }[kind]).split('x').map(Number);
const only = arg('look')?.split(','), every = +arg('every', 1), still = arg('still'), file = arg('out', `trailer/out/trailer-${kind}.mp4`), sharp = +arg('sharp', 1.5), pictures = arg('pictures');
const BROWSER = process.env.BROWSER_PATH || '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', FFMPEG = process.env.FFMPEG || '/opt/homebrew/bin/ffmpeg';
mkdirSync('trailer/out', { recursive: true }); if (pictures) mkdirSync(pictures, { recursive: true });

const movie = pictures || still !== undefined ? null : spawn(FFMPEG, ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '60', '-i', '-', '-an', '-vf', 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '18M', '-bufsize', '30M', '-profile:v', 'high', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
const server = createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); const list = []; req.on('data', (d) => list.push(d));
  req.on('end', () => { const data = Buffer.concat(list), n = new URL(req.url, 'http://x').searchParams; const done = () => res.end('ok'); if (!data.length) return done(); if (movie) { if (movie.stdin.write(data)) done(); else movie.stdin.once('drain', done); } else { writeFileSync(still !== undefined ? file : join(pictures, `${String(n.get('n')).padStart(4, '0')}.${n.get('t')}`), data); done(); } });
}).listen(0, '127.0.0.1'); await new Promise((r) => server.on('listening', r)); const post = `http://127.0.0.1:${server.address().port}/`;

const port = 9950 + Math.floor(Math.random() * 40), b = spawn(BROWSER, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'trailer-'))}`, '--no-first-run', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-extensions', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let page; for (let i = 0; i < 80 && !page; i++) { await wait(200); try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch { /* starting */ } }
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; }); let id = 0; const open = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { open.get(d.id)?.(d); open.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') console.log('!', d.params.exceptionDetails.exception?.description); else if (d.method === 'Runtime.consoleAPICalled' && ['error', 'info'].includes(d.params.type)) console.log(...d.params.args.map((a) => a.value ?? a.description)); };
const send = (method, params = {}) => new Promise((r) => { open.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (code) => { const r = await send('Runtime.evaluate', { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };
try {
  await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:8765/?gfx=2' + arg('query', '') }); for (let i = 0; i < 150; i++) { await wait(200); if (await js('return !!window.game && !document.querySelector("#loading:not(.gone)")').catch(() => false)) break; }
  const t = Date.now(), type = still !== undefined ? 'png' : 'jpeg';
  const r = await js(`const d = await import('/trailer/film.js'); await d.setup(${W}, ${H}, ${sharp});
    return JSON.stringify(await d.roll({ only: ${JSON.stringify(only || null)}, every: ${every}, ${still !== undefined ? `stillAt: ${+still},` : ''} send: async (c, n) => { const blob = await new Promise((r) => c.toBlob(r, 'image/${type}', 0.96)); await fetch('${post}?n=' + n + '&t=${type === 'png' ? 'png' : 'jpg'}', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: blob }); } }));`);
  console.log(kind, `${W}x${H}`, r, `${((Date.now() - t) / 1000).toFixed(0)} s`);
} finally { send('Browser.close'); await wait(300); b.kill(); server.close(); if (movie) { movie.stdin.end(); await new Promise((r) => movie.on('exit', r)); } }
process.exit(0);
