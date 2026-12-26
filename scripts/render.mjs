// node render.mjs clip.html <outdir> [--at 0,1.2,3.5] [--workers 3] [--check]
// Captures the clip as sub-frames f_FFFF_KK.jpg. --at takes seconds, for quick looks. --check only runs the checks.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const a = process.argv.slice(2), opt = k => { const i = a.indexOf('--' + k); return i < 0 ? undefined : a[i + 1] }, [html, out] = a;
if (!html || (!out && !a.includes('--check'))) { console.error('usage: node render.mjs clip.html <outdir> [--at 0,1.2] [--workers 3] [--check]'); process.exit(2) }
if (typeof WebSocket === 'undefined') { console.error('Needs Node 22 or newer.'); process.exit(2) }
const env = process.env, exe = [env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', (env.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(p => p && fs.existsSync(p));
if (!exe) { console.error('Chrome not found. Set CHROME to its path.'); process.exit(2) }
const sleep = ms => new Promise(r => setTimeout(r, ms)), kids = [];
async function open() {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'clip-')), c = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--allow-file-access-from-files', '--hide-scrollbars', '--no-first-run', '--force-color-profile=srgb', 'about:blank'], { stdio: 'ignore' });
  const k = { c, prof }; kids.push(k); let port, u; for (let i = 0; i < 100 && !u; i++) { await sleep(150); try { port ||= fs.readFileSync(prof + '/DevToolsActivePort', 'utf8').split('\n')[0]; u = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page')?.webSocketDebuggerUrl } catch { } }
  if (!u) throw new Error('Chrome did not start');
  const ws = new WebSocket(u), wait = {}; await new Promise(r => ws.onopen = r); let id = 0; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { wait[m.id](m); delete wait[m.id] } };
  const send = k.send = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })) });
  const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }), e = r.result?.exceptionDetails; if (e || r.error) throw new Error(e?.exception?.description || e?.text || r.error.message); return r.result.result.value };
  await send('Page.enable'); await send('Page.navigate', { url: pathToFileURL(path.resolve(html)).href + '#render' });
  for (let i = 0; ; i++) { if (await ev('!!window.__clip')) break; if (i > 60) throw new Error('The page never called Motion.clip(). Open it in a browser and look at the console.'); await sleep(100) }
  let info = await ev('__clip.ready'); await send('Emulation.setDeviceMetricsOverride', { width: info.size[0], height: info.size[1], deviceScaleFactor: info.out[0] / info.size[0], mobile: false }); info = await ev('__clip.ready');
  return { ev, send, info };
}
async function close() { for (const k of kids) { await Promise.race([k.send?.('Browser.close'), sleep(800)]).catch(() => { }); k.c.kill(); } await sleep(300); for (const k of kids) try { fs.rmSync(k.prof, { recursive: true, force: true, maxRetries: 3 }) } catch { } }
let code = 0;
try {
  const first = await open(), { info } = first, warn = await first.ev('__clip.check()');
  console.log(warn.length ? 'CHECK\n- ' + warn.join('\n- ') : 'CHECK ok'); if (a.includes('--check')) throw 0;
  const list = opt('at') ? opt('at').split(',').map(s => Math.round(s * info.fps) % info.frames) : [...Array(info.frames).keys()], n = Math.min(+(opt('workers') || 3), Math.ceil(list.length / 4));
  fs.mkdirSync(out, { recursive: true }); for (const f of fs.readdirSync(out)) if (/^f_\d{5}_\d\d\.jpg$/.test(f)) fs.unlinkSync(path.join(out, f));
  fs.writeFileSync(path.join(out, 'clip.json'), JSON.stringify(info));
  const pages = [first, ...await Promise.all([...Array(Math.max(0, n - 1))].map(open))], t0 = Date.now(); let next = 0, shots = 0;
  await Promise.all(pages.map(async p => { while (next < list.length) { const i = list[next++], k = await p.ev(`__clip.frame(${i})`); for (let q = 0; q < k; q++) { await p.ev(`__clip.sub(${i},${q},${k})`); const r = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: k > 1 ? 93 : 97 }); if (!r.result) throw new Error(r.error?.message || 'capture failed'); fs.writeFileSync(path.join(out, `f_${String(i).padStart(5, '0')}_${String(q).padStart(2, '0')}.jpg`), Buffer.from(r.result.data, 'base64')); shots++ } if (i && i % 150 === 0) console.log(`${i}/${list.length} frames, ${((Date.now() - t0) / 1000).toFixed(0)}s`) } }));
  console.log(`done: ${list.length} frames, ${shots} captures, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
} catch (e) { if (e !== 0) { console.error(String(e.message || e)); code = 1 } }
await close(); process.exit(code);
