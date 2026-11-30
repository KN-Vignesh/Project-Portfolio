import { readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  CaptureSpec,
  CapturedItem,
  ChangePlan,
  DesignDimension,
  DesignRubric,
  DimensionScore,
  ExecutionResult,
  ItemValidation,
  PlannedChange,
  RubricItem,
  ValidationReport,
} from './types';

const DIMENSIONS: DesignDimension[] = ['visual', 'sound', 'camera', 'lighting'];
const ALLOWED_EXTENSIONS = new Set(['.css', '.html', '.json', '.js', '.md', '.ts', '.tsx']);
const PROTECTED_NAMES = new Set([
  '.env',
  'bun.lock',
  'bun.lockb',
  'package-lock.json',
  'package.json',
  'pnpm-lock.yaml',
  'tsconfig.json',
  'vercel.json',
  'yarn.lock',
]);
const PROTECTED_DIRECTORIES = new Set([
  '.git',
  '.github',
  '.design-loop',
  'credentials',
  'dist',
  'infrastructure',
  'node_modules',
  'secrets',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isObservedValue(value: unknown): value is string | number | boolean {
  return typeof value === 'string' || typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value));
}

function parseItem(value: unknown, index: number): RubricItem {
  if (!isRecord(value)) throw new Error(`Rubric item ${index + 1} must be an object.`);
  const { id, dimension, element, property, observation, target } = value;
  if (typeof id !== 'string' || !id.trim()) throw new Error(`Rubric item ${index + 1} needs an id.`);
  if (typeof dimension !== 'string' || !DIMENSIONS.includes(dimension as DesignDimension)) {
    throw new Error(`Rubric item ${id} has an unsupported dimension.`);
  }
  if (typeof element !== 'string' || !element.trim() ||
      typeof property !== 'string' || !property.trim()) {
    throw new Error(`Rubric item ${id} needs an element and property.`);
  }
  if (!isRecord(observation) || typeof observation.status !== 'string') {
    throw new Error(`Rubric item ${id} needs an observation status.`);
  }

  let parsedObservation: RubricItem['observation'];
  if (observation.status === 'unresolved') {
    if (typeof observation.reason !== 'string' || !observation.reason.trim()) {
      throw new Error(`Unresolved rubric item ${id} needs a reason.`);
    }
    parsedObservation = { status: 'unresolved', reason: observation.reason.trim() };
  } else if (observation.status === 'observed') {
    if (!isObservedValue(observation.value) ||
        typeof observation.source !== 'string' || !observation.source.trim() ||
        typeof observation.method !== 'string' || !observation.method.trim() ||
        typeof observation.observedAt !== 'string' ||
        !Number.isFinite(Date.parse(observation.observedAt))) {
      throw new Error(`Observed rubric item ${id} needs a value, source, method, and valid observedAt.`);
    }
    parsedObservation = {
      status: 'observed',
      value: observation.value,
      source: observation.source.trim(),
      method: observation.method.trim(),
      observedAt: observation.observedAt,
    };
  } else {
    throw new Error(`Rubric item ${id} observation status must be observed or unresolved.`);
  }

  let parsedTarget: RubricItem['target'];
  if (target !== undefined) {
    if (!isRecord(target) || typeof target.file !== 'string' ||
        typeof target.findText !== 'string' || typeof target.replaceText !== 'string' ||
        !target.file.trim() || !target.findText || !target.replaceText ||
        target.findText === target.replaceText) {
      throw new Error(`Rubric item ${id} has an invalid exact-text target.`);
    }
    parsedTarget = {
      file: target.file,
      findText: target.findText,
      replaceText: target.replaceText,
    };
  }

  return {
    id: id.trim(),
    dimension: dimension as DesignDimension,
    element: element.trim(),
    property: property.trim(),
    observation: parsedObservation,
    ...(parsedTarget ? { target: parsedTarget } : {}),
  };
}

export function parseRubric(value: unknown): DesignRubric {
  if (!isRecord(value) || value.schemaVersion !== 1 ||
      typeof value.scene !== 'string' || !value.scene.trim() ||
      !Array.isArray(value.items) || value.items.length === 0 || value.items.length > 500) {
    throw new Error('Rubric must have schemaVersion 1, a scene, and between 1 and 500 items.');
  }
  const items = value.items.map(parseItem);
  const ids = new Set<string>();
  for (const item of items) {
    if (ids.has(item.id)) throw new Error(`Rubric item id ${item.id} is duplicated.`);
    ids.add(item.id);
  }
  return { schemaVersion: 1, scene: value.scene.trim(), items };
}

function countOccurrences(content: string, search: string): number {
  return content.split(search).length - 1;
}

