// MELTCHAIN hand-in entrypoint.
//
// What this program does, in plain order:
//   1. work out where the finished bundle has to land,
//   2. mirror the playable game and its screenshots into that place,
//   3. ask the vendored make.fun library to describe the bundle,
//   4. drop that description next to the bundle as dossier.json.
//
// Everything here is Node's standard library plus the one vendored
// helper, so a plain `node main.ts` on Node 22 is all it takes. The
// file deliberately sticks to syntax plain Node can parse directly.

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier, DOSSIER_SCHEMA } from './vendor/makefun-game.ts';

// The folder this file lives in is the source bundle: game/ and
// screenshots/ sit beside it, no matter where node was launched from.
const bundleRoot = dirname(fileURLToPath(import.meta.url));

// The three renders the judges expect to find, in play order.
const expectedShots = ['1-start.jpg', '2-play.jpg', '3-end.jpg'];

// Limits handed to buildDossier. They mirror the bounty's gate values:
// a generous text budget for the source listing, room for the three
// screenshots, and file/size ceilings the game tree stays well under.
const dossierLimits = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// Double-check a finished copy before it gets described: the entry
// page must have survived the trip and every expected screenshot must
// be sitting in the output, not just in the source bundle.
function verifyCopiedBundle(outDir, shotFiles) {
  insistOn(join(outDir, 'game', 'index.html'), 'copied game entry page');
  if (shotFiles !== expectedShots.length) {
    throw new Error(
      `expected ${expectedShots.length} screenshot(s) in the output, copied ${shotFiles}`,
    );
  }
  for (const shot of expectedShots) {
    insistOn(join(outDir, 'screenshots', shot), `copied screenshot ${shot}`);
  }
}

// Where the bundle goes: the grader mounts /output, while a local run
// points MAKEFUN_OUTPUT_DIR at a scratch folder instead.
function pickOutputDir() {
  const fromEnv = (process.env.MAKEFUN_OUTPUT_DIR || '').trim();
  return fromEnv ? fromEnv : '/output';
}

// Fail loudly and early when a path the bundle cannot do without is
// absent, rather than producing a half-copied output folder.
function insistOn(path, what) {
  if (!existsSync(path)) {
    throw new Error(`missing ${what}: ${path}`);
  }
}

// Copy one directory tree into another, file by file, keeping the
// relative layout intact. Returns how many files were carried over so
// the final summary can say something verifiable about the copy.
function mirrorTree(fromDir, toDir) {
  mkdirSync(toDir, { recursive: true });
  let carried = 0;
  const pending = [fromDir];
  while (pending.length > 0) {
    const current = pending.pop();
    const names = readdirSync(current).sort();
    for (const name of names) {
      const sourcePath = join(current, name);
      const targetPath = join(toDir, relative(fromDir, sourcePath));
      if (statSync(sourcePath).isDirectory()) {
        mkdirSync(targetPath, { recursive: true });
        pending.push(sourcePath);
      } else {
        copyFileSync(sourcePath, targetPath);
        carried += 1;
      }
    }
  }
  return carried;
}

function assembleBundle() {
  const outDir = pickOutputDir();
  mkdirSync(outDir, { recursive: true });

  // The game is useless without its entry page, and the dossier is
  // meaningless without the screenshots, so check both up front.
  insistOn(join(bundleRoot, 'game', 'index.html'), 'game entry page');
  for (const shot of expectedShots) {
    insistOn(join(bundleRoot, 'screenshots', shot), `screenshot ${shot}`);
  }

  const gameFiles = mirrorTree(join(bundleRoot, 'game'), join(outDir, 'game'));
  const shotFiles = mirrorTree(
    join(bundleRoot, 'screenshots'),
    join(outDir, 'screenshots'),
  );

  verifyCopiedBundle(outDir, shotFiles);

  // Describe the copies that were just written — not the originals —
  // so dossier.json provably matches what was actually handed in.
  const dossierBytes = buildDossier(outDir, dossierLimits);
  const dossierPath = join(outDir, 'dossier.json');
  writeFileSync(dossierPath, dossierBytes);

  console.log(
    `bundled ${gameFiles} game file(s) and ${shotFiles} screenshot(s) ` +
      `into ${outDir}; wrote ${DOSSIER_SCHEMA} dossier ` +
      `(${dossierBytes.length} bytes) to ${dossierPath}`,
  );
}

assembleBundle();
