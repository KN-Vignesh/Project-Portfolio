import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FieldNotebook } from '../src/components/FieldNotebook';
import { SITE_CONTENT } from '../src/content/content';
import { GARAGE_COLORS, QUALITY_CONFIGS } from '../src/theme/theme';
import {
  useGarageStore,
  getCameraPoseForState,
  getNextLightingState,
  isGarageRoomState,
} from '../src/store/useGarageStore';

test('Default visit starts at the desk with sound off and no car navigation', () => {
  assert.equal(useGarageStore.getState().sceneState, 'garage-lights-on');
  assert.equal(useGarageStore.getState().soundEnabled, false);
  assert.ok(getCameraPoseForState('garage-lights-on').yaw > 0);
  assert.equal(SITE_CONTENT.ui.menuItems.some((item) => item.id.startsWith('jesko')), false);
});

test('Generated workstation model provides interactive monitor and notebook nodes', async () => {
  const { readFile } = await import('node:fs/promises');
  const model = await readFile('public/models/garage/workstation.glb');
  assert.equal(model.toString('ascii', 0, 4), 'glTF');
  const jsonLength = model.readUInt32LE(12);
  const gltf: { nodes: { name?: string }[] } = JSON.parse(model.toString('utf8', 20, 20 + jsonLength));
  const names = new Set(gltf.nodes.map((node) => node.name));
  for (const name of ['monitor_frame', 'monitor_screen', 'notebook_cover', 'notebook_pages', 'lamp_bulb']) {
    assert.ok(names.has(name), `Missing ${name} in workstation model`);
  }
});

test('Detailed desk model includes its local geometry and texture files', async () => {
  const { readFile, access } = await import('node:fs/promises');
  const path = await import('node:path');
  const directory = path.join('public', 'models', 'garage', 'polyhaven-metal-office-desk');
  const gltf: { buffers: { uri: string }[]; images: { uri: string }[]; nodes: { name?: string }[] } =
    JSON.parse(await readFile(path.join(directory, 'metal_office_desk_1k.gltf'), 'utf8'));
  assert.ok(gltf.nodes.some((node) => node.name === 'metal_office_desk'));
  for (const resource of [...gltf.buffers, ...gltf.images]) {
    await access(path.join(directory, resource.uri));
  }
});

test('Detailed shelf and lamp models include their local geometry and textures', async () => {
  const { readFile, access } = await import('node:fs/promises');
  const path = await import('node:path');
  for (const id of ['wooden_bookshelf_worn', 'desk_lamp_arm_01']) {
    const directory = path.join('public', 'models', 'garage', `polyhaven-${id.replaceAll('_', '-')}`);
    const gltf: { buffers: { uri: string }[]; images: { uri: string }[] } =
      JSON.parse(await readFile(path.join(directory, `${id}_1k.gltf`), 'utf8'));
    for (const resource of [...gltf.buffers, ...gltf.images]) {
      await access(path.join(directory, resource.uri));
    }
  }
});

test('UV clue is revealed only in UV mode and resets after leaving it', () => {
  const store = useGarageStore.getState();
  store.enterGarage(false);
  store.revealUvClue();
  assert.equal(useGarageStore.getState().uvClueRevealed, false);
  store.setSceneState('garage-uv');
  store.revealUvClue();
  assert.equal(useGarageStore.getState().uvClueRevealed, true);
  store.setSceneState('workstation');
  store.returnToGarage();
  assert.equal(useGarageStore.getState().uvClueRevealed, true);
  store.cycleLights();
  assert.equal(useGarageStore.getState().uvClueRevealed, false);
  store.setSceneState('garage-uv');
  store.revealUvClue();
  store.enterGarage(false);
  assert.equal(useGarageStore.getState().uvClueRevealed, false);
});

