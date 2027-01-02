// Packs the game into one HTML file that needs nothing else: script, styles, three.js, circuits, models and pictures are all inside.
//   node build.js            -> ../apex3d_proto.html  (trial build: own saves, one rival, no qualifying; not committed)
//   node build.js release    -> ../index.html         (the published game; committed)
import fs from 'node:fs';
import path from 'node:path';
import { buildSync } from 'esbuild';

const here = import.meta.dirname, release = process.argv[2] === 'release';
const read = f => fs.readFileSync(path.join(here, f), 'utf8').replace(/\r\n/g, '\n');
// everything in which the two builds differ
const MODE = release
  ? { file: '../index.html', title: 'Apex GP — Racing Sim', heading: 'Apex GP', savePrefix: 'apexgp-', rivals: 5, quali: true }
  : { file: '../apex3d_proto.html', title: 'Apex GP 3D 試作版', heading: 'Apex GP 3D', savePrefix: 'apexgp3d-', rivals: 1, quali: false };

const script = buildSync({
  absWorkingDir: here, entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2022', legalComments: 'none', write: false,
  loader: { '.png': 'dataurl' },
  define: { BUILD: JSON.stringify({ savePrefix: MODE.savePrefix, rivals: MODE.rivals, quali: MODE.quali }) },
}).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const three = JSON.parse(read('node_modules/three/package.json')).version.split('.')[1];
const NOTICE = `/* Apex GP. Generated from src-3d/ by build.js: do not edit.
   Includes three.js r${three} (c) 2010-2026 three.js authors, MIT License, https://threejs.org
   Circuit centrelines: TUMFTM racetrack-database (LGPL-3.0). Map data (c) OpenStreetMap contributors (ODbL) and Overture Maps Foundation.
   Contains modified Copernicus Sentinel-2 data. Heights: Copernicus DEM GLO-30. Details: README.md */\n`;

const slots = { TITLE: MODE.title, HEADING: MODE.heading, STYLE: read('base/style.css'), SCRIPT: NOTICE + script };
const used = new Set();
const html = read('base/template.html').replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in slots) || used.has(k)) throw Error('template slot ' + m); used.add(k); return slots[k]; });
for (const k in slots) if (!used.has(k)) throw Error('template has no slot {{' + k + '}}');
fs.writeFileSync(path.join(here, MODE.file), html);
console.log(path.basename(MODE.file), html.length);
