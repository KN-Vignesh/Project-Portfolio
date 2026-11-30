import { randomUUID } from 'node:crypto';
import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  captureAgent,
  executorAgent,
  plannerAgent,
  validatorAgent,
} from './agents';
import type {
  ChangePlan,
  DesignLoopResult,
  DesignLoopStatus,
  DesignRubric,
  ExecutionResult,
  ValidationReport,
} from './types';

export interface DesignLoopOptions {
  rubric: DesignRubric;
  root: string;
  approved: boolean;
  maxIterations?: number;
}

function scoreSummary(report?: ValidationReport): string {
  if (!report) return 'not run';
  return (['visual', 'sound', 'camera', 'lighting'] as const)
    .map((dimension) => `${dimension}=${report.scores[dimension].score === null
      ? 'UNRESOLVED'
      : `${report.scores[dimension].score}%`}`)
    .join(', ');
}

async function saveJson(file: string, value: unknown): Promise<void> {
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function iterationRow(
  iteration: number,
  captured: number,
  plan: ChangePlan,
  execution: ExecutionResult,
  validation?: ValidationReport,
): string {
  const validated = validation
    ? validation.allPass
      ? 'PASS'
      : `${validation.items.filter((item) => item.status === 'PASS').length}/${validation.items.length} pass`
    : execution.status === 'AWAITING_APPROVAL'
      ? 'AWAITING APPROVAL'
      : 'not run';
  const executed = execution.status === 'APPLIED'
    ? `${execution.applied.length} file write(s)`
    : execution.status;
  return `| ${iteration} | ${captured} | ${plan.changes.length} | ${executed} | ${validated} | ${scoreSummary(validation)} |`;
}

export async function runDesignLoop(options: DesignLoopOptions): Promise<DesignLoopResult> {
  const maxIterations = options.maxIterations ?? 50;
  if (!Number.isInteger(maxIterations) || maxIterations < 1 || maxIterations > 50) {
    throw new Error('maxIterations must be an integer between 1 and 50.');
  }

  const runId = `${new Date().toISOString().replaceAll(/[:.]/g, '-')}-${randomUUID().slice(0, 8)}`;
  const outputDirectory = path.join(options.root, 'design-loop', 'runs', runId);
  await mkdir(outputDirectory, { recursive: true });

  const validations: ValidationReport[] = [];
  let previousDiscrepancies: ValidationReport['remaining'] = [];
  let status: DesignLoopStatus = 'ITERATION_LIMIT';
  let iterations = 0;
  const changelogPath = path.join(options.root, 'design-loop', 'CHANGELOG.md');

  for (let iteration = 1; iteration <= maxIterations; iteration += 1) {
    iterations = iteration;
    const capture = await captureAgent(options.rubric, options.root, iteration);
    const plan = plannerAgent(capture, iteration, previousDiscrepancies);
    const execution = await executorAgent(plan, options.root, options.approved);
    const validationCapture = execution.status === 'APPLIED'
      ? await captureAgent(options.rubric, options.root, iteration)
      : capture;
    const validation = await validatorAgent(validationCapture, options.root);
    validations.push(validation);

    const sequence = String(iteration).padStart(2, '0');
    await saveJson(path.join(outputDirectory, `iteration-${sequence}.capture.json`), capture);
    await saveJson(path.join(outputDirectory, `iteration-${sequence}.plan.json`), plan);
    await saveJson(path.join(outputDirectory, `iteration-${sequence}.execution.json`), execution);
    if (execution.status === 'APPLIED') {
      await saveJson(path.join(outputDirectory, `iteration-${sequence}.validation-capture.json`), validationCapture);
    }
    await saveJson(path.join(outputDirectory, `iteration-${sequence}.validation.json`), validation);
    await appendFile(
      changelogPath,
      `${iterationRow(iteration, capture.items.length, plan, execution, validation)}\n`,
      'utf8',
    );

    if (validation.allPass) {
      status = 'PASSED';
      break;
    }
    if (execution.status === 'AWAITING_APPROVAL') {
      status = 'AWAITING_APPROVAL';
      break;
    }
    if (plan.changes.length === 0) {
      status = validation.remaining.some((item) => item.status === 'UNRESOLVED')
        ? 'NEEDS_CAPTURE'
        : 'NEEDS_REVIEW';
      break;
    }

    previousDiscrepancies = validation.remaining;
  }

  const result: DesignLoopResult = {
    runId,
    scene: options.rubric.scene,
    status,
    iterations,
    outputDirectory,
    validations,
  };
  await saveJson(path.join(outputDirectory, 'run.json'), result);
  return result;
}
