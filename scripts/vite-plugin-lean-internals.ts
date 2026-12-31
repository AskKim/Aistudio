/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lets a packed AI Studio lean snapshot load domain, hooks, and storage files
 * from a single local npm package (`node_modules/@pedigree/lean-internals/src/`) so the dev repo
 * stays under AI Studio's 1,000-file cap while keeping every keeper-facing screen raw and live.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Opt-in Vite resolver plugin (no-op unless `node_modules/@pedigree/lean-internals/src` exists on
 * disk). Mirrors TypeScript's `rootDirs: [".", "./node_modules/@pedigree/lean-internals"]` across
 * both primary and worker builds:
 * - Relative, `@domain/*`, and `@/*` imports that miss in `<root>/src/` fall back to
 *   `<root>/node_modules/@pedigree/lean-internals/src/...`.
 * - Relative imports originating inside `node_modules/@pedigree/lean-internals/src/...` that point
 *   at files remaining in `<root>/src/` (e.g. `src/app/*`) resolve back to `<root>/src/...`.
 * - Query/hash suffixes (`?raw`, `?worker`, etc.) are preserved verbatim.
 */

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const INTERNALS_PKG_REL = path.join('node_modules', '@pedigree', 'lean-internals');
const INTERNALS_TGZ_NAME = '.ai-studio-internals.tgz';
const INTERNALS_STAMP_NAME = '.tgz-sha256';
const RESOLVE_EXTENSIONS = ['', '.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs', '.json'];

/**
 * Ensures `node_modules/@pedigree/lean-internals` matches `.ai-studio-internals.tgz` when the
 * lean archive is present, because `npm` / snapshot caches may keep a stale unpack of the same
 * `0.0.0-lean` version.
 */
function ensureFreshInternals(resolvedRoot: string, internalsRoot: string): void {
  const tgzPath = path.join(resolvedRoot, INTERNALS_TGZ_NAME);
  if (!existsSync(tgzPath)) return;

  const stampPath = path.join(internalsRoot, INTERNALS_STAMP_NAME);
  const srcDir = path.join(internalsRoot, 'src');
  const expectedHash = createHash('sha256').update(readFileSync(tgzPath)).digest('hex');

  if (existsSync(srcDir) && existsSync(stampPath)) {
    try {
      if (readFileSync(stampPath, 'utf8').trim() === expectedHash) {
        return;
      }
    } catch {
      // Proceed to refresh if the stamp cannot be read.
    }
  }

  const stagingDir = `${internalsRoot}.tmp-${process.pid}`;
  const backupDir = `${internalsRoot}.bak-${process.pid}`;
  try {
    rmSync(stagingDir, { recursive: true, force: true });
    mkdirSync(stagingDir, { recursive: true });
    execFileSync('tar', ['-xzf', tgzPath, '--strip-components=1', '-C', stagingDir], {
      stdio: 'ignore',
    });
    writeFileSync(path.join(stagingDir, INTERNALS_STAMP_NAME), `${expectedHash}\n`, 'utf8');
    rmSync(backupDir, { recursive: true, force: true });
    const hadExisting = existsSync(internalsRoot);
    if (hadExisting) {
      renameSync(internalsRoot, backupDir);
    }
    renameSync(stagingDir, internalsRoot);
    if (hadExisting) {
      rmSync(backupDir, { recursive: true, force: true });
    }
  } catch (err) {
    rmSync(stagingDir, { recursive: true, force: true });
    console.warn(`[pedigree:lean-internals] Failed to refresh ${INTERNALS_TGZ_NAME}:`, err);
  }
}

function tryResolveFile(basePath: string): string | null {
  for (const ext of RESOLVE_EXTENSIONS) {
    const candidate = basePath + ext;
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }
  for (const indexName of ['index.ts', 'index.tsx', 'index.js', 'index.mjs']) {
    const candidate = path.join(basePath, indexName);
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function splitQuery(specifier: string): { bare: string; suffix: string } {
  const idx = specifier.search(/[?#]/);
  if (idx < 0) return { bare: specifier, suffix: '' };
  return { bare: specifier.slice(0, idx), suffix: specifier.slice(idx) };
}

function isInsideDir(target: string, dir: string): boolean {
  const rel = path.relative(dir, target);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

/**
 * Resolves packed lean-snapshot internals from `node_modules/@pedigree/lean-internals/src/`
 * when that package is installed; completely inert on full checkouts.
 */
export function leanInternalsPlugin(rootDir?: string): Plugin {
  let resolvedRoot = path.resolve(rootDir ?? process.cwd());
  let internalsRoot = path.resolve(resolvedRoot, INTERNALS_PKG_REL);
  let active = existsSync(path.join(internalsRoot, 'src'));

  return {
    name: 'pedigree:lean-internals',
    enforce: 'pre',
    configResolved(config) {
      resolvedRoot = path.resolve(rootDir ?? config.root);
      internalsRoot = path.resolve(resolvedRoot, INTERNALS_PKG_REL);
      ensureFreshInternals(resolvedRoot, internalsRoot);
      active = existsSync(path.join(internalsRoot, 'src'));
    },
    resolveId(source, importer) {
      if (!active || !source || source.startsWith('\0') || source.startsWith('virtual:')) {
        return null;
      }

      const { bare, suffix } = splitQuery(source);
      const cleanImporter = importer ? splitQuery(importer).bare : '';
      const importerInInternals = cleanImporter !== '' && isInsideDir(cleanImporter, internalsRoot);

      let virtualTarget: string | null = null;
      if (bare === '@domain') {
        virtualTarget = path.join(resolvedRoot, 'src', 'domain');
      } else if (bare.startsWith('@domain/')) {
        virtualTarget = path.join(resolvedRoot, 'src', 'domain', bare.slice('@domain/'.length));
      } else if (bare.startsWith('@askkim/pedigree-host/domain/')) {
        virtualTarget = path.join(
          resolvedRoot,
          'src',
          'domain',
          bare.slice('@askkim/pedigree-host/domain/'.length)
        );
      } else if (bare.startsWith('@/')) {
        virtualTarget = path.join(resolvedRoot, bare.slice(2));
      } else if (path.isAbsolute(bare) && isInsideDir(bare, resolvedRoot)) {
        virtualTarget = bare;
      } else if (bare.startsWith('.') && cleanImporter) {
        const virtualImporter = importerInInternals
          ? path.resolve(resolvedRoot, path.relative(internalsRoot, cleanImporter))
          : cleanImporter;
        virtualTarget = path.resolve(path.dirname(virtualImporter), bare);
      }

      if (!virtualTarget || !isInsideDir(virtualTarget, resolvedRoot)) {
        return null;
      }

      const realMatch = tryResolveFile(virtualTarget);
      if (realMatch) {
        return importerInInternals ? realMatch + suffix : null;
      }

      const relFromRoot = path.relative(resolvedRoot, virtualTarget);
      const internalsMatch = tryResolveFile(path.join(internalsRoot, relFromRoot));
      if (internalsMatch) {
        return internalsMatch + suffix;
      }

      return null;
    },
  };
}
