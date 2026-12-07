// Bundles src/ + three.js into ONE self-contained index.html (open it by double-click).
import { build } from 'esbuild';
import fs from 'fs';
const res = await build({ entryPoints: ['src/main.js'], bundle: true, minify: !process.env.DEBUG, format: 'iife', write: false, target: 'es2020', logLevel: 'warning' });
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const tpl = fs.readFileSync('template.html', 'utf8');
const html = tpl.replace('/*SCRIPT*/', () => js);
fs.writeFileSync('index.html', html);
console.log('built index.html', (html.length / 1024).toFixed(0) + ' KB');
