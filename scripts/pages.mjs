// Pass the same project URL to Astro and the browser tests on Windows and POSIX.
import { spawnSync } from 'node:child_process';

const result = spawnSync(process.execPath, [process.env.npm_execpath, 'run', process.argv[2]], {
  stdio: 'inherit',
  env: { ...process.env, SITE_URL: 'https://oyebintan.github.io/GigglesKnit/' },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
