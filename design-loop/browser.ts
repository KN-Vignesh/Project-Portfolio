import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const VIEWPORT = { width: 1440, height: 900 };
const SCENES = [
  { id: 'garage', route: '/?scene=garage' },
  { id: 'jesko', route: '/?scene=jesko&chapter=1' },
] as const;

export interface LocalSceneCapture {
  id: (typeof SCENES)[number]['id'];
  route: string;
  title: string;
  capturedAt: string;
  screenshot: string;
  viewport: typeof VIEWPORT;
  document: {
    width: number;
    height: number;
    scrollWidth: number;
    scrollHeight: number;
    canvas: Array<{ x: number; y: number; width: number; height: number }>;
    landmarks: Array<{
      tag: string;
      className: string;
      bounds: { x: number; y: number; width: number; height: number };
      style: {
        position: string;
        color: string;
        backgroundColor: string;
        fontFamily: string;
        fontSize: string;
        opacity: string;
        zIndex: string;
      };
    }>;
    media: Array<{ tag: string; paused: boolean; muted: boolean; volume: number; readyState: number }>;
  };
  pageErrorCount: number;
}

export function validateLocalBaseUrl(value: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('DESIGN_LOOP_BASE_URL must be a valid local URL.');
  }
  if (!['http:', 'https:'].includes(url.protocol) ||
      !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
      url.username || url.password) {
    throw new Error('Browser capture is restricted to localhost; remote URLs are not allowed.');
  }
  return url;
}

export async function captureLocalScenes(
  baseUrl: string,
  outputDirectory: string,
): Promise<LocalSceneCapture[]> {
  const origin = validateLocalBaseUrl(baseUrl);
  await mkdir(outputDirectory, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const captures: LocalSceneCapture[] = [];

  try {
    const context = await browser.newContext({ viewport: VIEWPORT, reducedMotion: 'reduce' });
    for (const scene of SCENES) {
      const page = await context.newPage();
      let pageErrorCount = 0;
      page.on('pageerror', () => {
        pageErrorCount += 1;
      });

      const target = new URL(scene.route, origin);
      await page.goto(target.toString(), { waitUntil: 'domcontentloaded', timeout: 45_000 });
      await page.locator('#root').waitFor({ state: 'visible', timeout: 20_000 });
      if (scene.id === 'jesko') {
        const preIgnitionLayer = page.locator('[data-testid="jesko-pre-ignition-layer"]');
        await preIgnitionLayer.waitFor({ state: 'visible', timeout: 90_000 });
        await page.locator('[data-testid="jesko-skip-intro-btn"]').click();
        await preIgnitionLayer.waitFor({ state: 'hidden', timeout: 15_000 });
      }
      await page.waitForTimeout(1200);
      await page.evaluate(() => document.fonts.ready);

      const screenshotFile = path.join(outputDirectory, `${scene.id}.png`);
      await page.screenshot({ path: screenshotFile, animations: 'disabled' });
      const documentMetrics = await page.evaluate<LocalSceneCapture['document']>(`(() => {
        const bounds = (element) => {
          const rect = element.getBoundingClientRect();
          return {
            x: Math.round(rect.x),
            y: Math.round(rect.y),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          };
        };
        const landmarks = Array.from(document.querySelectorAll('h1, h2, button, nav, main, canvas'))
          .slice(0, 60)
          .map((element) => {
            const style = getComputedStyle(element);
            return {
              tag: element.tagName.toLowerCase(),
              className: typeof element.className === 'string' ? element.className : '',
              bounds: bounds(element),
              style: {
                position: style.position,
                color: style.color,
                backgroundColor: style.backgroundColor,
                fontFamily: style.fontFamily,
                fontSize: style.fontSize,
                opacity: style.opacity,
                zIndex: style.zIndex,
              },
            };
          });
        const media = Array.from(document.querySelectorAll('audio, video')).map((element) => ({
          tag: element.tagName.toLowerCase(),
          paused: element.paused,
          muted: element.muted,
          volume: element.volume,
          readyState: element.readyState,
        }));
        return {
          width: window.innerWidth,
          height: window.innerHeight,
          scrollWidth: document.documentElement.scrollWidth,
          scrollHeight: document.documentElement.scrollHeight,
          canvas: Array.from(document.querySelectorAll('canvas')).map(bounds),
          landmarks,
          media,
        };
      })()`);

      captures.push({
        id: scene.id,
        route: target.pathname + target.search,
        title: await page.title(),
        capturedAt: new Date().toISOString(),
        screenshot: path.basename(screenshotFile),
        viewport: VIEWPORT,
        document: documentMetrics,
        pageErrorCount,
      });
      await page.close();
    }
    await context.close();
  } finally {
    await browser.close();
  }

  return captures;
}
