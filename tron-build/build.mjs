// btc-build/build.mjs: bundles entry.js into one browser file. The secp256k1 wasm is inlined
// (base64) so the bundle needs no extra files and no Node globals.
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const inlineWasm = {
  name: 'inline-secp256k1-wasm',
  setup(build) {
    build.onLoad({ filter: /secp256k1\.wasm$/ }, (args) => {
      const bytes = fs.readFileSync(args.path);
      const names = WebAssembly.Module.exports(new WebAssembly.Module(bytes)).map((e) => e.name);
      const lines = [
        'import * as rand from "./rand.js";',
        `const bin = Uint8Array.from(atob(${JSON.stringify(bytes.toString('base64'))}), (c) => c.charCodeAt(0));`,
        'const inst = new WebAssembly.Instance(new WebAssembly.Module(bin), { "./rand.js": rand });',
        'const e = inst.exports;',
        ...names.map((n) => `export const ${n} = e.${n};`),
      ];
      return { contents: lines.join('\n'), loader: 'js', resolveDir: path.dirname(args.path) };
    });
  },
};

await esbuild.build({
  entryPoints: ['entry.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  platform: 'browser',
  target: 'es2020',
  outfile: 'tazvera-tron.js',
  plugins: [inlineWasm],
});
console.log('built tazvera-tron.js', fs.statSync('tazvera-tron.js').size, 'bytes');
