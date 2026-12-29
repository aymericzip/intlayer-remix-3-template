/**
 * Exports the built app to `dist-static`, to host it as plain files.
 *
 * Copies the client files, then starts the production server and saves the
 * page of every locale, their 404 pages, `sitemap.xml` and `robots.txt`.
 * Then saves every `/assets` module the pages load, which the server compiles.
 * `--path` adds a page in every locale, `--file` a file the server generates.
 *
 * node scripts/exportStaticSite.mjs --copy <from>[:<to>] [--path </page>] [--file </icon.png>] -- <server command>
 */
import { spawn } from 'node:child_process';
import { cp, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { delimiter, dirname, join, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { parseArgs } from 'node:util';

const OUTPUT_DIRECTORY = 'dist-static';
const START_TIMEOUT_MILLISECONDS = 60_000;
const PORT = process.env.PORT ?? '4180';
const ORIGIN = `http://127.0.0.1:${PORT}`;
const ASSET_PATTERN = /\/assets\/[^"'`\s)<>\\&]+/g;
const ALTERNATE_LINK_PATTERN = /<link\b[^>]*\bhreflang=[^>]*>/gi;

const separatorIndex = process.argv.indexOf('--');
const [serverCommand, ...serverArguments] = process.argv.slice(
  separatorIndex + 1
);
const { values: options } = parseArgs({
  args: process.argv.slice(2, separatorIndex),
  options: {
    copy: { type: 'string', multiple: true, default: [] },
    path: { type: 'string', multiple: true, default: [] },
    file: { type: 'string', multiple: true, default: [] },
  },
});

/** Saves the response of the server, which must have the expected status. */
const savePage = async (path, file, expectedStatus = 200) => {
  const response = await fetch(ORIGIN + path, {
    redirect: 'manual',
    headers: { accept: 'text/html,*/*', 'accept-language': 'en' },
  });
  const body = Buffer.from(await response.arrayBuffer());

  if (response.status !== expectedStatus || body.length === 0) {
    throw new Error(
      `${path} answered ${response.status} (${body.length} bytes), expected ${expectedStatus}`
    );
  }

  const outputFile = join(OUTPUT_DIRECTORY, file);
  await mkdir(dirname(outputFile), { recursive: true });
  await writeFile(outputFile, body);
  return body.toString();
};

/** Reads the prefix of every other locale (`/fr`) from the hreflang links. */
const getLocalePrefixes = (homePage) => {
  const pathnames = (homePage.match(ALTERNATE_LINK_PATTERN) ?? []).map(
    (link) => new URL(/\bhref="([^"]+)"/i.exec(link)[1], ORIGIN).pathname
  );
  const prefixes = new Set(pathnames.filter((pathname) => pathname !== '/'));

  if (prefixes.size === 0) throw new Error('No hreflang link in the home page');
  return [...prefixes];
};

/** Saves the modules of `/assets` reachable from the page. */
const saveModules = async (homePage) => {
  const findModules = (text) => text.match(ASSET_PATTERN) ?? [];
  const savedModules = new Set();
  let modules = findModules(homePage);

  while (modules.length > 0) {
    const newModules = [...new Set(modules)].filter(
      (path) => !savedModules.has(path)
    );
    for (const path of newModules) savedModules.add(path);

    const contents = [];
    for (let index = 0; index < newModules.length; index += 20) {
      contents.push(
        ...(await Promise.all(
          newModules
            .slice(index, index + 20)
            .map((path) =>
              // The import map also lists each module without its hash, a path
              // that the server does not serve
              savePage(path, decodeURIComponent(path)).catch(() => '')
            )
        ))
      );
    }
    modules = contents.flatMap(findModules);
  }

  const assets = await readdir(join(OUTPUT_DIRECTORY, 'assets'), {
    recursive: true,
  });
  if (assets.length === 0) throw new Error('No module was saved');

  // The modules keep their source extension (`.ts`, `.tsx`)
  await writeFile(
    join(OUTPUT_DIRECTORY, '_headers'),
    '/assets/*\n  ! Content-Type\n  Content-Type: text/javascript; charset=utf-8\n'
  );
};

const waitForServer = async (server) => {
  const deadline = Date.now() + START_TIMEOUT_MILLISECONDS;

  while (Date.now() < deadline && server.exitCode === null) {
    try {
      await fetch(`${ORIGIN}/robots.txt`);
      return;
    } catch {
      await wait(200);
    }
  }
  throw new Error(`The server did not start on ${ORIGIN}`);
};

await rm(OUTPUT_DIRECTORY, { recursive: true, force: true });
await mkdir(OUTPUT_DIRECTORY, { recursive: true });

for (const copy of options.copy) {
  const [source, target = ''] = copy.split(':');
  await cp(source, join(OUTPUT_DIRECTORY, target), {
    recursive: true,
    // The host compresses the files itself
    filter: (file) => !/\.(?:br|gz)$/.test(file),
  });
}

const server = spawn(serverCommand, serverArguments, {
  // Its own process group, to also stop the processes it starts
  detached: true,
  stdio: ['ignore', 'ignore', 'inherit'],
  env: {
    ...process.env,
    PORT,
    HOST: '127.0.0.1',
    NODE_ENV: 'production',
    PATH: `${resolve('node_modules/.bin')}${delimiter}${process.env.PATH}`,
  },
});

try {
  await waitForServer(server);

  const homePage = await savePage('/', 'index.html');
  const localePrefixes = getLocalePrefixes(homePage);

  for (const prefix of localePrefixes) {
    await savePage(prefix, `${prefix}.html`);
  }
  for (const prefix of ['', ...localePrefixes]) {
    await savePage(`${prefix}/missing-page`, `${prefix}/404.html`, 404);
    for (const path of options.path) {
      await savePage(prefix + path, `${prefix}${path}.html`);
    }
  }
  for (const file of ['/sitemap.xml', '/robots.txt', ...options.file]) {
    await savePage(file, file);
  }

  await saveModules(homePage);

  const files = await readdir(OUTPUT_DIRECTORY, { recursive: true });
  console.log(
    `Exported ${localePrefixes.length + 1} locales to ${OUTPUT_DIRECTORY} (${files.length} files)`
  );
} finally {
  try {
    process.kill(-server.pid, 'SIGTERM');
  } catch {
    // The server has already stopped
  }
}
// Ends the kept-alive connections
process.exit();