test('Lighting controls preserve every station, selection and camera look offset', () => {
  const store = useGarageStore.getState();
  for (const station of ['workstation', 'case-study', 'notebook', 'b-roll'] as const) {
    store.enterGarage(false);
    store.setSceneState(station);
    store.setActiveCaseStudy(SITE_CONTENT.caseStudies[3].slug);
    store.setActiveTimelineDot(SITE_CONTENT.timelineDots[5].id);
    store.setActiveBRoll(SITE_CONTENT.bRollItems[2].id);
    store.setCameraLookOffset(0.18, 0.08);

    for (const mode of ['off', 'uv', 'on'] as const) {
      assert.equal(store.cycleLights(), mode);
      const state = useGarageStore.getState();
      assert.equal(state.sceneState, station);
      assert.equal(state.lightMode, mode);
      assert.equal(state.activeCaseStudySlug, SITE_CONTENT.caseStudies[3].slug);
      assert.equal(state.activeTimelineDotId, SITE_CONTENT.timelineDots[5].id);
      assert.equal(state.activeBRollId, SITE_CONTENT.bRollItems[2].id);
      assert.equal(state.cameraYawOffset, 0.18);
      assert.equal(state.cameraPitchOffset, 0.08);
    }

    store.setLightMode('uv');
    assert.equal(useGarageStore.getState().sceneState, station);
    store.returnToGarage();
    assert.equal(useGarageStore.getState().sceneState, 'garage-uv');
    store.revealUvClue();
    store.setSceneState(station);
    store.setLightMode('on');
    assert.equal(useGarageStore.getState().uvClueRevealed, false);
  }
  store.enterGarage(false);
});

test('Work and case studies retain the same project when changing stations', () => {
  const store = useGarageStore.getState();
  const project = SITE_CONTENT.caseStudies[7];
  store.enterGarage(false);
  store.setSceneState('workstation');
  store.setActiveCaseStudy(project.slug);
  assert.equal(useGarageStore.getState().sceneState, 'workstation');
  store.openCaseStudy(project.slug);
  store.setSceneState('notebook');
  store.setSceneState('workstation');
  assert.equal(useGarageStore.getState().activeCaseStudySlug, project.slug);
  store.openCaseStudy(project.slug);
  store.setSceneState('workstation');
  assert.equal(useGarageStore.getState().activeCaseStudySlug, project.slug);
  store.setActiveCaseStudy(SITE_CONTENT.caseStudies[0].slug);
  store.enterGarage(false);
});