function targetPath(root: string, relativeFile: string): string {
  const normalized = relativeFile.replaceAll('\\', '/');
  const segments = normalized.split('/');
  const lowerCaseSegments = segments.map((segment) => segment.toLowerCase());
  const basename = path.posix.basename(normalized).toLowerCase();
  const isRuntimeLog = lowerCaseSegments[0] === 'design-loop' && lowerCaseSegments[1] === 'runs';
  if (path.isAbsolute(relativeFile) || segments.some((segment) => !segment || segment === '..') ||
      lowerCaseSegments.some((segment) => PROTECTED_DIRECTORIES.has(segment)) ||
      isRuntimeLog ||
      PROTECTED_NAMES.has(basename) ||
      basename.startsWith('.env.') ||
      !ALLOWED_EXTENSIONS.has(path.extname(normalized).toLowerCase())) {
    throw new Error(`Target path is not allowed: ${relativeFile}`);
  }
  const absolute = path.resolve(root, normalized);
  const relative = path.relative(root, absolute);
  if (!relative || relative.startsWith(`..${path.sep}`) || relative === '..' || path.isAbsolute(relative)) {
    throw new Error(`Target path must stay inside the repository: ${relativeFile}`);
  }
  return absolute;
}

async function resolveTargetFile(root: string, relativeFile: string): Promise<string> {
  const absolute = targetPath(root, relativeFile);
  const realRoot = await realpath(root);
  const realFile = await realpath(absolute);
  const relative = path.relative(realRoot, realFile);
  if (relative.startsWith(`..${path.sep}`) || relative === '..' || path.isAbsolute(relative)) {
    throw new Error(`Target resolves outside the repository: ${relativeFile}`);
  }
  return realFile;
}

async function readTarget(root: string, relativeFile: string): Promise<string> {
  return readFile(await resolveTargetFile(root, relativeFile), 'utf8');
}

function valueIsRepresented(item: RubricItem): boolean {
  if (!item.target || item.observation.status !== 'observed') return false;
  return item.target.replaceText.includes(String(item.observation.value));
}

export async function captureAgent(
  rubric: DesignRubric,
  root: string,
  iteration: number,
): Promise<CaptureSpec> {
  const items: CapturedItem[] = [];
  for (const item of rubric.items) {
    if (item.observation.status === 'unresolved') {
      items.push({
        id: item.id,
        dimension: item.dimension,
        element: item.element,
        property: item.property,
        status: 'UNRESOLVED',
        reason: item.observation.reason,
      });
      continue;
    }
    if (!item.target) {
      items.push({
        id: item.id,
        dimension: item.dimension,
        element: item.element,
        property: item.property,
        observedValue: item.observation.value,
        evidence: {
          source: item.observation.source,
          observedAt: item.observation.observedAt,
          method: item.observation.method,
        },
        status: 'UNRESOLVED',
        reason: 'No local implementation target was supplied.',
      });
      continue;
    }
    if (!valueIsRepresented(item)) {
      items.push({
        id: item.id,
        dimension: item.dimension,
        element: item.element,
        property: item.property,
        observedValue: item.observation.value,
        evidence: {
          source: item.observation.source,
          observedAt: item.observation.observedAt,
          method: item.observation.method,
        },
        status: 'UNRESOLVED',
        target: item.target,
        reason: 'The exact replacement text does not contain the observed value.',
      });
      continue;
    }

    try {
      const content = await readTarget(root, item.target.file);
      const oldCount = countOccurrences(content, item.target.findText);
      const newCount = countOccurrences(content, item.target.replaceText);
      if (oldCount === 1 && newCount === 0) {
        items.push({
          id: item.id,
          dimension: item.dimension,
          element: item.element,
          property: item.property,
          observedValue: item.observation.value,
          evidence: {
            source: item.observation.source,
            observedAt: item.observation.observedAt,
            method: item.observation.method,
          },
          status: 'READY',
          currentText: item.target.findText,
          target: item.target,
        });
      } else if (oldCount === 0 && newCount === 1) {
        items.push({
          id: item.id,
          dimension: item.dimension,
          element: item.element,
          property: item.property,
          observedValue: item.observation.value,
          evidence: {
            source: item.observation.source,
            observedAt: item.observation.observedAt,
            method: item.observation.method,
          },
          status: 'ALREADY_PASSING',
          currentText: item.target.replaceText,
          target: item.target,
        });
      } else {
        items.push({
          id: item.id,
          dimension: item.dimension,
          element: item.element,
          property: item.property,
          observedValue: item.observation.value,
          evidence: {
            source: item.observation.source,
            observedAt: item.observation.observedAt,
            method: item.observation.method,
          },
          status: 'UNRESOLVED',
          target: item.target,
          reason: `Expected one exact current or replacement match; found ${oldCount} current and ${newCount} replacement matches.`,
        });
      }
    } catch (error) {
      items.push({
        id: item.id,
        dimension: item.dimension,
        element: item.element,
        property: item.property,
        observedValue: item.observation.value,
        evidence: {
          source: item.observation.source,
          observedAt: item.observation.observedAt,
          method: item.observation.method,
        },
        status: 'UNRESOLVED',
        target: item.target,
        reason: error instanceof Error ? error.message : 'Unable to inspect the local target.',
      });
    }
  }

  return {
    schemaVersion: 1,
    iteration,
    scene: rubric.scene,
    capturedAt: new Date().toISOString(),
    items,
  };
}

