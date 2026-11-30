import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  captureAgent,
  executorAgent,
  parseRubric,
  plannerAgent,
  validatorAgent,
} from '../design-loop/agents';
import { runDesignLoop } from '../design-loop/pipeline';
import { validateLocalBaseUrl } from '../design-loop/browser';
import type { DesignRubric } from '../design-loop/types';

async function makeWorkspace(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'design-loop-'));
  await mkdir(path.join(root, 'src'), { recursive: true });
  await mkdir(path.join(root, 'design-loop'), { recursive: true });
  await writeFile(path.join(root, 'src', 'theme.css'), '.garage { color: #000000; }\n', 'utf8');
  await writeFile(path.join(root, 'design-loop', 'CHANGELOG.md'), '# Changelog\n', 'utf8');
  return root;
}

function makeRubric(rootRelativeFile = 'src/theme.css'): DesignRubric {
  return parseRubric({
    schemaVersion: 1,
    scene: 'garage',
    items: [{
      id: 'garage-color',
      dimension: 'visual',
      element: 'garage',
      property: 'color',
      observation: {
        status: 'observed',
        value: '#070605',
        source: 'local design spec',
        method: 'direct measurement',
        observedAt: '2026-11-30T12:00:00.000Z',
      },
      target: {
        file: rootRelativeFile,
        findText: 'color: #000000;',
        replaceText: 'color: #070605;',
      },
    }],
  });
}

test('capture marks unavailable measurements and missing targets unresolved', async () => {
  const root = await makeWorkspace();
  try {
    const rubric = parseRubric({
      schemaVersion: 1,
      scene: 'garage',
      items: [
        {
          id: 'missing-value',
          dimension: 'lighting',
          element: 'key light',
          property: 'temperature',
          observation: { status: 'unresolved', reason: 'Not measurable from current evidence.' },
        },
        {
          ...makeRubric().items[0],
          id: 'missing-target',
          target: { ...makeRubric().items[0].target!, file: 'src/missing.css' },
        },
      ],
    });
    const capture = await captureAgent(rubric, root, 1);
    assert.deepEqual(capture.items.map((item) => item.status), ['UNRESOLVED', 'UNRESOLVED']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('executor waits for approval, then applies the exact planned change and validates it', async () => {
  const root = await makeWorkspace();
  try {
    const rubric = makeRubric();
    const capture = await captureAgent(rubric, root, 1);
    const plan = plannerAgent(capture, 1);
    assert.equal(plan.changes.length, 1);
    assert.equal(plan.changes[0].priority, 1);
    assert.equal(plan.changes[0].expectedValue, '#070605');
    assert.equal(plan.changes[0].property, 'color');
    assert.equal(capture.items[0].evidence?.source, 'local design spec');
    assert.equal((await executorAgent(plan, root, false)).status, 'AWAITING_APPROVAL');
    assert.match(await readFile(path.join(root, 'src', 'theme.css'), 'utf8'), /#000000/);

    const execution = await executorAgent(plan, root, true);
    assert.equal(execution.status, 'APPLIED');
    const after = await captureAgent(rubric, root, 1);
    const validation = await validatorAgent(after, root);
    assert.equal(validation.allPass, true);
    assert.equal(validation.scores.visual.score, 100);
    assert.equal(validation.scores.sound.score, null);
    assert.equal((await readFile(path.join(root, 'src', 'theme.css'), 'utf8')).includes('#070605'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('pipeline writes iteration artifacts and stops after the approved change passes', async () => {
  const root = await makeWorkspace();
  try {
    const result = await runDesignLoop({
      rubric: makeRubric(),
      root,
      approved: true,
      maxIterations: 50,
    });
    assert.equal(result.status, 'PASSED');
    assert.equal(result.iterations, 1);
    assert.equal(result.validations[0].allPass, true);
    const captureFile = path.join(result.outputDirectory, 'iteration-01.capture.json');
    const capture = JSON.parse(await readFile(captureFile, 'utf8')) as { iteration: number };
    assert.equal(capture.iteration, 1);
    assert.match(await readFile(path.join(root, 'design-loop', 'CHANGELOG.md'), 'utf8'), /visual=100%/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('pipeline never writes without approval and reports pending work', async () => {
  const root = await makeWorkspace();
  try {
    const result = await runDesignLoop({
      rubric: makeRubric(),
      root,
      approved: false,
    });
    assert.equal(result.status, 'AWAITING_APPROVAL');
    assert.match(await readFile(path.join(root, 'src', 'theme.css'), 'utf8'), /#000000/);
    assert.equal(result.validations[0].items[0].status, 'FAIL');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('unresolved-only rubric reports that capture is needed, not approval', async () => {
  const root = await makeWorkspace();
  try {
    const rubric = parseRubric({
      schemaVersion: 1,
      scene: 'garage',
      items: [{
        id: 'unknown-light-temperature',
        dimension: 'lighting',
        element: 'key light',
        property: 'temperature',
        observation: { status: 'unresolved', reason: 'No measurable source was provided.' },
      }],
    });
    const result = await runDesignLoop({ rubric, root, approved: false });
    assert.equal(result.status, 'NEEDS_CAPTURE');
    assert.equal(result.validations[0].remaining[0].status, 'UNRESOLVED');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('unresolved findings flow into the next planner cycle without guessed changes', async () => {
  const root = await makeWorkspace();
  try {
    const observedRubric = makeRubric();
    const rubric = parseRubric({
      ...observedRubric,
      items: [
        ...observedRubric.items,
        {
          id: 'unknown-light-temperature',
          dimension: 'lighting',
          element: 'key light',
          property: 'temperature',
          observation: { status: 'unresolved', reason: 'No measurable source was provided.' },
        },
      ],
    });
    const result = await runDesignLoop({ rubric, root, approved: true, maxIterations: 50 });
    assert.equal(result.status, 'NEEDS_CAPTURE');
    assert.equal(result.iterations, 2);
    const nextPlan = JSON.parse(await readFile(
      path.join(result.outputDirectory, 'iteration-02.plan.json'),
      'utf8',
    )) as { feedback: Array<{ itemId: string; status: string }> };
    assert.deepEqual(nextPlan.feedback, [{
      itemId: 'unknown-light-temperature',
      status: 'UNRESOLVED',
      reason: 'No measurable source was provided.',
    }]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('rubric validation rejects observations without provenance and protected targets', async () => {
  assert.throws(() => parseRubric({
    schemaVersion: 1,
    scene: 'garage',
    items: [{
      id: 'unproven',
      dimension: 'visual',
      element: 'wall',
      property: 'color',
      observation: { status: 'observed', value: '#fff' },
    }],
  }), /source, method, and valid observedAt/);

  const protectedRubric = parseRubric({
    schemaVersion: 1,
    scene: 'garage',
    items: [{
      ...makeRubric().items[0],
      target: { ...makeRubric().items[0].target!, file: '.env.example' },
    }],
  });

  test('browser capture refuses non-local URLs and credential-bearing URLs', () => {
    assert.equal(validateLocalBaseUrl('http://127.0.0.1:3000').hostname, '127.0.0.1');
    assert.throws(() => validateLocalBaseUrl('https://example.com'), /restricted to localhost/);
    assert.throws(() => validateLocalBaseUrl('http://user:secret@localhost:3000'), /restricted to localhost/);
  });
  const root = await makeWorkspace();
  try {
    const capture = await captureAgent(protectedRubric, root, 1);
    assert.equal(capture.items[0].status, 'UNRESOLVED');
    assert.match(capture.items[0].reason ?? '', /Target path is not allowed/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
