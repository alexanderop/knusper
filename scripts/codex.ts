import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const TIMEOUT_MS = 10 * 60_000;
const PARALLEL_RUNS = 4;
const MODEL = process.env['CODEX_MODEL'] ?? 'gpt-6.1-sol';

function runCodex(directory: string, prompt: string): Promise<void> {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const args = ['exec', '--skip-git-repo-check', '--ephemeral', '-s', 'workspace-write', '-C', directory];
  const child = spawn('codex', [...args, '-m', MODEL, '-c', 'model_reasoning_effort="medium"', prompt], {
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: TIMEOUT_MS,
  });
  let log = '';
  const collect = (chunk: Buffer) => {
    log += chunk.toString();
  };
  child.stdout.on('data', collect);
  child.stderr.on('data', collect);
  child.on('error', reject);
  child.on('close', (code) => {
    if (code === 0) resolve();
    else reject(new Error(`codex exited with ${code ?? 'a timeout'}\n${log.slice(-1500)}`));
  });
  return promise;
}

/** Asks Codex for one image and passes the file path to `use`. The file is deleted afterwards. */
export async function withImage(prompt: string, use: (file: string) => Promise<void>): Promise<void> {
  const directory = await mkdtemp(path.join(tmpdir(), 'recipe-image-'));
  try {
    await runCodex(
      directory,
      `Only generate images. Do not read or edit code. Use your built-in image generation tool.

${prompt}

Save it as ./picture.png in the current directory.`,
    );
    await use(path.join(directory, 'picture.png'));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Runs `job` for every item, a few at a time. Failed items are reported and set the exit code. */
export async function runAll<T>(items: readonly T[], job: (item: T) => Promise<void>): Promise<void> {
  const queue = [...items];
  const worker = async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) {
      try {
        // oxlint-disable-next-line no-await-in-loop -- each worker handles one item at a time on purpose
        await job(item);
      } catch (error) {
        process.exitCode = 1;
        console.error(`✗ ${String(item)}: ${messageOf(error)}`);
      }
    }
  };
  await Promise.all(Array.from({ length: PARALLEL_RUNS }, worker));
}
