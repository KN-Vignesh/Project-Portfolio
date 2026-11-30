# Local Design Review Loop

This workflow compares an implementation with a **locally authored JSON rubric**. It does not browse external sites, fetch assets, infer measurements, or call an AI provider. Measurements must be recorded with their source and method; items that cannot be measured remain `UNRESOLVED`.

## Run

Capture the local Garage and Jesko pages without using external reference URLs:

```sh
npm run design-loop:capture
```

The capture command only accepts localhost URLs. It writes screenshots and layout/media metrics to the ignored `design-loop/runs/` directory. It does not record page text or send screenshots to a remote service.

1. Copy `rubric.example.json` and fill in observations you have permission to use.
2. For each observable item, add a `target` with a repository-relative file path, the exact existing text, and the exact replacement text. The replacement text must contain the observed value; the tool never translates or guesses code values.
3. Generate and inspect a plan without changing source:

   ```sh
   npm run design-loop -- run --rubric design-loop/rubric.json
   ```

4. Review the JSON plan under `design-loop/runs/<run-id>/`. To approve the plan for the current rubric and apply its exact replacements:

   ```sh
   npm run design-loop -- run --rubric design-loop/rubric.json --approve
   ```

Use `--max-iterations 1..50` to lower the run limit. The limit defaults to 50. The process stops early when every rubric item validates. If no safe change can address remaining unresolved items, it stops and asks for better capture evidence rather than repeating guesses.

## Rubric shape

Each item has an id, a dimension (`visual`, `sound`, `camera`, or `lighting`), an element, a property, and an observation. Items are planned in rubric order, so put the highest-priority items first. The plan includes an explicit priority number, target file, element/property, and expected value:

```json
{
  "id": "garage-background-color",
  "dimension": "visual",
  "element": "garage background",
  "property": "background color",
  "observation": {
    "status": "observed",
    "value": "<directly observed value>",
    "source": "<evidence source>",
    "method": "<measurement method>",
    "observedAt": "<ISO-8601 timestamp>"
  },
  "target": {
    "file": "src/index.css",
    "findText": "--garage-background: <current value>;",
    "replaceText": "--garage-background: <directly observed value>;"
  }
}
```

This is a schema example, not a measured value; replace every placeholder with captured evidence before running it. For unavailable measurements, use `{"status":"unresolved","reason":"..."}` and omit the target. An observation without an exact local target is reported as unresolved.

## Agents and safety

- **Capture** validates the supplied observations, reads only named local text files, and writes a JSON capture spec for each iteration.
- **Planner** creates an ordered exact-text plan and carries unresolved validation items forward as feedback.
- **Executor** only writes when `--approve` is present. It only replaces one unique exact text match in an existing, allowed repository file. It cannot run commands, install packages, fetch files, or edit protected configuration, credentials, lockfiles, generated output, or workflow files.
- **Validator** checks each observed target and reports PASS/FAIL/UNRESOLVED plus a 0–100 score per dimension. A dimension with no measurable items has a `null` score.

Each run stores captures, plans, execution results, per-item validation, scores, and a summary in the ignored `design-loop/runs/` directory. `CHANGELOG.md` records an iteration row. The pipeline has no external credentials and never logs or downloads reference-site content.
