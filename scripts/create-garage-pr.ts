import 'dotenv/config';
import { execFileSync } from 'node:child_process';

const REPO = process.env.GUARDIAN_PORTFOLIO_REPO || 'KN-Vignesh/Project-Portfolio';
const BASE_BRANCH = process.env.GUARDIAN_PORTFOLIO_BASE_BRANCH || 'Garage';
const HEAD_BRANCH = process.env.PR_HEAD_BRANCH || 'feat/jesko-8-world-experience';

const PR_TITLE =
  'feat(garage): 8-World Koenigsegg Jesko Attack experience, audio engine fix & Node v22 Cloud Run entry';

const PR_BODY = `## Summary
Merges the complete **Koenigsegg Jesko Attack — Beyond The Machine** 8-World interactive 3D digital experience into the \`${BASE_BRANCH}\` branch.

### Key Changes
1. **8-World Interactive 3D Digital Experience (\`src/components/JeskoExperience.tsx\`, \`src/utils/jeskoWorldsData.ts\`)**
   - preserves the authentic 2023 Koenigsegg Jesko Attack 3D asset pipeline (\`src/utils/jeskoModelLoader.ts\`) unchanged.
   - Implements Worlds 01–08 (*Mystery, Revelation, Heritage, Engineering, Power, Performance, Configuration Studio, Immortality*) with calibrated spherical camera orbit damping and responsive portrait FOV on mobile viewports.
2. **Startup & Flat-Plane V8 Rev Audio Engine (\`src/utils/audio.ts\`, \`src/components/JeskoExperience.tsx\`)**
   - Unlocks Web Audio API synchronously inside the user gesture (\`startIgnitionHoldAudio\`) and plays decoded \`/audio/jesko_startup.wav\` and \`/audio/jesko_rev.wav\` \`AudioBuffer\`s layered with procedural flat-plane V8 harmonic synthesis.
   - Adds a dedicated **Rev V8** trigger in the top header bar and removes duplicate pointer/mouse listeners on \`#igniteBtn\`.
3. **Cloud Run Node.js v22 Native TypeScript Compatibility (\`server.ts\`, \`src/utils/portfolioKnowledgeEngine.ts\`, \`src/data/portfolioData.ts\`)**
   - Uses explicit \`.ts\` module extensions and \`import type\` declarations so \`node server.ts\` starts cleanly in production on Node.js v22 without \`ERR_MODULE_NOT_FOUND\`.
4. **Guardian Base Branch Configuration (\`guardian/config.ts\`, \`guardian/github.ts\`, \`guardian/types.ts\`)**
   - Targets \`${BASE_BRANCH}\` as the default base branch instead of \`main\`.
`;

async function main(): Promise<void> {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.error(
      'Missing GITHUB_TOKEN environment variable. Set GITHUB_TOKEN in the AI Studio Secrets / Environment Variables panel and re-run `npm run pr:garage`.'
    );
    process.exit(1);
  }

  const authRemoteUrl = `https://x-access-token:${token}@github.com/${REPO}.git`;

  console.log(`Pushing ${HEAD_BRANCH} to ${REPO} (targeting base branch '${BASE_BRANCH}')...`);
  execFileSync('git', ['push', authRemoteUrl, `HEAD:refs/heads/${HEAD_BRANCH}`, '--force'], {
    stdio: 'inherit',
  });

  const apiBase = `https://api.github.com/repos/${REPO}`;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  // Check if an open PR already exists for HEAD_BRANCH -> BASE_BRANCH
  const [owner] = REPO.split('/');
  const existingRes = await fetch(
    `${apiBase}/pulls?state=open&head=${encodeURIComponent(`${owner}:${HEAD_BRANCH}`)}&base=${encodeURIComponent(BASE_BRANCH)}`,
    { headers }
  );

  if (existingRes.ok) {
    const existingPrs = (await existingRes.json()) as Array<{ number: number; html_url: string }>;
    if (existingPrs.length > 0) {
      console.log(`Updated existing Pull Request #${existingPrs[0].number}: ${existingPrs[0].html_url}`);
      return;
    }
  }

  const createRes = await fetch(`${apiBase}/pulls`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      title: PR_TITLE,
      head: HEAD_BRANCH,
      base: BASE_BRANCH,
      body: PR_BODY,
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`GitHub PR creation failed (${createRes.status}): ${errText}`);
  }

  const pr = (await createRes.json()) as { number: number; html_url: string };
  console.log(`Successfully created Pull Request #${pr.number} -> ${BASE_BRANCH}: ${pr.html_url}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
