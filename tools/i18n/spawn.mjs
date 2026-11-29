// Runs a page builder once per language, each in its own process and all at the same time. The builders are
// scripts that write one language (`--locale=de`); called without that flag they hand over to this, so a full
// build costs the time of one language rather than of all of them.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Resolves to [{ locale, code, stdout, stderr }], English first. Rejects when a language fails.
export function runPerLocale(scriptUrl, argv, locales) {
  const script = fileURLToPath(scriptUrl);
  const rest = argv.filter((a) => !a.startsWith('--locale='));
  const one = (locale) => new Promise((resolve) => {
    const child = spawn(process.execPath, [script, ...rest, `--locale=${locale}`], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '', stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('close', (code) => resolve({ locale, code, stdout, stderr }));
  });
  return Promise.all(locales.map(one)).then((results) => {
    const failed = results.filter((r) => r.code !== 0);
    if (failed.length) {
      const err = new Error(failed.map((r) => `${r.locale}: ${(r.stderr || r.stdout).trim().split('\n').slice(-6).join('\n')}`).join('\n'));
      err.results = results;
      throw err;
    }
    return results;
  });
}
