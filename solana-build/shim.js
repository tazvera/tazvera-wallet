// The browser has no Node globals. Give the libraries the two they expect before anything else runs.
import { Buffer as NodeBuffer } from 'buffer';
if (typeof globalThis.Buffer === 'undefined') globalThis.Buffer = NodeBuffer;
if (typeof globalThis.process === 'undefined') {
  globalThis.process = { env: {}, browser: true, version: '', versions: {}, platform: 'browser', nextTick: (f, ...a) => setTimeout(() => f(...a), 0) };
}
