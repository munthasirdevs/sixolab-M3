import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const dependencyRoot = process.env.SIXOLAB_DEPENDENCY_ROOT;
const root = process.cwd();
const base = dependencyRoot ? resolve(dependencyRoot) : root;
const require = createRequire(resolve(base, 'package.json'));
const tailwind = require('@tailwindcss/node');
const source = '@import "tailwindcss" source(none);';
const scan = (folder, suffix) => readdirSync(folder, { recursive: true, withFileTypes: true })
  .filter((item) => item.isFile() && item.name.endsWith(suffix))
  .map((item) => readFileSync(resolve(item.parentPath, item.name), 'utf8')).join('\n');
const html = scan('src', '.mjs') + readFileSync('index.html', 'utf8');
const classes = [...html.matchAll(/(?:class=|className\s*=\s*)["']([^"'\r\n]*)["']/g)];
const tokens = [...new Set(classes.flatMap(([, value]) => value.split(/\s+/)))];
const compiler = await tailwind.compile(source, { base, onDependency: () => {} });
writeFileSync('assets/tailwind.css', compiler.build(tokens));
console.log('Compiled Tailwind CSS.');
