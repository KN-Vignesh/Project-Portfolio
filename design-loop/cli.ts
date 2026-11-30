import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { parseRubric } from './agents';
import { captureLocalScenes } from './browser';
import { runDesignLoop } from './pipeline';

interface CliOptions {
  rubricPath: string;
  approved: boolean;
  maxIterations: number;
}

function parseArgs(args: string[]): CliOptions {
  if (args[0] !== 'run') {
    throw new Error('Usage: npm run design-loop -- run --rubric <path> [--approve] [--max-iterations 1..50]');
  }
  let rubricPath: string | undefined;
  let approved = false;
  let maxIterations = 50;
  for (let index = 1; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--rubric') {
      rubricPath = args[index + 1];
      index += 1;
    } else if (argument === '--approve') {
      approved = true;
    } else if (argument === '--max-iterations') {
      const parsed = Number(args[index + 1]);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50) {
        throw new Error('--max-iterations must be an integer between 1 and 50.');
      }
      maxIterations = parsed;
      index += 1;
    } else {
      throw new Error(`Unknown option: ${argument}`);
    }
  }
  if (!rubricPath) throw new Error('Missing required --rubric <path>.');
  return { rubricPath, approved, maxIterations };
}

async function main(): Promise<void> {
  const root = process.cwd();
  const args = process.argv.slice(2);
  if (args[0] === 'capture') {
    const allowed = new Set(['--base-url']);
    let baseUrl = process.env.DESIGN_LOOP_BASE_URL || 'http://127.0.0.1:3000';
    for (let index = 1; index < args.length; index += 1) {
      const argument = args[index];
      if (!allowed.has(argument) || !args[index + 1]) throw new Error(`Unknown or incomplete option: ${argument}`);
      baseUrl = args[index + 1];
      index += 1;
    }
    const runId = `capture-${new Date().toISOString().replaceAll(/[:.]/g, '-')}-${randomUUID().slice(0, 8)}`;
    const outputDirectory = path.join(root, 'design-loop', 'runs', runId);
    await mkdir(outputDirectory, { recursive: true });
    const scenes = await captureLocalScenes(baseUrl, outputDirectory);
    await writeFile(
      path.join(outputDirectory, 'capture.json'),
      `${JSON.stringify({ runId, baseUrl, capturedAt: new Date().toISOString(), scenes }, null, 2)}\n`,
      'utf8',
    );
    console.log(JSON.stringify({
      runId,
      status: 'CAPTURED_LOCAL_ONLY',
      scenes: scenes.map(({ id, screenshot, document, pageErrorCount }) => ({
        id,
        screenshot,
        canvasCount: document.canvas.length,
        landmarkCount: document.landmarks.length,
        pageErrorCount,
      })),
      outputDirectory: path.relative(root, outputDirectory),
    }, null, 2));
    return;
  }

  const options = parseArgs(args);
  const rubricFile = path.resolve(root, options.rubricPath);
  const rubric = parseRubric(JSON.parse(await readFile(rubricFile, 'utf8')) as unknown);
  const result = await runDesignLoop({
    rubric,
    root,
    approved: options.approved,
    maxIterations: options.maxIterations,
  });

  console.log(JSON.stringify({
    runId: result.runId,
    scene: result.scene,
    status: result.status,
    iterations: result.iterations,
    outputDirectory: path.relative(root, result.outputDirectory),
    lastValidation: result.validations.at(-1),
  }, null, 2));
  if (result.status === 'NEEDS_CAPTURE' || result.status === 'NEEDS_REVIEW' ||
      result.status === 'ITERATION_LIMIT') {
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message.replaceAll(/[\r\n]/g, ' ') : 'Unknown error';
  console.error(`[design-loop] failed: ${message}`);
  process.exitCode = 1;
});