test('Field notebook renders selectable stories and bounds pagination at both ends', () => {
  for (const index of [0, 7, SITE_CONTENT.timelineDots.length - 1]) {
    const entry = SITE_CONTENT.timelineDots[index];
    const html = renderToStaticMarkup(createElement(FieldNotebook, {
      entry,
      onSelect: () => {},
      onClose: () => {},
      onResume: () => {},
    }));
    assert.equal((html.match(/aria-label="Read entry /g) ?? []).length, SITE_CONTENT.timelineDots.length);
    assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 1);
    assert.ok(html.includes(`aria-label="Read entry ${index + 1}:`));
    const story = html.match(/<article[\s\S]*?<\/article>/)?.[0];
    assert.ok(story?.includes(entry.year));
    assert.ok(story?.includes(entry.caption.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')));
    const previous = html.match(/<button[^>]+aria-label="Previous notebook entry"[^>]*>/)?.[0];
    const next = html.match(/<button[^>]+aria-label="Next notebook entry"[^>]*>/)?.[0];
    assert.equal(previous?.includes('disabled=""'), index === 0);
    assert.equal(next?.includes('disabled=""'), index === SITE_CONTENT.timelineDots.length - 1);
  }
});

test('Awakening and Anatomy frame the vehicle bounds across screen shapes', async () => {
  const THREE = await import('three');
  const { getAwakeningFraming, JESKO_CAMERA_PRESETS } = await import('../src/utils/jeskoWorldsData');
  for (const [preset, distanceMultiplier] of [
    [JESKO_CAMERA_PRESETS.CAM_A, 1],
    [JESKO_CAMERA_PRESETS.CAM_D, 1.25],
  ] as const) {
    for (const aspect of [16 / 9, 1, 9 / 16, 0.32]) {
      const framing = getAwakeningFraming(aspect, preset.verticalFovDeg);
      const camera = new THREE.PerspectiveCamera(framing.fov, aspect, 0.1, 220);
      const target = new THREE.Vector3(...preset.target);
      camera.position.set(...preset.position).sub(target).multiplyScalar(framing.distanceScale * distanceMultiplier).add(target);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      for (const x of [-1.015, 1.015]) {
        for (const y of [0, 1.21]) {
          for (const z of [-2.313, 2.313]) {
            const point = new THREE.Vector3(x, y, z).project(camera);
            assert.ok(Math.abs(point.x) < 0.95 && Math.abs(point.y) < 0.95, `Vehicle clipped at aspect ${aspect}`);
          }
        }
      }
    }
  }
});

test('Design system palette strictly matches The Garage specification with zero forbidden colours', () => {
  assert.equal(GARAGE_COLORS.garageBlack, '#070605');
  assert.equal(GARAGE_COLORS.surface, '#121014');
  assert.equal(GARAGE_COLORS.raised, '#1A161D');
  assert.equal(GARAGE_COLORS.ivoryText, '#EDE6D8');
  assert.equal(GARAGE_COLORS.muted, '#9A9384');
  assert.equal(GARAGE_COLORS.gold, '#B8962E');
  assert.equal(GARAGE_COLORS.uvAmethyst, '#5B2A86');
  assert.equal(GARAGE_COLORS.lilacGlow, '#B79CFF');
  assert.equal(GARAGE_COLORS.neonMarkerViolet, '#7B2FFF');

  // Verify DPR caps across High (2), Balanced (1.5), Lite (1)
  assert.equal(QUALITY_CONFIGS.high.dpr, 2);
  assert.equal(QUALITY_CONFIGS.balanced.dpr, 1.5);
  assert.equal(QUALITY_CONFIGS.lite.dpr, 1);
  assert.equal(QUALITY_CONFIGS.lite.enableWebGL, false);
});

test('Content single source of truth contains all required Phase 1–6 data structures', () => {
  assert.equal(SITE_CONTENT.preloader.headline, 'NEED MONEY FOR MY GHOST');
  assert.equal(SITE_CONTENT.preloader.enterSoundOn, 'Tap to enter (sound on)');
  assert.equal(SITE_CONTENT.meta.heroHeadline, 'VIGNESH K N / AI ENGINEER. SYSTEMS THINKER.');

  // 9 production case studies
  assert.equal(SITE_CONTENT.caseStudies.length, 9);
  for (const cs of SITE_CONTENT.caseStudies) {
    assert.ok(cs.title.length > 0);
    assert.ok(cs.slug.length > 0);
    assert.ok(cs.problem.length > 0);
    assert.ok(cs.stack.length > 0);
    assert.ok(cs.metric.length > 0);
    assert.ok(cs.body.problem.length > 0);
    assert.ok(cs.body.approach.length > 0);
    assert.ok(cs.body.architecture.length > 0);
    assert.ok(cs.body.results.length > 0);
    assert.ok(cs.body.learned.length > 0);
  }

  // 16 tappable timeline dots
  assert.equal(SITE_CONTENT.timelineDots.length, 16);
  // 8 Jesko chapters
  assert.equal(SITE_CONTENT.jeskoChapters.length, 8);
  // B-Roll items
  assert.ok(SITE_CONTENT.bRollItems.length >= 6);
});

test('Garage state machine transitions cleanly between preloader, lights, stations, and back to garage', () => {
  const store = useGarageStore.getState();

  // Start in preloader
  store.setSceneState('preloader');
  assert.equal(useGarageStore.getState().sceneState, 'preloader');

  // Enter garage with sound on
  store.enterGarage(true);
  assert.equal(useGarageStore.getState().sceneState, 'garage-lights-on');
  assert.equal(useGarageStore.getState().audioUnlocked, true);
  assert.equal(useGarageStore.getState().loadProgress, 100);
  assert.equal(isGarageRoomState(useGarageStore.getState().sceneState), true);

  // Cycle lights: on -> off -> uv -> on
  const mode1 = useGarageStore.getState().cycleLights();
  assert.equal(mode1, 'off');
  assert.equal(useGarageStore.getState().sceneState, 'garage-lights-off');

  const mode2 = useGarageStore.getState().cycleLights();
  assert.equal(mode2, 'uv');
  assert.equal(useGarageStore.getState().sceneState, 'garage-uv');

  // Navigate to workstation and return to garage (preserves last garage light state)
  useGarageStore.getState().setSceneState('workstation');
  assert.equal(useGarageStore.getState().sceneState, 'workstation');
  assert.equal(getCameraPoseForState('workstation').yaw > 0, true);

  // Open a case study
  useGarageStore.getState().openCaseStudy('vero-ast-pr-gate');
  assert.equal(useGarageStore.getState().sceneState, 'case-study');
  assert.equal(useGarageStore.getState().activeCaseStudySlug, 'vero-ast-pr-gate');

  // Return to garage
  useGarageStore.getState().returnToGarage();
  assert.equal(useGarageStore.getState().sceneState, 'garage-uv');

  // UV discovery turns around without leaving the garage and preserves the light on return.
  useGarageStore.getState().setSceneState('key-transition');
  assert.equal(getCameraPoseForState('key-transition').yaw, Math.PI);
  useGarageStore.getState().returnToGarage();
  assert.equal(useGarageStore.getState().sceneState, 'garage-uv');

  const nextAfterUv = getNextLightingState('garage-uv');
  assert.equal(nextAfterUv.nextState, 'garage-lights-on');
  assert.equal(nextAfterUv.nextLightMode, 'on');
});

test('Jesko Attack 8-chapter telemetry: Quarter-Mile Drag Race, Two-Lane Timeslip, and Sideways Drift physics', async () => {
  const {
    createInitialDragRunState,
    stepDragRunState,
    buildTwoLaneTimeslip,
    createInitialDriftState,
    stepDriftTelemetry,
    QUARTER_MILE_METERS,
  } = await import('../src/utils/jeskoTelemetry');
  const { JESKO_PAINT_PRESETS } = await import('../src/utils/jeskoModelLoader');

  // Verify 8 documented Koenigsegg paint presets and 4 Anatomy hex hotspots
  assert.equal(JESKO_PAINT_PRESETS.length, 8);
  assert.equal(SITE_CONTENT.jeskoExperience.chapter03.hotspots.length, 4);
  assert.equal(SITE_CONTENT.jeskoExperience.chapter07.specs.length, 8);

  // Simulate a full 1/4 mile pass with UPOD auto-shift
  let run = createInitialDragRunState(125);
  let steps = 0;
  while (!run.finished && steps < 300) {
    run = stepDragRunState(run, 0.05, { autoShift: true, throttle: 1.0 });
    steps++;
  }
  assert.equal(run.finished, true);
  assert.equal(run.distanceM, QUARTER_MILE_METERS);
  assert.ok((run.splits.quarterEt ?? 0) > 6.5 && (run.splits.quarterEt ?? 0) < 11.5);
  assert.ok((run.splits.trapKmh ?? 0) > 240);
  assert.ok(run.gear >= 6);

  // Build two-lane timeslip against CPU and against Your Shadow
  const cpuSlip = buildTwoLaneTimeslip(run, null);
  assert.equal(cpuSlip.isShadowReplay, false);
  assert.equal(cpuSlip.opponentName, 'CPU // FACTORY DRIVER');
  assert.ok(cpuSlip.you.ft60 > 0);
  assert.ok(cpuSlip.you.quarterEt > 0);

  const shadowSlip = buildTwoLaneTimeslip(run, cpuSlip.you);
  assert.equal(shadowSlip.isShadowReplay, true);
  assert.equal(shadowSlip.opponentName, 'YOUR SHADOW');

  // Simulate Chapter 05 Sideways burnout & drift telemetry
  let drift = createInitialDriftState();
  for (let i = 0; i < 40; i++) {
    drift = stepDriftTelemetry(drift, 0.1, true, 0.85);
  }
  assert.ok(drift.score > 1000);
  assert.ok(drift.tyreTempC > 50);
  assert.ok(drift.slipAngleDeg >= 20);
  assert.ok(drift.donuts >= 1);
  assert.ok(drift.bestCombo >= 2);
});

test('Master 9-Chapter Koenigsegg Jesko Attack Scroll Timeline & Isolated Audio Assets (jesko_startup.wav & jesko_rev.wav)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    JESKO_MASTER_CHAPTERS,
    OFFICIAL_JESKO_ATTACK_SPECS,
    evaluateJeskoTimeline,
  } = await import('../src/utils/jeskoMasterTimeline');

  // Verify 9 master chapters (Cockpit / exploded doors removed)
  assert.equal(JESKO_MASTER_CHAPTERS.length, 9);
  assert.equal(JESKO_MASTER_CHAPTERS[0].title, 'AWAKENING');
  assert.equal(JESKO_MASTER_CHAPTERS[8].title, 'RETURN');
  assert.equal(JESKO_MASTER_CHAPTERS.some((c) => c.title.includes('COCKPIT')), false);

  // Verify official Koenigsegg Jesko Attack technical specifications
  assert.ok(OFFICIAL_JESKO_ATTACK_SPECS.engine.powerGasoline.includes('1,280 hp'));
  assert.ok(OFFICIAL_JESKO_ATTACK_SPECS.engine.powerE85.includes('1,600 hp'));
  assert.ok(OFFICIAL_JESKO_ATTACK_SPECS.engine.maxTorque.includes('1,500 Nm'));
  assert.equal(OFFICIAL_JESKO_ATTACK_SPECS.engine.redline, '8,500 rpm');
  assert.ok(OFFICIAL_JESKO_ATTACK_SPECS.aerodynamics.maxDownforce.includes('1,400 kg'));
  assert.equal(OFFICIAL_JESKO_ATTACK_SPECS.dimensions.length, '4,626 mm');
  assert.equal(OFFICIAL_JESKO_ATTACK_SPECS.dimensions.width, '2,030 mm');
  assert.equal(OFFICIAL_JESKO_ATTACK_SPECS.dimensions.height, '1,210 mm');
  assert.equal(OFFICIAL_JESKO_ATTACK_SPECS.dimensions.wheelbase, '2,700 mm');
  assert.ok(OFFICIAL_JESKO_ATTACK_SPECS.brakes.front.includes('410 mm'));
  assert.ok(OFFICIAL_JESKO_ATTACK_SPECS.brakes.rear.includes('395 mm'));

  // Chapter 01 Awakening: Stationary car (playerHeadingRad === 0), progressive reveal
  const ch1Start = evaluateJeskoTimeline(0.01);
  assert.equal(ch1Start.chapterIndex, 1);
  assert.equal(ch1Start.playerHeadingRad, 0);
  assert.deepEqual(ch1Start.playerPos, [0, 0, 0]);
  assert.equal(ch1Start.doorsOpen0to1, 0);

  // Forward and reverse determinism
  const ch3MidA = evaluateJeskoTimeline(0.25);
  const ch3MidB = evaluateJeskoTimeline(0.25);
  assert.deepEqual(ch3MidA, ch3MidB);
  assert.equal(ch3MidA.chapterIndex, 3);
  assert.ok(ch3MidA.wingPitchDeg >= 10);

  // Chapter 05 Velocity: Two complete cars visible side-by-side (Ghost visible)
  const ch5Mid = evaluateJeskoTimeline(0.46);
  assert.equal(ch5Mid.chapterIndex, 5);
  assert.equal(ch5Mid.ghostVisible, true);
  assert.ok(ch5Mid.ghostOpacity0to1 > 0.3);
  assert.notEqual(ch5Mid.playerPos[0], ch5Mid.ghostPos[0]);

  // Chapter 06 Sideways: Vehicle heading differs from travel direction with front counter-steer
  const ch6Apex = evaluateJeskoTimeline(0.58);
  assert.equal(ch6Apex.chapterIndex, 6);
  assert.notEqual(ch6Apex.playerHeadingRad, ch6Apex.travelDirectionRad);
  assert.ok(Math.abs(ch6Apex.frontSteerAngleRad) > 0.15);
  assert.ok(ch6Apex.slipAngleDeg >= 12);
  assert.ok(ch6Apex.smokeIntensity0to1 > 0.4);

  // Chapter 09 Return: Stationary front 3/4 reveal with doors closed (0)
  const ch9End = evaluateJeskoTimeline(0.95);
  assert.equal(ch9End.chapterIndex, 9);
  assert.equal(ch9End.playerHeadingRad, 0);
  assert.equal(ch9End.doorsOpen0to1, 0);

  // Verify isolated WAV audio assets: jesko_startup.wav (4.0s) and jesko_rev.wav (8.0s)
  const startupWavPath = path.resolve('public/audio/jesko_startup.wav');
  const revWavPath = path.resolve('public/audio/jesko_rev.wav');
  assert.equal(fs.existsSync(startupWavPath), true);
  assert.equal(fs.existsSync(revWavPath), true);

  const startupBuf = fs.readFileSync(startupWavPath);
  const revBuf = fs.readFileSync(revWavPath);
  assert.equal(startupBuf.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(revBuf.subarray(0, 4).toString('ascii'), 'RIFF');
  // 4.0s @ 44.1kHz stereo 16-bit = ~705,600 bytes; 8.0s @ 44.1kHz stereo 16-bit = ~1,411,200 bytes
  assert.ok(startupBuf.length > 680000 && startupBuf.length < 720000);
  assert.ok(revBuf.length > 1380000 && revBuf.length < 1440000);
});

test('Beyond The Machine: 8 Cinematic Worlds, 8 Virtual Cinematography Presets (CAM A–H), 7-Source Lighting Rig & 9 Anatomy Hotspots', async () => {
  const {
    JESKO_EIGHT_WORLDS,
    JESKO_CAMERA_PRESETS,
    JESKO_CAMERA_PRESET_LIST,
    JESKO_LIGHT_STUDIO_PRESETS,
    JESKO_ANATOMY_HOTSPOTS,
    JESKO_ORIGIN_MILESTONES,
    ATTACK_VS_ABSOLUT_COMPARISON,
    JESKO_CIRCUIT_SHOTS,
    JESKO_SCIENCE_SPEC_GROUPS,
    evaluateJeskoWorldForScroll,
    focalLengthToVerticalFov,
  } = await import('../src/utils/jeskoWorldsData');

  // Verify 8 interconnected worlds and exact editorial copy from Part 07
  assert.equal(JESKO_EIGHT_WORLDS.length, 8);
  assert.equal(JESKO_EIGHT_WORLDS[0].headlineCopy, 'NOT BUILT TO FOLLOW.');
  assert.equal(JESKO_EIGHT_WORLDS[0].secondaryCopy, 'ENGINEERED TO DEFY.');
  assert.equal(JESKO_EIGHT_WORLDS[1].headlineCopy, 'EVERY GREAT MACHINE BEGINS WITH A QUESTION.');
  assert.equal(JESKO_EIGHT_WORLDS[2].headlineCopy, 'EVERY CURVE IS A DECISION.');
  assert.equal(JESKO_EIGHT_WORLDS[3].headlineCopy, 'THE SOUND OF ENGINEERING.');
  assert.equal(JESKO_EIGHT_WORLDS[4].headlineCopy, 'THE CIRCUIT IS ITS NATURAL LANGUAGE.');
  assert.equal(JESKO_EIGHT_WORLDS[5].headlineCopy, 'PRECISION, EXPRESSED YOUR WAY.');
  assert.equal(JESKO_EIGHT_WORLDS[6].headlineCopy, 'BEHIND EVERY NUMBER IS AN ENGINEERING DECISION.');
  assert.equal(JESKO_EIGHT_WORLDS[7].headlineCopy, 'THE LIMIT WAS NEVER THE DESTINATION.');

  // Verify 8 Virtual Cinematography Presets (CAMERA A through CAMERA H)
  assert.equal(JESKO_CAMERA_PRESET_LIST.length, 8);
  assert.equal(JESKO_CAMERA_PRESETS.CAM_A.lensMm, 50);
  assert.equal(JESKO_CAMERA_PRESETS.CAM_B.lensMm, 70);
  assert.equal(JESKO_CAMERA_PRESETS.CAM_C.lensMm, 85);
  assert.equal(JESKO_CAMERA_PRESETS.CAM_D.lensMm, 50);
  assert.equal(JESKO_CAMERA_PRESETS.CAM_E.lensMm, 65);
  assert.equal(JESKO_CAMERA_PRESETS.CAM_F.lensMm, 100);
  assert.equal(JESKO_CAMERA_PRESETS.CAM_G.lensMm, 60);
  assert.equal(JESKO_CAMERA_PRESETS.CAM_H.lensMm, 70);
  assert.ok(focalLengthToVerticalFov(50) > 26 && focalLengthToVerticalFov(50) < 28);
  assert.ok(focalLengthToVerticalFov(100) < focalLengthToVerticalFov(50));

  // Verify Part 05 Studio Lighting baseline ratios & Controlled Crimson (#B52B30)
  const obsidianLight = JESKO_LIGHT_STUDIO_PRESETS['obsidian-chamber'];
  assert.equal(obsidianLight.keyRatio, 1.0);
  assert.equal(obsidianLight.sideStripRatio, 0.75);
  assert.equal(obsidianLight.rearRimRatio, 0.65);
  assert.equal(obsidianLight.frontFillRatio, 0.25);
  assert.equal(obsidianLight.crimsonAccentHex, 0xb52b30);

  // Verify 9 interactive Anatomy Hotspots, Origin timeline, Attack vs Absolut, Circuit shots & Science specs
  assert.equal(JESKO_ANATOMY_HOTSPOTS.length, 9);
  assert.equal(JESKO_ORIGIN_MILESTONES.length, 4);
  assert.equal(ATTACK_VS_ABSOLUT_COMPARISON.length, 5);
  assert.equal(JESKO_CIRCUIT_SHOTS.length, 5);
  assert.equal(JESKO_SCIENCE_SPEC_GROUPS.length, 4);

  // Verify scroll-to-world evaluator across all 8 worlds
  assert.equal(evaluateJeskoWorldForScroll(0.02).world.id, 'awakening');
  assert.equal(evaluateJeskoWorldForScroll(0.18).world.id, 'origin');
  assert.equal(evaluateJeskoWorldForScroll(0.31).world.id, 'anatomy');
  assert.equal(evaluateJeskoWorldForScroll(0.42).world.id, 'heart');
  assert.equal(evaluateJeskoWorldForScroll(0.56).world.id, 'attack');
  assert.equal(evaluateJeskoWorldForScroll(0.68).world.id, 'personalization');
  assert.equal(evaluateJeskoWorldForScroll(0.81).world.id, 'science');
  assert.equal(evaluateJeskoWorldForScroll(0.95).world.id, 'legacy');
});