export function plannerAgent(
  capture: CaptureSpec,
  iteration: number,
  previousDiscrepancies: ItemValidation[] = [],
): ChangePlan {
  const changes: PlannedChange[] = capture.items.flatMap((item, index) =>
    item.status === 'READY' && item.target && item.observedValue !== undefined
      ? [{
          priority: index + 1,
          itemId: item.id,
          dimension: item.dimension,
          element: item.element,
          property: item.property,
          expectedValue: item.observedValue,
          file: item.target.file,
          fromText: item.target.findText,
          toText: item.target.replaceText,
          reason: `Match the supplied observation for ${item.element} / ${item.property}.`,
        }]
      : []);

  const feedback = previousDiscrepancies
    .filter((item) => item.status === 'UNRESOLVED')
    .map((item) => ({ itemId: item.itemId, status: 'UNRESOLVED' as const, reason: item.detail }));

  return {
    schemaVersion: 1,
    iteration,
    scene: capture.scene,
    createdAt: new Date().toISOString(),
    changes,
    feedback,
  };
}

export async function executorAgent(
  plan: ChangePlan,
  root: string,
  approved: boolean,
): Promise<ExecutionResult> {
  if (plan.changes.length === 0) {
    return { approved, applied: [], status: 'NO_CHANGES' };
  }
  if (!approved) {
    return { approved: false, applied: [], status: 'AWAITING_APPROVAL' };
  }

  const fileContents = new Map<string, string>();
  for (const change of plan.changes) {
    const absolute = await resolveTargetFile(root, change.file);
    if (!fileContents.has(absolute)) fileContents.set(absolute, await readTarget(root, change.file));
  }

  const originalContents = new Map(fileContents);
  for (const change of plan.changes) {
    const absolute = await resolveTargetFile(root, change.file);
    const content = fileContents.get(absolute);
    if (content === undefined || countOccurrences(content, change.fromText) !== 1 ||
        countOccurrences(content, change.toText) !== 0) {
      throw new Error(`Plan is stale or ambiguous for ${change.file}; capture and review a new plan.`);
    }
    fileContents.set(absolute, content.replace(change.fromText, change.toText));
  }

  const attempted: string[] = [];
  try {
    for (const [absolute, content] of fileContents) {
      attempted.push(absolute);
      await writeFile(absolute, content, 'utf8');
    }
  } catch (error) {
    const restoreErrors: string[] = [];
    for (const absolute of attempted.reverse()) {
      const original = originalContents.get(absolute);
      if (original === undefined) {
        restoreErrors.push(absolute);
        continue;
      }
      try {
        await writeFile(absolute, original, 'utf8');
      } catch {
        restoreErrors.push(absolute);
      }
    }
    const detail = restoreErrors.length > 0
      ? ` Rollback failed for: ${restoreErrors.join(', ')}.`
      : '';
    throw new Error(`Applying the approved plan failed: ${error instanceof Error ? error.message : String(error)}.${detail}`);
  }

  return {
    approved: true,
    applied: [...new Set(plan.changes.map((change) => change.file))],
    status: 'APPLIED',
  };
}

export async function validatorAgent(
  capture: CaptureSpec,
  root: string,
): Promise<ValidationReport> {
  const items: ItemValidation[] = [];
  for (const item of capture.items) {
    if (item.status === 'UNRESOLVED' || !item.target) {
      items.push({
        itemId: item.id,
        dimension: item.dimension,
        status: 'UNRESOLVED',
        detail: item.reason ?? 'No measurable target is available.',
      });
      continue;
    }
    try {
      const content = await readTarget(root, item.target.file);
      const expectedCount = countOccurrences(content, item.target.replaceText);
      if (expectedCount === 1) {
        items.push({
          itemId: item.id,
          dimension: item.dimension,
          status: 'PASS',
          detail: 'The observed value is represented by one exact match in the local target.',
        });
      } else {
        items.push({
          itemId: item.id,
          dimension: item.dimension,
          status: 'FAIL',
          detail: `Expected one exact replacement match; found ${expectedCount}.`,
        });
      }
    } catch (error) {
      items.push({
        itemId: item.id,
        dimension: item.dimension,
        status: 'UNRESOLVED',
        detail: error instanceof Error ? error.message : 'Unable to validate the local target.',
      });
    }
  }

  const scores = Object.fromEntries(DIMENSIONS.map((dimension) => {
    const dimensionItems = items.filter((item) => item.dimension === dimension);
    const passed = dimensionItems.filter((item) => item.status === 'PASS').length;
    const failed = dimensionItems.filter((item) => item.status === 'FAIL').length;
    const unresolved = dimensionItems.filter((item) => item.status === 'UNRESOLVED').length;
    const measurable = passed + failed;
    const score: DimensionScore = {
      passed,
      failed,
      unresolved,
      score: measurable > 0 ? Math.round((passed / measurable) * 100) : null,
    };
    return [dimension, score];
  })) as Record<DesignDimension, DimensionScore>;

  return {
    iteration: capture.iteration,
    validatedAt: new Date().toISOString(),
    allPass: items.length > 0 && items.every((item) => item.status === 'PASS'),
    scores,
    items,
    remaining: items.filter((item) => item.status !== 'PASS'),
  };
}
