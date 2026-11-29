# AI Log

This log records how AI tools were used in the MixMate project: what was asked, what the AI produced and which decisions came out of it.

Each entry contains:
- **Tool** - the AI tool and model used,
- **Request** - what the author asked for (summary),
- **Output** - files the AI created or changed,
- **Findings / decisions** - what the AI suggested or decided, and what is left for the author,

> Work done before 2026-11-08 (the initial `docs/project.md`, `docs/DESIGN.md` and `agents/claude.md`) is not recorded here. The author can add it later.

---

## 2026-11-08 - Review of project docs; initiative, epics and user stories

**Tool:** Claude Code (Claude Opus 5.5), VS Code extension

**Request:** Review `docs/project.md` and `docs/DESIGN.md` and suggest changes. Create an AI log. As the teacher's next assignment, write the initiative, epics and user stories, using the format from the lecture example (initiative with a measurable target → epic → user story → tasks).

**Output:**
- `docs/BACKLOG.md` - initiative with a measurable target, 7 epics, 19 user stories with acceptance criteria and MoSCoW priority.
- `docs/AI_LOG.md` - this log.
- `CLAUDE.md` (project root) - imports `agents/claude.md`. Claude Code loads `CLAUDE.md` automatically but not `agents/claude.md`, so before this change the project instructions were not used.
- `agents/claude.md` - fixed the path `project.md` → `docs/project.md` and added a rule to keep this log updated.

**Review findings (not applied to `project.md` / `DESIGN.md`; for the author to decide):**
1. Angular version: the docs say Angular 21 LTS, but the project has Angular 22.1.7 installed.
2. The success criterion ("within a few seconds") cannot be measured. A measurable version is used as the initiative target in `BACKLOG.md`.
3. Staple ingredients (ice, water) are missing from the matching logic. Without them, many cocktails would be "missing one ingredient: ice". Added as US-1.2.
4. The recipe dataset is real work that is not planned anywhere: how many cocktails, where the recipes come from, the image source and licence. Added as epic E1.
5. Photos need Capacitor Filesystem. The Camera plugin returns a temporary file, and storing images as base64 in Preferences is not suitable. One photo per cocktail is enough.
6. The Capacitor `appId` is still `io.ionic.starter`. It should be changed before the Android platform is added.
7. Minor points:
   - the "missing one ingredient" (docs) and "almost available" (`agents/claude.md`) labels are not consistent,
   - "settings" are meant to be persisted, but no settings are defined,
   - `amount: number` cannot express "top up with soda",
   - `blend` appears in `DESIGN.md` but not in `project.md`,
   - the UI language is not specified.

**Decisions made by the AI (to be confirmed by the author):**
- Initiative metric: time needed to find a cocktail the user can make; target under 60 s for 4 of 5 test users, by the end of the winter semester 2026/27.
- Dataset size of at least 30 cocktails (US-1.1).
- Browsing the catalogue is Should, and the method filter is Could. Everything listed as MVP in `project.md` is Must.
- The backlog is in English, like the other docs.

---

## 2026-11-08 - Applying the review findings

**Tool:** Claude Code (Claude Opus 5.5), VS Code extension

**Request:** Fix the review findings from the previous entry.

**Output:**
- `docs/project.md`:
  - Angular 22,
  - UI language English,
  - Filesystem required for photos, one photo per cocktail,
  - dataset requirements (at least 30 cocktails based on the IBA list, image licences recorded in `docs/DATA_SOURCES.md`),
  - `blend` added to the methods,
  - "settings" removed,
  - measurable success criterion.
- `docs/DESIGN.md`:
  - `Ingredient.staple`,
  - optional `RecipeIngredient.amount`,
  - default timer duration per method,
  - `UserState.cocktailPhotos`,
  - new "Dataset content" section,
  - staples in the matching logic and the Ingredients screen,
  - photo storage with Filesystem (`Directory.Data`),
  - "settings" removed.
- `agents/claude.md`:
  - Angular 22,
  - English UI,
  - Preferences + Filesystem,
  - staples in the matching logic,
  - label "MISSING ONE INGREDIENT" (was "ALMOST AVAILABLE"),
  - "settings" removed.
- `capacitor.config.ts` - `appId` changed to `sk.mixmate.app`, `appName` to `MixMate`.
- `docs/BACKLOG.md` - `blend` added to US-4.4, `docs/DATA_SOURCES.md` named in US-1.1.

**Decisions:**
- UI language English (chosen by the author).
- Keep Angular 22 (the installed version) and update the docs, instead of downgrading to 21.
- Remove "settings" instead of defining them, because no setting is needed for the MVP.
- Keep `blend` and add it to `project.md`.
- `appId` `sk.mixmate.app` (chosen by the AI; change it before `npx cap add android` if you prefer another one).
- Default timer: shake 15 s, stir 30 s, no timer for build/blend unless the recipe sets one.

---

## 2026-11-08 - SPEC.md and DESIGN.md in the course format

**Tool:** Claude Code (Claude Opus 5.5), VS Code extension

**Request:** Following the teacher's instructions, create a requirements specification (`SPEC.md`) and a design document (`DESIGN.md`). The specification follows the structure from the lecture: problem, users and roles, features (numbered, one sentence each, from the user's point of view), constraints, out of scope, open questions. The design document covers the data model, the API and the structure, with no implementation yet.

**Output:**
- `SPEC.md` (new, project root) - replaces `docs/project.md`:
  - problem, users and roles,
  - 19 features numbered 1.1-7.2 with MoSCoW priority,
  - constraints and out of scope with reasons,
  - decided and open questions,
  - success criterion,
  - acceptance criteria for each feature (the test plan).
- `DESIGN.md` (moved from `docs/` to the project root and rewritten):
  - routes and screens mapped to SPEC features,
  - data model including `CocktailMatch` and example JSON,
  - matching logic with an example,
  - project structure,
  - service interface table (the internal API),
  - Preferences keys and photo file naming,
  - plugins to install,
  - edge cases,
  - test plan mapped to features.
- `docs/project.md` - deleted. Its content now lives in `SPEC.md` and remains in the git history.
- `docs/BACKLOG.md` - acceptance criteria moved to `SPEC.md`. The stories link to SPEC by number, and the epics table lists the SPEC features.
- `agents/claude.md` - points to `SPEC.md` and `DESIGN.md`, and adds the course workflow (the human owns SPEC and approves the design; the agent implements one feature at a time).

**Decisions:**
- Feature numbers in SPEC match the user story numbers in the backlog (feature 3.2 = US-3.2), so the acceptance criteria are written only once, in SPEC.
- `SPEC.md` and `DESIGN.md` are in the project root, as on the lecture slide. `BACKLOG.md` and `AI_LOG.md` stay in `docs/`.
- New decisions recorded in SPEC "Decided questions":
  - the staples are ice and water only,
  - the user's photo is shown only in the detail,
  - amounts are in ml.
- Open questions left for the author:
  - ingredient granularity (lime vs lime juice),
  - the image source,
  - whether iOS is needed for the final presentation.
- Design choices proposed by the AI (for the author to approve):
  - tabs plus a detail route outside the tabs,
  - JSON bundled with the app and loaded once at startup,
  - photo file name `<cocktail-id>-<timestamp>.jpeg`, so a cached old image is not shown.

---

## 2026-11-08 - Answering the open questions in SPEC.md

**Tool:** Claude Code (Claude Opus 5.5), VS Code extension

**Request:** The author answered the three open questions:
- Ingredient granularity: keep it simple.
- Images: keep it simple, take them from the web.
- iOS: the author has an iPhone, no Mac, and their previous Android phone (reasonably new, no longer in use). They would like to run the app on the iPhone somehow. The teacher has no platform requirement.

**Output:**
- `SPEC.md`:
  - the three answers moved to "Decided questions", and "Open questions" is now empty,
  - the platform constraint changed to a native Android app plus an iPhone PWA,
  - new "out of scope" row: native iOS app and store publishing,
  - images downloaded from the web with the source URL recorded (no licence checks),
  - acceptance criteria for 1.1, 5.2 and 7.2 updated.
- `DESIGN.md`:
  - new section 11 "Platforms and delivery" (Android APK, iPhone PWA on static hosting),
  - plugin table shows the web/PWA behaviour of each plugin,
  - photo display differs per platform,
  - ingredient and image rules in the dataset,
  - manual PWA tests,
  - sections 11-12 renumbered to 12-13.
- `agents/claude.md` - the technology stack describes the two delivery forms. Every feature must also work in the browser.

**Decisions:**
- Ingredients: a fresh fruit also covers its juice, and varieties of one spirit are one ingredient (rum, whiskey). Sweet and dry vermouth stay separate. There are no substitutes and no hierarchy.
- Images: downloaded from the web and shipped with the app (offline), with the source URL recorded. Licences are not checked, because the app is not published.
- iPhone gets a PWA, because a native iOS build needs a Mac and a paid Apple Developer account. Cloud macOS builds and sideloading tools were not chosen, because they are too complex for this project.
- The PWA cannot vibrate (iOS does not allow vibration from web apps), so the timer end is shown on screen. Haptics works in the Android app.
- Capacitor 8 needs Android 7.0 (API 24) or newer, as checked in the Capacitor Android template.
- New dependency planned: `@angular/pwa` (official Angular package).

---

## 2026-11-08 - Implementation step 1: matching logic (features 1.2, 3.1, 3.2)

**Tool:** Claude Code (Claude Sonnet 5.5), VS Code extension

**Request:** Start the implementation (this is the "agent implements" step after the author approved `SPEC.md` and `DESIGN.md`). The author also asked whether the Angular MCP server would help and why it does not connect.

**Output:**
- `src/app/core/models/` - `ingredient.ts`, `cocktail.ts`, `cocktail-match.ts` (the types from DESIGN.md, section 5).
- `src/app/core/services/cocktail-matcher.spec.ts` - 8 tests, written first (test-driven development).
- `src/app/core/services/cocktail-matcher.ts` - pure function `matchCocktail(cocktail, availableIds, stapleIds)`.
- `agents/claude.md` - note about the required Node.js version.

**Verification:**
- Test written first failed because the module did not exist, then passed after the implementation: 10 of 10 tests pass (8 new, 2 existing).
- `ng build` and `ng lint` pass.

**Decisions:**
- The matching is a plain exported function, not a class. The Angular service `CocktailMatcherService` (DESIGN.md, section 8) comes later, when the services it depends on exist. It will only call this function.
- The function takes the staple IDs as a parameter, so it stays independent of `IngredientService`.

**Problem found:** `ng test` did not start with Node v24.12.0, because Angular CLI 22 needs Node 24.15 or newer. The same error is why the `angular-cli` MCP server shows "Failed". Node 24.19.0 is already installed through nvm. It was used only for the commands in this session, and the global Node version was not changed.

---

## 2026-11-08 - Follow-up: MCP servers stopped working after `nvm use`

**Tool:** Claude Code (Claude Sonnet 5.5), VS Code extension

**Request:** After the previous step the author switched Node with `nvm use 24.19.0` (as the AI had advised), and now no MCP server connects.

**Findings:**
- The nvm folder `v24.19.0` is an incomplete install. It contains only `node.exe`, with no `npm`, `npx` or `node_modules`. After the switch, `npx` no longer exists. Both `npx`-based servers (`angular-cli`, `chrome-devtools-mcp`) therefore close immediately.
- The AI's mistake: it advised `nvm use 24.19.0` without checking that the install was complete. Its earlier test runs worked only because they combined the `node.exe` of 24.19.0 with the `npx` of 24.12.0 through `PATH`.
- `chrome-devtools-mcp` also needs Chrome running with a debugging port (`--browser-url=http://127.0.0.1:9222`). Nothing listens on that port now. This may be a second reason for its failure, which could only be checked after `npx` works again.

**Output:** `agents/claude.md` - the Node note now says to check `npx -v` and records the broken `v24.19.0` folder.

**Fix (done by the author, in an elevated terminal):** `nvm use 24.12.0`, `nvm uninstall 24.19.0`, `nvm install 24.19.0`, `nvm use 24.19.0`, then check `node -v`, `npm -v`, `npx -v`.

---

## 2026-11-08 - Implementation step 2: dataset (feature 1.1, without images)

**Tool:** Claude Code (Claude Sonnet 5.5), VS Code extension

**Request:** Continue the implementation with the recipe and ingredient dataset. The author also allowed the AI to make git commits with its own commit messages.

**Output:**
- `src/assets/data/ingredients.json` - 33 ingredients in the 8 categories from DESIGN.md. Ice and water are staples.
- `src/assets/data/cocktails.json` - 32 cocktails (shake, stir, build and blend) with amounts, units and numbered steps.
- `src/app/core/data/dataset.spec.ts` - 14 tests that validate the two JSON files.
- `tsconfig.json` - `resolveJsonModule`, so the JSON can be imported by the app and by tests.
- `DESIGN.md` - the example recipe now matches the real dataset (`orange` instead of `orange-peel`).

**Verification:**
- The test was written first and failed because the JSON files did not exist.
- After the data was added, all 24 tests pass, and `ng build` and `ng lint` pass.
- Mutation check: a deliberately wrong ingredient id and a wrong cocktail id made 3 tests fail, and the messages name the broken recipe. The data was then restored (the file was identical to the backup).

**Decisions:**
- Ingredient rules from SPEC are applied: lime, lemon, orange and grapefruit also cover their juice (the display name says "or lime juice"). Pineapple and cranberry juice are separate ingredients, because nobody squeezes them fresh. Vermouths and sparkling wine are in the category "other".
- 32 cocktails, mainly from the IBA list. Gin and Tonic is a classic added for beginners, and to the AI's knowledge it is not on the IBA list.
- No cocktail sets `preparationTimeSeconds`, so the defaults from DESIGN.md apply (shake 15 s, stir 30 s).

**Not done / for the author to check:**
- Feature 1.1 is not complete. The cocktail images and `docs/DATA_SOURCES.md` are still missing. `image` paths already point to `assets/images/cocktails/<id>.jpg`, and the files will be added in the next step.
- The recipes were written from the AI's knowledge of the IBA recipes. They were not compared with the official IBA website. Please spot-check a few of them before the presentation.

---

## 2026-11-08 - Implementation step 3: cocktail images (completes feature 1.1)

**Tool:** Claude Code (Claude Sonnet 5.5), VS Code extension

**Request:** Finish feature 1.1 (the images and the recorded sources).

**Output:**
- `src/assets/images/cocktails/` - 32 JPEG images, one per cocktail (about 5.5 MB in total).
- `docs/DATA_SOURCES.md` - for every image the Wikimedia Commons file page, the author and the licence, plus a note about the recipes.
- `src/app/core/data/images.spec.ts` - 5 tests: the file exists, it is a real JPEG, its size is 5-500 KB, its source is recorded, and no two cocktails share a file.
- `tsconfig.spec.json` - Node types for the test (`@types/node` was already installed, so no new dependency).
- `DESIGN.md` - the image rules (size, format, uniqueness) are written down.

**How:** a one-off script (kept outside the repository) took the lead image of the English Wikipedia article of each cocktail as a 600 px wide thumbnail and read its licence from Wikimedia Commons. The downloaded files were put in a separate temporary folder, and only files that passed the tests were copied into the project. The author's e-mail was not sent anywhere. The requests used a generic user agent.

**Verification:**
- The test was written first and failed (images and `DATA_SOURCES.md` missing).
- After the images were added: 29 of 29 tests pass, and `ng build` and `ng lint` pass.
- Mutation check: a fake "image" (an error page saved as a `.jpg`) failed two tests, and a duplicated image failed another one. The files were then restored (identical to the downloads).
- The AI looked at all 32 images.

**Decisions:**
- 4 images from the articles were replaced with other Commons photos:
  - Dark 'n' Stormy was 1.3 MB,
  - Vodka Martini was the same file as Dry Martini,
  - Gin Fizz was a blurred photo with a hand in it,
  - Long Island Iced Tea was too dark.
- The final Gin Fizz is a foamy fizz with mint, so it looks more like a Ramos Fizz than the IBA Gin Fizz. The Vodka Martini photo has a hand holding the glass. Both are acceptable for now and can be replaced later.
- No image conversion tools exist on this machine (no Python, no ImageMagick). Only JPEG sources can be used, and the images are not resized further.
- The images are CC BY, CC BY-SA, CC0 or public domain. The licences were recorded but not checked beyond that, because the app is not published (SPEC.md). Before publishing, the attribution must be shown in the app.

**For the author to check:** the quality of the images in the app (some have a cluttered background, for example Screwdriver, Sea Breeze and White Russian). The photos with the weakest fit are listed under Decisions.

---

## 2026-11-17 - Multi-agent pipeline (implementer, verifier, /implement)

**Tool:** Claude Code (Claude Sonnet 5.5), VS Code extension

**Request:** The teacher gave four example files (an `implementer` agent, a `verifier` agent, an `/implement` skill, and a design document for a different project) and asked for multi-agent development. Build something similar for MixMate.

**Output:**
- `.claude/agents/implementer.md` (Sonnet) - implements one step of the design, test-first, and returns an Implementation Report.
- `.claude/agents/verifier.md` (Opus, read-only, fresh context) - runs tests, build and lint itself, compares the diff with the design and the SPEC acceptance criteria, and returns a Verification Report.
- `.claude/skills/implement/SKILL.md` - the orchestrator: validate the design, record the base commit, implement, verify, route the verdict, and hand off.
- `DESIGN.md` - new sections the pipeline needs: goal and scope (section 1), authoritative commands (13.1), implementation order with 11 numbered steps (14), and risks (15).
- `agents/claude.md` - describes the pipeline, and lists the Angular 22 conventions from the Angular CLI best-practices guide (the subagents cannot call the Angular MCP server).

**What was changed compared with the teacher's example:**
- The commands are the Angular ones (`npx ng test --watch=false`, `npx ng build`, `npx ng lint`) and are fixed in DESIGN.md.
- The implementer works test-first, may add a dependency only if the step names it, and must not commit or edit SPEC, DESIGN or the AI log.
- The verifier also checks the SPEC acceptance criteria of the step, and says which ones only the author can check by hand. Its report has one extra line for this.
- A step must be `open` and the earlier steps must be done. Every run is exactly one step, never the whole document.
- The orchestrator runs `git add -A` before the diff, because a plain `git diff` does not show new files.
- There is no pull request in this project, so after a PASS the orchestrator commits (the author allowed commits), marks the step `done` in DESIGN.md and writes the AI log entry. It never pushes.
- The skill has `disable-model-invocation: true`, so it only runs when the author types `/implement`, because it commits.

**Decisions (to be confirmed by the author):**
- The 11 steps follow the vertical slice from `agents/claude.md`: services first (2-4), then the screens (5-8), then timer, camera and delivery (9-11). Step 1 (models, matching, dataset, images) is marked done.
- Risk R5 is written down: unit tests, build and lint cannot show that a screen looks right, so the author still checks the UI manually.

**Not verified:** the pipeline has not been run yet. Project agents and skills are loaded when a session starts, so the session has to be restarted before `/implement DESIGN.md 2` can be tried.

---

## 2026-11-17 - First pipeline run: `/implement DESIGN.md 2` (data services)

**Tool:** Claude Code, three roles: orchestrator (Claude Sonnet 5.5, the `/implement` skill), `implementer` (Sonnet) and `verifier` (Opus, fresh context, read-only).

**Request:** The author ran `/implement DESIGN.md 2`, which is DESIGN.md implementation step 2: `IngredientService` and `CocktailService` (logic of SPEC features 2.1, 2.4, 4.3, 4.4).

**Round log:**
1. Orchestrator: step 0 passed (all required sections present, step 1 `done`, step 2 `open`, clean tree, Node and `npx` working). BASE = `be7183c`.
2. Implementer, round 1: status complete. 4 new files, 55 tests, build and lint green.
3. Orchestrator: `git add -A`, diff of 4 files (261 lines) passed to a new verifier.
4. Verifier, round 1: **PASS**. It ran the tests, build and lint itself (55 tests, exit 0, exit 0), and found the plan fully followed.

**Output:** `src/app/core/services/ingredient.service.ts`, `cocktail.service.ts` and their `.spec.ts` files (26 new tests). Commit `feat: add ingredient and cocktail data services`.

**Deviations from the plan (reported by the implementer, accepted by the verifier):**
- File names were not given in the design: `ingredient.service.ts`, `cocktail.service.ts`.
- `IngredientService.listByCategory` takes an optional search query, and the type `IngredientGroup` is exported. Neither is in DESIGN.md section 8. The reason is that the Ingredients page (step 5) can then combine search and grouping without repeating the filter.

**Verifier findings (not fixed in this run):**
1. Minor: `search(query = '')` in both services handles `undefined` but not `null`. The value of Ionic's `ion-searchbar` can be `null`. The compiler will force steps 5 and 8 to handle it, but those steps should do it deliberately.
2. Info: the extra `listByCategory(query)` and `IngredientGroup` should be written into DESIGN.md section 8 if the author accepts them. The orchestrator did not change the design, because that is the author's decision.

**SPEC acceptance criteria:** the data side of 1.2, 2.1, 2.4, 4.3 and 4.4 is proven by tests. The screens (messages, filtering while typing, filter control) are for steps 5 and 8, and the author checks them manually. Nothing in this step can be checked by hand yet.

**Notes about the pipeline itself:**
- The skill arguments were not substituted correctly (`$1` showed as `2` and `$2` stayed literal), so the orchestrator read the document and step from the command text.
- The verifier mostly confirmed what the tests already show. Its extra value was the null-handling finding and the check that the tests would fail on wrong logic.

---

## 2026-11-17 - Fix skill arguments and record the step 2 interface in DESIGN.md

**Tool:** Claude Code (Claude Sonnet 5.5), VS Code extension

**Request:** After the first pipeline run the author accepted the implementer's extra interface and asked to fix the argument handling of `/implement`.

**Findings:** Skill arguments are numbered from zero. In `/implement DESIGN.md 2`, `$1` was therefore the step (`2`) and `$2` did not exist. The teacher's example uses `$1` and `$2`, which would have the same problem here.

**Output:**
- `.claude/skills/implement/SKILL.md` - the skill now reads the whole `$ARGUMENTS` string as "path, then step number", and no longer uses positional placeholders.
- `DESIGN.md` (section 8) - the author-approved interface of the two data services is written down: `getById`, `search`, `listByCategory(query?)` with the `IngredientGroup` type, and `search(query?, method?)`.

**Not verified:** the new skill text has not been run, because skills are loaded when a session starts. The next `/implement` run (after a restart) shows whether it works.

**Left open:** the verifier's remark that Ionic's `ion-searchbar` value can be `null`, so steps 5 and 8 must coerce it to an empty string. It is not written into the design.

---

## 2026-11-17 - Pipeline run: `/implement DESIGN.md 3` (user state service)

**Tool:** Claude Code, three roles: orchestrator (Claude Sonnet 5.5, the `/implement` skill), `implementer` (Sonnet) and `verifier` (Opus, fresh context, read-only).

**Request:** The author ran `/implement DESIGN.md 3`, which is DESIGN.md implementation step 3: `UserStateService` on Capacitor Preferences (state side of SPEC features 2.2, 2.3, 6.1). This was the first run with the fixed argument handling, and it worked.

**Round log:**
1. Orchestrator: step 0 passed (all sections present, steps 1 and 2 `done`, step 3 `open`, clean tree, Node and `npx` working). BASE = `14b6ff0`.
2. Implementer, round 1: status complete. It installed `@capacitor/preferences` 8.0.1 and wrote the spec first (it failed for the expected reason), then the service. 72 tests, build and lint green.
3. Orchestrator: `git add -A`, then diff passed to a new verifier (the `package-lock.json` part was abbreviated to its changed lines, and the verifier could read the full diff itself).
4. Verifier, round 1: **PASS**. It ran tests, build and lint itself (72 tests, build and lint without errors) and the index was unchanged afterwards.

**Output:** `src/app/core/services/user-state.service.ts` and its spec (17 tests), `src/app/core/models/user-state.ts`, `package.json` and `package-lock.json`. Commit `feat: add user state service on Capacitor Preferences`.

**Deviations from the plan (reported by the implementer, accepted by the verifier):** none of them changes an existing interface or data model.
- The service has a `ready: Promise<void>`, because Preferences is asynchronous. Until it resolves, the signals are empty.
- The methods are `async` and return `Promise<void>`.
- `setPhoto(cocktailId, null)` removes the reference (needed by DESIGN section 12).
- The service injects `IngredientService` and `CocktailService` to drop ids that are not in the dataset.
- Loading also removes duplicates and non-string values.
- The `UserState` type file is outside the step's "Touches" list, but section 7 puts it there.

**Verifier findings (not fixed in this run):**
1. Design gap: DESIGN section 8 does not mention `ready`, the `Promise<void>` return types or `setPhoto(id, null)`. If the matcher or Discover (steps 4 and 6) does not wait for `ready`, a user with saved ingredients would briefly see the "no ingredients selected" empty state on every cold start. The author should record these in section 8 before step 4.
2. Low: the signal is updated before the save is awaited. If saving fails (for example blocked `localStorage` in iOS private mode), the method rejects after the in-memory state has changed, and a caller that does not catch it gets an unhandled rejection. No test covers it. Acceptable for the MVP.
3. Low: the `UserState` interface is not used by the service yet.
4. Noise: `package-lock.json` has about 35 removed `"peer": true` flags and an added optional `@emnapi/runtime` entry. This comes from npm 11, no installed version changed.

**SPEC acceptance criteria:** proven by tests: 2.3 (the selection survives a simulated restart, and missing or corrupted data gives an empty selection without a crash), 6.1 (favourites survive a simulated restart), and the reference part of 7.2. For the author to check manually later: a real restart on a device or the PWA (2.3, 6.1, 7.2), the visible toggle (2.2, step 5), "Discover reflects the change" (2.2, steps 4 and 6), and the favourite toggle on the detail (6.1, step 7).

---

## 2026-11-17 - Record the user state interface in DESIGN.md

**Tool:** Claude Code (Claude Sonnet 5.5), VS Code extension

**Request:** The author agreed to write the verifier's design-gap finding from step 3 into the design before step 4.

**Output:** `DESIGN.md`, section 8:
- the `UserStateService` row now lists `ready`, the `async` methods with `Promise<void>` and `setPhoto(cocktailId, fileName | null)`;
- a note says that screens that show an empty state (Discover, Favourites) must wait for `ready`, and that computed values need no special handling;
- a note says that saving can fail after the state has changed, and callers may ignore it.

**Decision (by the AI, to be confirmed):** the rule "wait for `ready`" is written for screens only (steps 6 and 8), so step 4 (`CocktailMatcherService`) is not affected.

**Left open:** the `null` value of `ion-searchbar` (steps 5 and 8) is not in the design yet.

---

## 2026-11-17 - Pipeline run: `/implement DESIGN.md 4` (cocktail matcher service)

**Tool:** Claude Code, three roles: orchestrator (Claude Sonnet 5.5, the `/implement` skill), `implementer` (Sonnet) and `verifier` (Opus, fresh context, read-only).

**Request:** The author ran `/implement DESIGN.md 4`, which is DESIGN.md implementation step 4: `CocktailMatcherService` (wiring of SPEC features 3.1, 3.2, 4.2).

**Round log:**
1. Orchestrator: step 0 stopped the run. The working tree was dirty, because the author had removed `disable-model-invocation` from `.claude/skills/implement/SKILL.md`. The author asked to commit the change so that the assistant can start the pipeline itself. It was committed (`977854f`), and BASE = `977854f`.
2. Implementer, round 1: status complete. Spec written first (it failed for the expected reason), then the service. 75 tests, build and lint green.
3. Orchestrator: `git add -A`, diff of 2 files (90 lines) passed to a new verifier.
4. Verifier, round 1: **PASS**. It ran tests, build and lint itself (75 tests, build and lint without errors) and found the plan fully followed.

**Output:** `src/app/core/services/cocktail-matcher.service.ts` and its spec (3 tests). Commit `feat: add cocktail matcher service`. The service has one read-only computed signal, `matches`, and calls the existing `matchCocktail`, so the rule is not duplicated.

**Deviations from the plan:** none.

**Verifier findings (not fixed in this run), both about the design and neither a defect:**
1. DESIGN section 8 lists "match one cocktail against a set of available IDs (pure function)" under `CocktailMatcherService`, but it exists as the standalone function `matchCocktail` (step 1), as section 6 says. Only the wording of the table is unclear.
2. Step 14 says "signals" (plural), but the service has only `matches`. Steps 6, 7 and 8 need the `can-make` and `missing-one` lists and one match by cocktail ID. If the design does not say where these are derived, each screen could filter `matches()` its own way (for example a different sort order). The implementer made the same remark.

**SPEC acceptance criteria:** proven by tests: the logic of 3.1 (`can-make`, optional ingredients ignored), 3.2 (`missing-one` with the missing id, `missing-many`), 1.2 (staples never missing) and the data behind 4.2. For the author to check manually: everything shown on screens, that is the sections and cards of Discover (3.1, 3.2, step 6) and the highlighting and "optional" label in the recipe (4.2, step 7).

---

## 2026-11-17 - Close the design gaps found in step 4, and let the skill ask the author

**Tool:** Claude Code (Claude Sonnet 5.5), VS Code extension

**Request:** The author asked to write down the findings of step 4, fill the design gaps, and make the `/implement` skill ask a question (with `AskUserQuestion`) whenever a decision about the direction of the implementation is needed.

**Output:**
- `DESIGN.md`:
  - Section 8: `CocktailMatcherService` now has `matches()`, `canMake()`, `missingOne()` (sorted by cocktail name A to Z) and `getMatch(cocktailId)`. The table now says that the matching rule is the standalone function `matchCocktail`, not a method of the service.
  - Section 14, step 6: first extends the matcher service with these members (test first), and screens never filter or sort `matches()` themselves. Step 4 stays `done`.
  - Section 14, rules: a page converts the `null` of `ion-searchbar` to an empty string before calling `search`, and an agent records a direction decision as an open question instead of choosing silently.
- `.claude/skills/implement/SKILL.md` - new section "Asking the author": when to ask (partial status or open questions, a deviation that replaces an interface or data format, design findings, step 0 problems, reached limits), how to ask (one question per decision, 2-4 options, the recommended one first, the finding stated in the question), and what to do after the answer (write the decision into the design as its own `docs:` commit, and log it). Steps 0, 3 and 4 refer to it.
- `.claude/agents/implementer.md` - writes direction decisions under "Open questions" instead of choosing silently, because the subagents cannot ask the user.
- `agents/claude.md` - one line about it in the pipeline description.

**Decisions (by the AI, to be confirmed by the author):**
- The lists are derived inside the matcher service, not on each screen, so that the sort order cannot differ between screens.
- Sort order of `canMake()` and `missingOne()`: by name A to Z.
- The new members are added in step 6, where a screen first needs them, so that step 4 does not have to be reopened.
- An answer of the author that changes the design is written into `DESIGN.md` by the orchestrator, as the smallest edit and as a separate commit. This is a change from the earlier rule that the orchestrator only edits the step status and the log. `SPEC.md` is never changed by it.

**Not verified:** the new skill text has not been run yet. Like earlier skill changes, it works only after a restart of the session.

---

## 2026-11-17 - Pipeline run: `/implement DESIGN.md 5` (app shell and Ingredients page)

**Tool:** Claude Code, three roles: orchestrator (Claude Sonnet 5.5, the `/implement` skill, started by the assistant after the author said "krok 5"), `implementer` (Sonnet) and `verifier` (Opus, fresh context, read-only).

**Request:** The author asked for step 5: the four-tab app shell and the Ingredients page (SPEC features 2.1, 2.2, 2.4). This is the first step with screens.

**Round log:**
1. Orchestrator: step 0 passed (steps 1-4 `done`, step 5 `open`, clean tree). BASE = `651346d`.
2. Implementer, round 1: status complete. 20 files changed (16 added, 1 changed, 4 removed). 85 tests, build and lint green. It reported that test-first was only partly followed: the specs were written first, but the implementation was written before the first test run, so the specs were never seen failing for the "no implementation" reason.
3. Orchestrator: `git add -A`, diff passed to a new verifier.
4. Verifier, round 1: **PASS**. It ran tests, build and lint itself (85 tests, build and lint without errors) and found the plan fully followed. It read the tests critically and confirmed most of them would fail on wrong logic.

**Output:**
- `src/app/features/tabs/` (tab bar, routes), `src/app/features/ingredients/` (page and spec), placeholder pages in `discover/`, `cocktails/` and `favourites/`, and `app.routes.ts`. The starter `home` page was removed.
- 11 new tests: 9 for the Ingredients page and 2 for the tabs and routes. Commit `feat: add app shell and ingredients page`.

**Deviations from the plan:** none to interfaces, models or JSON formats. The process deviation about test-first is stated above. The placeholder pages are outside the step's "Touches" column, but the step text asks for them.

**Verifier findings:**
1. Low, implementation: the page renders before `UserStateService.ready` resolves. A very fast tap on cold start (a few milliseconds) can store the wrong state, and the toggle can show a state that differs from the stored one. Needs a design decision (see the question below).
2. Low, test weakness: the "app routes" test only checks that each child route has a `loadComponent` or a `redirectTo`. A route that loaded the wrong page would not be caught. No such error exists now.
3. Info, process: the tests were not seen failing first (see above). No defect.

**SPEC acceptance criteria:** proven by tests: 1.2 (staples not listed), 2.1 (all non-staple ingredients, grouped), 2.2 (one change switches the stored state back and forth), 2.4 (case-insensitive filtering, a cleared value as an empty query, and the empty-result message). **For the author to check manually (nothing was looked at on a screen):** how the tab bar, icons and the list look and feel on a phone and in the browser, touch target size, that the state of a toggle is clearly visible (2.2), that typing filters while the user types (2.4), that the selection survives closing and reopening the app (2.3), and that Discover reflects the change (2.2, only after step 6).

---

## 2026-11-17 - Author decision: how screens wait for the stored user state

**Tool:** Claude Code (Claude Sonnet 5.5), VS Code extension. The question was asked by the orchestrator with `AskUserQuestion`, the first time the new rule in the `/implement` skill was used.

**Question (from the verifier's finding on step 5):** the Ingredients page is shown before `UserStateService.ready` resolves, so a very fast tap on a cold start could store the wrong state, and a toggle could show a state that differs from the stored one. The same risk applies to the screens of steps 6 to 8. Options: a `loaded` signal and a rule for all screens (recommended), fix step 5 right away, or accept the risk.

**Decision of the author:** a `loaded` signal and a rule for all screens.

**Output:** `DESIGN.md`:
- section 8: `UserStateService` also has `loaded()` (`false` until `ready` resolves). Every screen that reads the user state shows its content, including empty states, only when `loaded()` is `true`.
- section 14, step 6: first adds `loaded()` to `UserStateService`, and changes the Ingredients page to follow the rule. Step 5 stays `done`.

**Not done:** the verifier's second, low finding (the "app routes" test only checks that each child route has a `loadComponent` or `redirectTo`, so a route to the wrong page would not be caught) was left out of the question, because it is about a test detail. It can be fixed in step 6 or later.

---

## 2026-11-17 - Stricter test-first rule and browser screen checks for the agents

**Tool:** Claude Code (Claude Sonnet 5.5), VS Code extension

**Request:** The author asked to tighten the test-first rule (step 5 showed it was only partly followed), and to add a browser tool so that the agents can look at a screen and validate it. The choice between Playwright CLI, Chrome DevTools and Claude in Chrome was left to the assistant, by token efficiency.

**Choice: Playwright CLI (`@playwright/cli` 0.1.23).** It was already installed globally with a headless Chromium. It was tried on the real app (step 5, port 4300, 390 x 844):
- `open` prints about 600 characters, and the page snapshot goes to a file. The whole Ingredients page has 4.4 kB as text. The screenshot has 26 kB and was only opened once. `find "<text>"` prints only the matches.
- The page behaved as the SPEC says: Discover opens by default, the four tabs are there, a click on the Gin switch gives `[checked]`, and the selection is still there after a reload. Typing `GIN` shows Gin and Ginger beer, `zzzz` shows "No ingredient matches your search.", and clearing the field shows all 32 non-staple ingredients. The browser console had no errors. The repository stayed unchanged, because the tool was run from a temporary folder.
- It adds no tool definitions to the context (the Chrome DevTools MCP server has 32 tools and needs Chrome started with a debugging port, which was not running), and it works from Bash in every subagent. Claude in Chrome uses the author's own browser, so subagents and unattended runs cannot use it.

**Output:**
- `DESIGN.md`: new section 13.2 "Screen check in a browser" (commands, rules to keep tokens low, what a browser can and cannot prove), a changed note in 13.1, and a changed risk R5.
- `.claude/agents/implementer.md`: test-first is now checkable. It needs a Red run (the failure it saw before writing the code), or a "recovered" proof (take the implementation away, see the tests fail, put it back). A test that passes the first time proves nothing. For steps with a screen it checks the screen in the browser itself. Two new lines in its report: "Red run" and "Screen check".
- `.claude/agents/verifier.md`: it checks that the Red run is credible, and a missing or not credible one for logic code is a FAIL. It does its own screen check and does not rely on the report. Its report has two new lines ("Test-first" and "Screen check"), and acceptance criteria can now be "proven in the browser".
- `.claude/skills/implement/SKILL.md`: the hand-off lists the screenshot paths, and the author's manual list now holds only what a browser cannot show.
- `agents/claude.md`: the pipeline description, and the outdated note about the broken Node 24.19.0 install was replaced.
- `.gitignore`: `.playwright-cli/`, as a safeguard.

**Decisions (by the AI, to be confirmed by the author):**
- Missing test-first evidence is a FAIL with the cause implementation (not only a finding), because the author asked for a stricter rule. Because the verifier is read-only, it can only check the evidence in the report, not the history.
- Both agents check screens, the implementer as a self-check and the verifier independently. The verifier's check is the one that counts.
- Playwright CLI stays a global tool and is not added to `package.json`. If it is missing, the agents report it.
- The browser is Chromium, not iPhone Safari. The iPhone PWA, haptics, the camera, Android and the feel of a touch stay manual.

**Correction of an earlier entry:** the dataset has 34 ingredients (32 non-staple and 2 staples). An earlier log entry says 33.

**Not verified:** the new agent texts have not been run. They are loaded at the start of a session, so the next `/implement` after a restart is the first test. Step 5 was checked in the browser by the assistant once, as a trial, after it had passed the pipeline.

---

## 2026-11-17 - Playwright CLI skill and device profiles (iPhone WebKit, Android Chromium)

**Tool:** Claude Code (Claude Sonnet 5.5), VS Code extension

**Request:** The author asked whether the Playwright CLI skill can be installed, and whether an Android or iPhone Safari environment would be worth adding.

**Findings (tried on the real app, step 5):**
- `playwright-cli install --skills` installs the official skill into `.claude/skills/playwright-cli/` (92 kB, `SKILL.md` has 15 kB, plus 10 reference files). It was installed in the project. It does not help the pipeline agents automatically: subagents have no Skill tool, and preloading it into them would put 15 kB into every run. So `DESIGN.md` 13.2 stays the working instruction, and the skill is only for an unclear command. It is mostly useful in the author's own sessions.
- The CLI can emulate devices: `--browser=webkit --device="iPhone 15"` and `--device="Pixel 7"`. WebKit was already downloaded (176 MB, in the Playwright cache). The text output is the same size in both profiles (4.4 kB), and the screenshots have 22 kB and 26 kB.
- **The profiles differ visibly.** Ionic switches its look by device: on the iPhone it has the iOS look (centred title, large section headings, iOS toggles), on Android the Material look. The earlier desktop-Chromium check showed neither, so it did not represent the author's phone.
- In WebKit a click on the Gin switch gives `[checked]`, the state is still there after a reload (`localStorage`), and the console has no errors.
- A real Android emulator and a real Safari were not added. There is no Safari on Windows. An Android emulator is gigabytes large, the CLI cannot drive it, and it would only add native things (haptics, the camera, the APK), which are checked manually on the author's old Android phone at step 11.

**Output:**
- `.claude/skills/playwright-cli/` (the installed skill).
- `DESIGN.md` 13.2: two profiles (iPhone on WebKit, Android on Chromium), the rule that the implementer checks the iPhone profile only and the verifier checks both, the reason for not using a real emulator, and a longer list of what a browser cannot prove (the safe areas around a notch, the iOS keyboard, the APK).
- `.claude/agents/implementer.md` and `verifier.md`, and `agents/claude.md`: updated to these profiles.

**Decisions (by the AI, to be confirmed by the author):**
- The iPhone profile is the main one, because it is the author's own phone and Safari's engine is the more fragile one. The verifier also checks Android, usually with text commands only, and with one screenshot per new screen.
- The skill is installed in the project and not globally, so that it can be removed with git and does not change other projects.
- The empty folder `.playwright/` that the installer created in the repository is not tracked by git.

**Process note:** one command (a compound that started the server, deleted a temporary folder with `rm -rf` and ran two browsers) was refused by the permission system. It was not repeated unchanged. It was split into smaller commands without `rm -rf`, and a new temporary folder was used.

---

## 2026-11-18 - Browsers are always headed

**Tool:** Claude Code (Claude Sonnet 5.5), VS Code extension

**Request:** The author wants every browser that the agents use to be in headed mode (visible), so that they can watch. The author also restarted the session so that the new agent texts are loaded.

**Output:**
- `DESIGN.md` 13.2: both `open` commands now have `--headed`, and a new rule explains it (a headed browser never times out, so it must always be closed, `close-all` and `kill-all` exist for leftovers, and the two profiles run one after the other).
- `.claude/agents/implementer.md`, `.claude/agents/verifier.md`, `agents/claude.md`: the same rule.
- Memory of the assistant: a note that the author always wants a headed browser, so that it also applies outside the pipeline.

**Check:** a headed WebKit iPhone 15 session was opened on this machine, `playwright-cli list` showed `headed: true`, and after `close` no session was left.

**Decision (by the AI):** the profiles run one after another, so that two windows do not cover each other.

---

## 2026-11-19 - Pipeline run: `/implement DESIGN.md 6` (Discover page and cocktail card)

**Tool:** Claude Code, three roles: orchestrator (Claude Sonnet 5.5, the `/implement` skill), `implementer` (Sonnet) and `verifier` (Opus, fresh context, read-only). This was the first run with the stricter test-first rule, the headed browser and the two device profiles.

**Request:** The author asked for step 6: `loaded()` in `UserStateService`, `canMake()`, `missingOne()` and `getMatch()` in `CocktailMatcherService`, the cocktail card and the Discover page (SPEC features 3.1, 3.2, 3.3).

**Round log:**
1. Orchestrator: step 0 passed (steps 1-5 `done`, step 6 `open`, clean tree, no leftover browser or server). BASE = `eeadef9`.
2. Implementer, round 1: status complete. 15 files, 108 tests, build and lint green. It gave a Red run (compile errors for the missing members, then 13 failing tests), and checked the iPhone profile in a headed browser.
3. Orchestrator: the report had two open questions, so the author was asked (`AskUserQuestion`). The first attempt got no answer, so the run stopped and asked in text. Question 1 (should the card link to the detail now?) was answered by the author: **A, only in step 7**. Question 2 (section order on Discover) was not asked, because SPEC 3.3 and DESIGN 4.1 already decide it.
4. Orchestrator: `git add -A`, diff passed to a new verifier.
5. Verifier, round 1: **PASS**. It ran tests, build and lint itself (108 tests), judged the Red run credible, and did its own screen check in both profiles (headed, one after the other). Both lists on Discover matched what its own script calculated from the dataset.

**Output:**
- `core/services/user-state.service.ts` (`loaded`), `core/services/cocktail-matcher.service.ts` (`canMake`, `missingOne`, `getMatch`).
- `shared/components/cocktail-card/` (new), `features/discover/` (the real page), and `features/ingredients/` (list shown only when `loaded()` is true). Commit `feat: add discover page and cocktail card`.
- 20 new tests (108 in total).

**Deviations from the plan (all approved or allowed by SPEC):**
- The card has no link to `/cocktail/:id` until step 7 adds the route (the author chose this).
- An empty section on Discover is left out, and the "cannot make" message is shown before "Missing one ingredient".
- `color: var(--ion-text-color, #000)` for the card name, because Ionic's step colour variables are not defined in this project's theme.

**Verifier findings (not fixed in this run):**
1. Minor: `ion-button { --min-height: 48px; }` in `discover.page.scss` has no effect, the button is 36 px high on the Pixel 7 profile. This meets WCAG AA (24 px) but not the 48 px that the code claims.
2. Minor: the Discover test "does not show cocktails that miss two or more ingredients" passes against an empty page. The "exactly" part of 3.1 and 3.2 is proven in the matcher spec.
3. Design 13.2: on this machine a headed WebKit window with `--device="iPhone 15"` laid the page out 1536 px wide and ignored the device viewport. It needed `resize 393 659`. The implementer's iPhone screenshots may have the same problem. (A headless run in an earlier trial had the correct 393 px.)

**SPEC acceptance criteria:** proven by tests and in the browser (both profiles): 3.1, 3.2, 3.3, and "Discover reflects the change" (2.2), and 2.3 (a reload and a corrupted stored value). For the author to check manually: the feel of a real touch on the cards and the button, and both empty states on the iPhone PWA and in the Android app.

**Pipeline notes:** the run took about 12 minutes for the implementer, much longer than earlier steps, because it did a headed screen check on top of the test-first work. The `AskUserQuestion` dialog did not appear the first time (no answer returned), and the skill's fallback (stop and ask in text) worked.

---

## 2026-11-19 - Author decisions after step 6 (viewport and touch targets)

**Tool:** Claude Code (Claude Sonnet 5.5). The questions were asked by the orchestrator with `AskUserQuestion` (step 4.4 of the skill).

**Question 1 (verifier finding 3):** a headed WebKit window with `--device="iPhone 15"` laid the page out 1536 px wide, not 393 px, and needed `resize 393 659`. Options: add a `resize` and a width check to `DESIGN.md` 13.2, use headless, or do nothing.
**Answer of the author (free text):** "to som spravil omylom ja" (the author did it by mistake). The window was probably resized or maximized by the author while the verifier's headed browser was open.
**Result:** no design change. The finding is treated as caused by a manual action in the window, not by the tool. An earlier headless trial and the implementer's run had the correct width. If it happens again without any manual action, it should be looked at again.

**Question 2 (verifier finding 1):** `ion-button { --min-height: 48px; }` has no effect, the "Select ingredients" button is 36 px high. Options: a rule plus a fix in step 7, a separate small step now, or keep 36 px.
**Answer of the author:** a rule plus a fix in step 7.
**Output:** `DESIGN.md` section 14:
- a new rule for steps 5 to 10: tappable controls are at least 48 px high, measured in the browser during the screen check, and a CSS property is not trusted by name (`ion-button` ignores `--min-height`);
- step 7 also adds the `/cocktail/:id` route and the link from the cocktail card, and fixes the Discover button.

**Not taken up (code details):** the Discover test "does not show cocktails that miss two or more ingredients" passes against an empty page. The "exactly" part of 3.1 and 3.2 is proven in the matcher spec.

---

## 2026-11-19 - Pipeline run: `/implement DESIGN.md 7` (cocktail detail page)

**Tool:** Claude Code, three roles: orchestrator (Claude Sonnet 5.5, the `/implement` skill), `implementer` (Sonnet) and `verifier` (Opus, fresh context, read-only).

**Request:** The author asked for step 7: the cocktail detail page with the missing-ingredient highlighting and the favourite toggle, the `/cocktail/:id` route, the link from the cocktail card, and the fix of the Discover button height (SPEC features 4.1, 4.2, 6.1).

**Round log:**
1. Orchestrator: step 0 passed (steps 1-6 `done`, step 7 `open`, clean tree, port 4300 free, no browser). BASE = `0c48de1`.
2. Implementer, round 1: status complete, no open questions, no deviations. 127 tests, build and lint green. Red run: 19 tests failed against a stub page before the code was written. It checked the iPhone profile in a headed browser and measured the touch targets.
3. Orchestrator: `git add -A`. The verifier was given the design, the scope, the Implementation Report and the exact command for the staged diff (`git diff --cached 0c48de1`) instead of the pasted diff text. The output is the same.
4. Verifier, round 1: **PASS**. It ran tests, build and lint itself (127 tests), judged the Red run credible (18 new page tests + 1 card test = 19, and 127 - 19 = 108), and did its own screen check in both profiles (headed, one after the other).
5. No question to the author was needed (no open questions, no design findings that later steps depend on).

**Output:**
- `features/cocktail-detail/` (new page with tests): image, name, method, ingredients with amounts, missing ones highlighted (tinted row, left border and a "MISSING" tag, so not by colour alone), optional ones labelled, numbered steps, favourite toggle with `aria-pressed`, not-found message for an unknown id. The favourite toggle and the ingredient list wait for `loaded()`.
- `app.routes.ts`: lazy route `cocktail/:id`, next to the tabs route, so the detail opens over the tabs.
- `shared/components/cocktail-card/`: the card is wrapped in `<a [routerLink]>`.
- `features/discover/`: `size="large"` on the button, the ineffective `--min-height` rule removed (36 px before, 62 px on iPhone and 56 px on Android now).
- 19 new tests (127 in total). Commit `feat: add cocktail detail page and card link (step 7)`.

**Deviations from the plan:** none. Details the design left open: the page reads the id with `input()` (the router already uses `withComponentInputBinding`), the toggle is a large button in the content, and the back button needed `--min-height: 48px` (it was 32 px, and this works for `ion-back-button`).

**Verifier findings (not fixed in this run):**
1. Minor (accessibility): the favourite button has `aria-pressed` and also changes its label ("Add to favourites" / "Favourite"). A screen reader says "Favourite, toggle button, pressed". Understandable but redundant. The usual pattern is a label that does not change.
2. Note: the card is a plain `<a routerLink>` and not `ion-card [routerLink]`. This gives a real link with an accessible name, but no Ionic page-transition direction hint.

**Measured touch targets (browser):** favourite button 62 px (iPhone) and 58 px (Android), back button 48 px, "Back to Discover" 62 px, Discover button 62 px and 56 px. Console: no errors in both profiles.

**SPEC acceptance criteria:** proven by tests and in the browser (both profiles): 4.1 (content, readable text), 4.2 (missing, optional, staples), 6.1 (toggle and persistence after a reload). For the author to check manually: the feel of a real tap on the cards, the toggle and the back button; that favourites stay after a real restart of the Android app and the iPhone PWA (step 11); and that the text is readable on the real phones.

**Pipeline notes:** the implementer took about 6 minutes and the verifier about 5 minutes. The run had no questions and one round.

---

## 2026-11-23 - Pipeline run: `/implement DESIGN.md 8` (Cocktails and Favourites pages)

**Tool:** Claude Code, three roles: orchestrator (Claude Sonnet 5.5, the `/implement` skill), `implementer` (Sonnet) and `verifier` (Opus, fresh context, read-only).

**Request:** The author asked for step 8: the Cocktails page (search by name and method filter, each item shows whether it can be made now) and the Favourites page (SPEC features 4.3, 4.4, 6.2).

**Round log:**
1. Orchestrator: step 0 passed (steps 1-7 `done`, step 8 `open`, clean tree, port 4300 free, no browser). BASE = `255bbcb`.
2. Implementer, round 1: status complete, no open questions. 150 tests, build and lint green. Red run: 21 tests failed before the code was written. It checked the iPhone profile in a headed browser.
3. Orchestrator: the report had a deviation (a new optional input on the shared card), which only adds to it, so no question was needed. `git add -A`, diff command passed to a new verifier.
4. Verifier, round 1: **FAIL, cause implementation**. Tests, build and lint green, but three defects: (1) "Can make now" was hard-coded dark green, about 2.7:1 on the dark-mode card (AA needs 4.5:1); (2) in the Material (Android) look the five method-filter buttons need at least 450 px, so "All" and "Blend" were half off-screen on a 360 px phone; (3) one availability test passed on an empty list.
5. Implementer, round 2 (a new one, with the Verification Report): fixed all three. Light/dark colours (6.3:1 and about 9.3:1), `min-width: 0` on the segment buttons in the md look only, and a test that first asserts the number of cards. Red run of the test: the template was temporarily broken and 13 of 14 tests failed.
6. Verifier, round 2 (new, fresh context, whole diff against the same BASE): **PASS**. It re-ran tests, build and lint (150 tests), recounted the Red runs (23 new tests, 2 passed on the placeholders, so 21 failed, as claimed), and did its own screen check in both profiles, including a 360 px Material check and dark mode.

**Output:**
- `features/cocktails/` (search, method filter as `ion-segment`, can-make mark, empty result message) and `features/favourites/` (A-Z list, unknown ids ignored, empty state), each with tests.
- `shared/components/cocktail-card/`: optional `canMake` input ("Can make now" / "Cannot make yet").
- 23 new tests (150 in total). Commit `feat: add cocktails and favourites pages (step 8)`.

**Deviations from the plan:**
- The shared card was changed (it is not in the step's "Touches"), as an addition only. Discover and Favourites do not set the input.
- The searchbar and its clear button on the Cocktails page were made 48 px high with `::ng-deep` (the searchbar has no shadow DOM). Verifier accepted this.
- Favourites are sorted A-Z (the design leaves the order open), and the empty state is text only, without a button.

**Verifier findings (not fixed in this run):**
1. Low: the searchbar's accessible name is Ionic's default "search text". The Ingredients searchbar from step 5 is the same.
2. Low: DESIGN section 4 ("Shared component") does not mention the card's `canMake` line.
3. Info: the dark-mode colour uses `prefers-color-scheme`, which is right because `global.scss` uses the system dark palette.
4. Info: the Ingredients searchbar (step 5) is still 36 px high, which breaks the touch target rule. It is not part of step 8.

**SPEC acceptance criteria:** proven by tests and in the browser (both profiles): 4.3, 4.4, 6.2. For the author to check manually: the feel of a real touch on the segment and the cards, the iOS keyboard over the searchbar, safe areas, and the readability of the green "Can make now" in real system dark mode on a phone.

**Pipeline notes:** the run needed two verification rounds, which is the limit. The first verifier found two real problems that the tests could not catch (dark mode contrast and the Material look), which shows why the screen check by a second agent is needed. The headed 360 px Material check needed a custom viewport, because `resize` does not change the viewport of a headed device profile.

---

## 2026-11-23 - Author decisions after step 8 (Ingredients searchbar, card line)

**Tool:** Claude Code (Claude Sonnet 5.5). The questions were asked by the orchestrator with `AskUserQuestion` (step 4.4 of the skill).

**Question 1 (verifier finding 4):** the searchbar on the Ingredients page (step 5) is still 36 px high, which breaks the touch target rule in `DESIGN.md` section 14. Options: fix it in step 9, a separate small step now, or keep 36 px.
**Answer of the author:** fix it in step 9 and write it into DESIGN.

**Question 2 (verifier finding 2):** the shared cocktail card has a new optional `canMake` input that `DESIGN.md` section 4 does not mention. Options: add one sentence, or leave it.
**Answer of the author:** add one sentence.

**Output:** `DESIGN.md`: section 4 "Cocktail card" now names the availability line and the link to the detail; the step 9 row also fixes the Ingredients searchbar (and lists `features/ingredients/` under "Touches").

---

## 2026-11-23 - Pipeline run: `/implement DESIGN.md 9` (preparation timer)

**Tool:** Claude Code, three roles: orchestrator (Claude Sonnet 5.5, the `/implement` skill), `implementer` (Sonnet) and `verifier` (Opus, fresh context, read-only).

**Request:** The author asked for step 9: `PreparationTimerService` and the timer on the detail page with Capacitor Haptics and the on-screen end (SPEC features 5.1, 5.2), plus the 48 px search field on the Ingredients page (decided after step 8).

**Round log:**
1. Orchestrator: step 0 passed (steps 1-8 `done`, step 9 `open`, clean tree, port 4300 free, no browser). BASE = `b4a7e26`.
2. Implementer, round 1: status complete, no open questions. 183 tests, build and lint green. Red run: 25 tests failed against logic-free stubs before the code was written. It checked the iPhone profile in a headed browser.
3. Orchestrator: `git add -A`. The verifier got the design, the scope, the report and the exact diff command, and a list of seven points to check in particular (duration rule, end state without colour alone, stray timers and vibration, Haptics failure, the extra service member, both searchbars, test quality).
4. Verifier, round 1: **PASS**. It ran tests, build and lint itself (183 tests), judged the Red run credible, and did its own screen check in both profiles. On the Pixel 7 profile it put a spy on `navigator.vibrate` and saw exactly one call, with `[300]`, at zero.

**Output:**
- `core/services/preparation-timer.ts` (pure `timerDuration`: recipe value if a finite number above 0, otherwise shake 15 s, stir 30 s, else no timer) and `preparation-timer.service.ts` (end time with a 250 ms tick, `start`, `cancel`, `Haptics.vibrate()` once at zero, errors ignored), each with tests.
- `features/cocktail-detail/`: the timer section with four states (idle, running with `role="timer"`, ended with a banner, text and icon and `role="alert"`, and no section for cocktails without a timer). The timer is cancelled on leaving the page and when the cocktail changes.
- `features/ingredients/ingredients.page.scss`: search field and clear button 48 px.
- 33 new tests (183 in total). Commit `feat: add preparation timer with haptics and 48 px Ingredients search (step 9)`.

**Deviations from the plan:**
- A read-only `cocktailId()` signal on `PreparationTimerService`, which section 8 does not list (an addition only).
- The `::ng-deep` searchbar block in `ingredients.page.scss` is a copy of the one on the Cocktails page.
- The tests set a fake `navigator.vibrate`, because the Capacitor plugin proxy cannot be spied on. This means they use the real web Haptics implementation.

**Measured (browser):** timer buttons 62 px (iPhone) and 56 px (Android), searchbars 48 px with a 48 x 48 clear button on Ingredients and Cocktails in both profiles. The "Time's up!" banner has about 10.8:1 contrast in light and dark mode.

**Verifier findings (not fixed in this run):**
1. Low: `text-transform: capitalize` on the timer line shows "Shake For 0:15".
2. Low: `cocktailId()` is not in DESIGN section 8. The page effect already cancels a timer when the page is created or the id changes, so the guard that uses it is only an extra safety check, and the test for it would pass without the guard.
3. Low: a non-integer `preparationTimeSeconds` (for example 12.5) would be shown as "0:12.5" until the first tick. No dataset cocktail sets the field, and `dataset.spec.ts` only checks `> 0`.
4. Low (process): one test was added after the Red run (182 then 183) and not named in the report.

**SPEC acceptance criteria:** proven by tests and in the browser (both profiles): 5.1 and the on-screen part of 5.2. The recipe-duration path is proven by unit tests only, because no dataset cocktail sets `preparationTimeSeconds`. For the author to check manually: real vibration at zero on the Android phone (APK, step 11), the on-screen end in the real iPhone PWA, and the feel of the timer buttons and the search field.

**Pipeline notes:** the run had one round with no questions during the run. The implementer took about 9 minutes and the verifier about 9 minutes.

---

## 2026-11-23 - Author decision after step 9 (`cocktailId()` in the timer service)

**Tool:** Claude Code (Claude Sonnet 5.5). The question was asked by the orchestrator (step 4.4 of the skill). The dialog did not appear, so it was asked in text.

**Question (verifier finding 2):** `PreparationTimerService` has a read-only `cocktailId()` that `DESIGN.md` section 8 does not list. Options: add it to the design, remove it from the code, or leave it undocumented.
**Answer of the author:** add it to the design (option A).

**Output:** `DESIGN.md` section 8: the `PreparationTimerService` row now lists `cocktailId()`.

---

## 2026-11-23 - Author decisions during step 10 (denied camera permission, photo size)

**Tool:** Claude Code (Claude Sonnet 5.5). Asked by the orchestrator with `AskUserQuestion` after the first implementer report of step 10 had open questions.

**Question 1:** a refused camera permission needs a message, a cancelled capture must change nothing (`DESIGN.md` section 12). The implementer used a read-only signal `CameraService.permissionDenied`, but section 8 lists `CameraService` without state. Options: keep the signal and add it to section 8, make `takePhoto` throw on denial, or show a message after every capture that returns nothing.
**Answer of the author:** `takePhoto` throws an error on denial.
**Output:** `DESIGN.md` section 8: the `CameraService` row now says that `takePhoto` returns nothing only if the user cancelled, and rejects with an error if the permission is denied. The implementation is sent back to the implementer to match this (the signal goes away).

**Question 2:** the photo is stored at the full size from the camera (about 3 to 5 MB). Options: keep it, or resize on the camera (`targetWidth` and `targetHeight`, native only).
**Answer of the author:** keep the full size. No design change.

---

## 2026-11-26 - Pipeline run: `/implement DESIGN.md 10` (camera and photo)

**Tool:** Claude Code, three roles: orchestrator (Claude Sonnet 5.5, the `/implement` skill), `implementer` (Sonnet) and `verifier` (Opus, fresh context, read-only).

**Request:** The author asked for step 10: `CameraService` and the photo on the detail page, with `@capacitor/camera` and `@capacitor/filesystem` (SPEC features 7.1, 7.2).

**Round log:**
1. Orchestrator: step 0 passed (steps 1-9 `done`, step 10 `open`, clean tree, port 4300 free, no browser, the two plugins not installed). BASE = `cf02afc`.
2. Implementer, round 1: status complete, but with three open questions (how to report a denied permission, error-text detection, full-size photos). 215 tests, build and lint green. Red run: 25 failures against a stub, after a first attempt that failed only because Capacitor plugin proxies cannot be spied on.
3. Orchestrator: asked the author with `AskUserQuestion` (two decisions, see below). The answer changed the contract of `takePhoto`, so the decision was written into `DESIGN.md` section 8 and committed on its own (`069971f`). BASE = `069971f`.
4. Implementer, round 2 (new, with the design and the existing working tree): removed the `permissionDenied` signal, added `CameraPermissionDeniedError`, changed the page. Red run: 4 failures before the code. It also fixed 100 unhandled rejections in the test run (the plugin proxies in the injection-token factories). 219 tests, exit code 0.
5. Verifier, first attempt: interrupted when the previous session ended, no report. The system did not allow the agent to be resumed, so a new verifier was started after the author said to continue.
6. Verifier, round 1 (new, fresh context): **PASS**. It ran tests, build and lint itself (219 tests), judged both Red runs credible, and did its own screen check in both profiles with real JPEGs uploaded through the file chooser (headed, one after the other).

**Decisions of the author (`AskUserQuestion`):**
- A denied camera permission: `takePhoto` rejects with an error, a cancel resolves with nothing (the author chose this over keeping a signal in the service). Written into `DESIGN.md` section 8.
- Photo size: keep the full size from the camera. No design change.

**Output:**
- `package.json`: `@capacitor/camera` 8.2.6 and `@capacitor/filesystem` 8.1.5 (the only two dependencies the step names).
- `core/services/camera.service.ts` (with `CameraPermissionDeniedError`, the plugin injection tokens `CAMERA_PLUGIN` and `FILESYSTEM_PLUGIN`, `takePhoto`, `getPhotoUrl`) and its tests.
- `features/cocktail-detail/`: the "Your photo" section (photo, "Take photo" / "Replace photo", messages for denied and failed save), the photo is re-read from its file and the reference is removed when the file is gone.
- 36 new tests (219 in total). Commit `feat: add camera service and cocktail photo (step 10)`.

**Deviations from the plan:**
- Injection tokens for the two plugins in the service, with fakes in the tests. This departs from the note in 13.1 that tests use the real plugin, because jsdom has no IndexedDB and the camera needs a file chooser.
- The photo is written from base64 with `writeFile` and not copied with `Filesystem.copy`, which does not work from a blob URL on the web.
- A generic message ("The photo could not be saved. Please try again.") for a failed save. The design is silent about it.

**Verifier findings (not fixed in this run):**
1. Low: every plugin error that is not a denial counts as a cancel and is silent, for example Android "No camera available". The two-outcome contract of section 8 allows it.
2. Low: denial is detected by error text. On the web the file input never gives a permission error, so the message cannot appear in the PWA. On Android 8.x the documented denial (code 0003) matches and a cancel (code 0006) does not. Checking the code would be sturdier.
3. Low: the full-size photo goes through JavaScript as base64, which may be slow or memory-heavy on an older Android phone.
4. Low: `getPhotoUrl` returns nothing on any error, so a transient read error removes the reference and leaves an orphan file.
5. Low: on iPhone the button stays disabled while a capture is open. If iOS does not fire the `cancel` event of the file input, it stays disabled until the user leaves the page.

**SPEC acceptance criteria:** proven by tests and in the browser (both profiles, web file input): 7.1 (photo shown, replaced, cancel changes nothing, one file per cocktail) and 7.2 across a reload. For the author to check manually: the real camera on Android and the iPhone PWA, the permission dialog and the denied message on Android, cancelling the picker in the PWA (the button must work again), and keeping the photo after really closing the Android app and the PWA.

**Pipeline notes:** the run needed two implementer rounds because of the author's decision. The first verifier was lost to a session end, which cost one extra start.

---

## 2026-11-26 - Author decisions after step 10 (DESIGN 9 and 13.1, camera errors)

**Tool:** Claude Code (Claude Sonnet 5.5). Asked by the orchestrator with `AskUserQuestion` (step 4.4 of the skill).

**Question 1 (verifier notes):** `DESIGN.md` section 9 said photo files are "copied" and section 13.1 said tests use the real plugin without mocks, but the code writes the file from base64 and the `CameraService` tests use fakes through injection tokens. Options: add two sentences, or leave it.
**Answer of the author:** add the two sentences.
**Output:** `DESIGN.md` section 9 (the photo is written as base64, because `copy` does not work from a blob URL on the web) and section 13.1 (the exception for `CameraService` and the two tokens).

**Question 2 (verifier finding 1):** every plugin error other than a denied permission counts as a cancel and is silent, for example "No camera available" on an Android device or emulator without a camera. Options: keep it silent, or show a message for other errors too.
**Answer of the author:** keep it silent. It is to be checked on a real Android device in step 11. No design change.

---

## 2026-11-27 - Author decisions during step 11 (Android camera permission, splash)

**Tool:** Claude Code (Claude Sonnet 5.5). Asked by the orchestrator with `AskUserQuestion` after the first implementer report of step 11 had open questions.

**Question 1:** the documentation of `@capacitor/camera` 8.x says that Android needs no `CAMERA` permission (the plugin opens the stock camera app), so the implementer did not declare it. Then the "permission denied" case of `DESIGN.md` section 12 and SPEC 7.1 practically cannot happen on Android. Options: declare `CAMERA` (the plugin then asks at runtime), or do not declare it.
**Answer of the author:** declare `CAMERA`.
**Output:** `DESIGN.md` section 10: the Android manifest declares `CAMERA` and the camera feature with `required="false"`. The implementation is sent back to the implementer to match this.

**Question 2:** the Capacitor template includes its default splash images. Options: leave them (out of the scope of step 11), or generate a MixMate splash.
**Answer of the author:** leave them. No design change.

---

## 2026-11-27 - Pipeline run: `/implement DESIGN.md 11` (delivery: PWA, Android, icon)

**Tool:** Claude Code, three roles: orchestrator (Claude Sonnet 5.5, the `/implement` skill), `implementer` (Sonnet) and `verifier` (Opus, fresh context, read-only).

**Request:** The author asked for step 11, the last one: `ng add @angular/pwa` (service worker and manifest), `npx cap add android` and the app icon (the SPEC constraints on platforms and offline use, section 11 of the design).

**Round log:**
1. Orchestrator: step 0 passed (steps 1-10 `done`, step 11 `open`, clean tree, no `android/` folder, port 4300 free, no browser). BASE = `f2ff379`.
2. Implementer, round 1: status complete, with open questions (Android CAMERA permission, splash, status bar style). 235 tests, build, lint and `cap sync` green. Red run: the new `delivery.spec.ts` failed at collection (no `ngsw-config.json`), and a mutation proof showed that the spec catches a missing `/assets/data/**` line. It did its own PWA check (offline in both engines). The APK was not built, because there is no Android SDK on this machine.
3. Orchestrator: asked the author with `AskUserQuestion` (two decisions, see below). The answer on `CAMERA` departs from the plugin documentation, so it was written into `DESIGN.md` section 10 and committed on its own (`16fd817`). BASE = `16fd817`.
4. Implementer, round 2 (new, small): added the `CAMERA` permission to the Android manifest after a Red run (1 failing test), 235 tests, build, lint and `cap sync` green.
5. Orchestrator: `git add -A` (67 files), the verifier got the design, the scope, the report, the diff command and a list of nine points to check.
6. Verifier, round 1: **PASS**. It ran tests, build and lint itself (235 tests), judged the Red runs credible, compared its own `ngsw.json` with the build output, and proved offline use in its own headed Chromium and WebKit sessions (worker active, 35 + 39 cached files, the server stopped, app, JSON data, 32 images and a cocktail detail still loaded). It looked at three icon files and checked that no generated or machine-specific file is tracked.

**Decisions of the author (`AskUserQuestion`):**
- Declare the Android `CAMERA` permission (the plugin asks at runtime, so "permission denied" can happen on Android). Written into `DESIGN.md` section 10.
- Leave the Capacitor template splash images. No design change.

**Output:**
- `package.json`: `@angular/service-worker` 22.1.7 (from `ng add`; `@angular/pwa` itself is not left in) and `@capacitor/android` 8.5.3. (`ng add @angular/pwa` without a version picked an old v12, so it was run as `@angular/pwa@22.1.8`.)
- Service worker in production builds only (`provideServiceWorker(..., { enabled: !isDevMode() })`), `ngsw-config.json` with a prefetched `app` group and a prefetched `data` group (JSON, 32 cocktail images, icons), `src/manifest.webmanifest` (MixMate, standalone, theme `#0054e9`), and the iOS tags in `src/index.html`.
- `android/` (Capacitor template, `minSdkVersion` 24, `sk.mixmate.app`, `CAMERA` permission and the camera feature with `required="false"`), generated files ignored by Capacitor's own `.gitignore`.
- An original icon (a white cocktail glass with an amber drink on blue): `resources/icon.svg` and `icon-foreground.svg`, PNGs for the PWA (192, 512, maskable 512), the apple-touch-icon (180) and the Android launcher (five densities, rendered with a throw-away Node script and the installed Playwright, nothing added to the project).
- `src/app/delivery.spec.ts`: 16 configuration tests (235 tests in total). Commit `feat: add PWA, Android project and app icon (step 11)`.

**Deviations from the plan:** none against the design. The manifest is at `src/manifest.webmanifest` and the icons are in `src/assets/icon/` (the schematic's `public/` folder was not used).

**Verifier findings (not fixed in this run):**
1. Low: the template test `ExampleInstrumentedTest.java` still expects the package `com.getcapacitor.app` and would fail if the author runs the instrumented tests in Android Studio.
2. Low: the browser-tab icon `src/assets/icon/favicon.png` is still the Ionic logo.
3. Low (design gap): `index.html` has `<base href="/">`. Hosting on a project site such as GitHub Pages (`/mixmate/`) with a plain `ng build` gives a blank page, and a deep link before the service worker is installed gives a 404. A deploy hint is missing.
4. Low (design documentation): section 11 names `@angular/pwa` as the new dependency, but `@angular/service-worker` and `@capacitor/android` were added, and the status column of section 10 still says "to install" for Camera, Preferences and Filesystem.
5. Info: the APK build was not run anywhere (no Android SDK here). After a fresh clone the author must run `npx ng build` and `npx cap sync android` before Android Studio, because the web assets and `capacitor-cordova-android-plugins` are generated and ignored.

**SPEC acceptance criteria:** proven by tests and in the browser: offline use (app shell, routes, JSON data, 32 images, a detail page, in both engines), English UI, and by configuration checks: the manifest, icons, `minSdkVersion` 24, the permissions and the app id. For the author to check manually on devices: building the APK in Android Studio and installing it on the old Android phone or an emulator (also that its WebView is a recent Chromium, because Angular 22 needs about version 119 or newer), the launcher icon, Add to Home Screen on the iPhone over HTTPS with the standalone look and the safe areas, airplane mode, and the camera, permission dialog, haptics and kept photos on both devices.

**Pipeline notes:** the verifier took about 16 minutes and the implementer about 17 minutes, the longest run so far, because of two browser engines, the offline proof and the Android project. This was the last step of the design: all eleven steps are `done`.

---

## 2026-11-27 - Author decisions after step 11 (DESIGN fixes, ounces)

**Tool:** Claude Code (Claude Sonnet 5.5). The two questions of step 4.4 of the skill did not appear as a dialog, so they were asked in text. The author answered "Ano zmen" and added a new request.

**Decision 1 (verifier finding 4):** `DESIGN.md` section 11 named `@angular/pwa` as the new dependency, and section 10 still said "to install" for Camera, Preferences and Filesystem. **Answer of the author:** correct it. **Output:** section 11 now names `@angular/service-worker` and `@capacitor/android`, and section 10 says "installed" for all four plugins.

**Decision 2 (verifier finding 3):** hosting the PWA under a sub-path (GitHub Pages) with a plain build gives a blank page, because `index.html` has `<base href="/">`. **Answer of the author:** write it into the design. **Output:** `DESIGN.md` section 11, a new bullet "Hosting under a sub-path": `npx ng build --base-href /mixmate/` and a copy of `index.html` as `404.html`, or Netlify at the root.

**New request of the author (translated):** wherever amounts in ml are shown, show ounces too (rounded), in the app and in the md files.
- `SPEC.md` (changed at the author's explicit request): "Units" in the constraints now says that an amount in ml is also shown in US fluid ounces, rounded to one decimal place (for example "30 ml (1 oz)"), and the acceptance criterion of 4.1 has the same sentence.
- `DESIGN.md`: section 4.4 (the detail), a new dataset rule in section 5 (1 oz = 29.5735 ml, one decimal, a trailing ".0" dropped, other units unchanged), and a new step 12 in the implementation order (a pure formatting function with tests on the detail page; `open`).
- `docs/BACKLOG.md`: the text of US-4.1.
- Old log entries and the dataset (`cocktails.json`) are not changed: the data stays in ml, and the oz value is only calculated for the display.
- **Rounding rule is my choice** (the author said only "rounded"): one decimal place. Whole ounces would show "0 oz" for 10 or 15 ml. The author can change it.

---

## 2026-11-27 - Pipeline run: `/implement DESIGN.md 12` (ounces next to ml)

**Tool:** Claude Code, three roles: orchestrator (Claude Sonnet 5.5, the `/implement` skill), `implementer` (Sonnet) and `verifier` (Opus, fresh context, read-only).

**Request:** The author asked for step 12, added after the delivery step: wherever an amount in ml is shown, show it also in US fluid ounces, rounded to one decimal place (SPEC "Units", feature 4.1).

**Round log:**
1. Orchestrator: step 0 passed (steps 1-11 `done`, step 12 `open`, clean tree, port 4300 free, no browser). BASE = `566ccc3`.
2. Implementer, round 1: status complete, no open questions, no deviations. 245 tests, build and lint green. Red run: 11 tests failed against a stub before the code was written. It checked the iPhone profile in a headed browser.
3. Orchestrator: `git add -A`, the verifier got the design, the scope, the report, the diff command and a list of six points to check in particular (the arithmetic, one place for amounts, narrow widths, test strength, the rest of the page, the documents).
4. Verifier, round 1: **PASS**. It ran tests, build and lint itself (245 tests), judged the Red run credible, and checked the arithmetic with its own script that uses exact integer arithmetic (every distinct ml amount in the dataset and a sweep from 0 to 1000 ml in steps of 0.5: no difference). It did its own screen check in both profiles at 393, 412 and 360 px.

**Output:**
- `features/cocktail-detail/format-amount.ts` (pure `formatAmount`: 1 oz = 29.5735 ml, `Math.round(x * 10) / 10`, trailing ".0" dropped, other units unchanged) and `format-amount.spec.ts` (9 tests: the five examples, every distinct ml amount of the dataset against a hand-calculated table, the rounding boundaries, fractional ml, 0, other units, no amount).
- `cocktail-detail.page.ts` and its spec: the local function was replaced by the import, the assertions changed to "30 ml (1 oz)", and a Cuba Libre test (50, 120, 10 ml) was added.
- 10 new tests (245 in total). `cocktails.json` is unchanged. Commit `feat: show ml amounts also in ounces on the cocktail detail (step 12)`.

**Deviations from the plan:** none.

**Verifier findings (not fixed in this run):**
1. Info: an amount below about 1.48 ml would show "(0 oz)". No cocktail in the dataset has one (the smallest is 10 ml), and the spec says so on purpose.

**Checked by the verifier in the browser:** "50 ml (1.7 oz)", "120 ml (4.1 oz)", "10 ml (0.3 oz)", "75 ml (2.5 oz)", "30 ml (1 oz)", and unchanged "1 slice" and "as needed". The amount stays on one line at 360 px, even next to a long ingredient name and the "MISSING" badge. The detail page is the only place in the app where an amount is shown. SPEC, DESIGN and BACKLOG describe the same rule as the code.

**SPEC acceptance criteria:** proven by tests and in the browser (both profiles): 4.1 and the "Units" constraint. For the author to check manually: that the ingredient list with the oz values is readable on the real iPhone PWA and in the Android app without zooming.

**Pipeline notes:** one round with no questions. The implementer took about 4 minutes and the verifier about 8 minutes. All twelve steps of the design are now `done`.

---

## 2026-11-27 - Request: extend the catalogue, more European cocktails (design change)

**Tool:** Claude Code (Claude Sonnet 5.5).

**Request (translated):** only extend the catalogue of ingredients and drinks, with more European cocktails and not only American ones, and add photos.

**Why the documents changed first:** `SPEC.md` and `DESIGN.md` said the cocktails come "mainly from the IBA list". European cocktails that are not on that list would not fit this, so the rule was changed before the data. The work is a new step in the design, run through the pipeline like the others.

**Output:**
- `SPEC.md` ("Dataset" in the constraints, changed at the author's explicit request): at least 30 cocktails, and the catalogue is not limited to the IBA list but also contains well-known European cocktails.
- `DESIGN.md`: the dataset rule in section 5 (IBA and well-known European cocktails, every cocktail must be a real documented drink and its recipe source is recorded in `docs/DATA_SOURCES.md`), the risk R1 (not compared with other sources either), and a new step 13 (about 30 more cocktails, about 60 in total, with the ingredients and images they need; `open`).
- Unchanged: the granularity rule for ingredients and the matching rules from SPEC, the model of the data, and the image rules (real JPEG, 5 to 500 KB, one file per cocktail, source recorded).

---

## 2026-11-28 - Pipeline run: `/implement DESIGN.md 13` (extend the catalogue, European cocktails)

**Tool:** Claude Code, three roles: orchestrator (Claude Sonnet 5.5, the `/implement` skill), `implementer` (Sonnet) and `verifier` (Opus, fresh context, read-only).

**Request (translated):** only extend the catalogue of ingredients and drinks, with more European cocktails and not only American ones, and add photos. Before the run, `SPEC.md` ("Dataset") and `DESIGN.md` (section 5, risk R1) were changed so that the catalogue is no longer "mainly from the IBA list", and step 13 was added (commit `d240095`). A harmless change by the Angular CLI in `angular.json` (`"analytics": false`) was committed first as a chore at the author's choice (`05324e5`), because the skill needs a clean tree.

**Round log:**
1. Orchestrator: step 0 passed (steps 1-12 `done`, step 13 `open`, clean tree, port 4300 free, no browser). BASE = `05324e5`.
2. Implementer, round 1 (a long run, about 30 minutes): status complete, with open questions. 254 tests, build and lint green. Red run: 4 specs failed before the data existed. Recipes were fetched and checked against IBA pages and other sources, the images were downloaded from Wikimedia Commons, resized, and each one was looked at.
3. Orchestrator: asked the author with `AskUserQuestion` (three questions). The dialog did not appear, so the run stopped and asked in text. Answers of the author: A for the old recipes (fix only the Espresso Martini), and, by default, keep 60 cocktails and leave the card crop.
4. Implementer, round 2 (the same agent, resumed): re-fetched the IBA page of the Espresso Martini, corrected the coffee liqueur from 10 to 30 ml and added a garnish step, added a test that pins the recipe (Red run: 1 failing test), updated `DATA_SOURCES.md`. 255 tests.
5. Verifier, first attempt: stopped (by the author by mistake) before it reported. Its dev server and browser process were left running, so the orchestrator stopped them before the next attempt.
6. Verifier, round 1 (new, fresh context): **PASS**. It ran tests, build and lint itself (255 tests) and judged both Red runs credible. It fetched the IBA pages itself and compared the recipes: all 18 IBA-based new recipes match exactly, and Hugo, Tinto de Verano, Kalimotxo, Wine Spritzer and Becherovka Tonic match their sources. It looked at all new images, hashed them (no duplicates), confirmed author and licence of all 28 on the Commons API, and did its own screen check in both profiles (60 cards, 60 images, 51 ingredient switches, Discover and detail pages of new drinks).

**Decisions of the author:**
- Old recipes: fix only the Espresso Martini (the other differences from the IBA, Daiquiri, Mojito, Moscow Mule, Dark 'n' Stormy, French 75, Pina Colada, Caipirinha, stay and are documented in `DATA_SOURCES.md`).
- Keep 60 cocktails (28 new). The crop of the card image (16:9) stays as it is.

**Output:**
- `src/assets/data/cocktails.json`: 32 -> 60 cocktails. 21 of the 28 new ones are clearly European: Bellini, Rossini, Negroni Sbagliato, Garibaldi, Hugo, Kir, Kir Royale, Between the Sheets, Corpse Reviver No. 2, Pimm's Cup, Bramble, Hanky Panky, Vesper, Blood and Sand, Rusty Nail, Irish Coffee, Gin Basil Smash, Wine Spritzer, Tinto de Verano, Kalimotxo, Becherovka Tonic. The others: Champagne Cocktail, Paloma, Fernet con Coca, Mint Julep, South Side, Brandy Alexander and Rob Roy.
- `src/assets/data/ingredients.json`: 34 -> 53 (19 new, for example Lillet Blanc, Pimm's, absinthe, Fernet, Becherovka, creme de cassis, red and white wine, lemonade).
- 28 new JPEGs in `src/assets/images/cocktails/`, each with its Commons page, author and licence in `docs/DATA_SOURCES.md`, which also has a new table with the recipe source and check status of all 60 recipes.
- Tests only: `dataset.spec.ts`, `images.spec.ts`, `format-amount.spec.ts` (the table of ml amounts extended, and the key comparison sorts numerically, because the old one could never pass with decimal amounts). 255 tests in total. No app code, model, service or dependency changed. Commit `feat: extend the catalogue to 60 cocktails with more European drinks (step 13)`.

**Deviations from the plan:**
- 28 new cocktails, the low end of "about 30". Pastis was dropped (a single-ingredient drink would always be "missing one" and break the matcher and Discover tests). Radler, Froccs, Black Velvet, Port Tonic, Rebujito, Carajillo, Gimlet, Agua de Valencia, Buck's Fizz and Amaretto Sour were dropped, because no suitable photo or no confidently documented recipe was found.
- Paloma has no salt (there is no salt ingredient), and the garnish of Garibaldi, Bramble and Paloma is only in the step text, because a test forbids two lines of one ingredient in a recipe.

**Verifier findings (not fixed in this run):**
1. Low: `DATA_SOURCES.md` says the new images were resized to 600 px width, but `rossini.jpg` is 528x1280 and `kalimotxo.jpg` is 303x400 (also differs from the "600 px wide" rule of `DESIGN.md` section 5). No test checks the width.
2. Cosmetic: `rossini.jpg` is a poor, very tall phone photo with people's hands and a menu edge on the right; in the 16:9 card only pink foam is visible.
3. Licence: `rusty-nail.jpg` looks like a scan of a printed photo, and the Flickr title credits another user than the recorded author. Covered by risk R2 (the app is not published), re-check before any publication.
4. Info: the Pimm's Cup photo has the Pimm's label, Becherovka Tonic has the name embossed on the glass, Kalimotxo has a white border and a hand. Accepted.
5. Small recipe details: Bellini is built in the glass (the IBA stirs in a mixing glass), Brandy Alexander has no nutmeg garnish, Rob Roy "from memory" has 50 / 25 ml and 2 dashes (Wikipedia gives 45 / 25 ml and 1 dash), the Hugo row does not mention the original lemon balm syrup, and some steps write "creme de cassis" and "Kisfroccs" without accents.
6. Design text: risk R1 in `DESIGN.md` section 15 still says the recipes were not compared with the IBA website, although `DATA_SOURCES.md` now records the checks.

**SPEC acceptance criteria:** proven by tests and in the browser (both profiles): 1.1 and 1.2. For the author to check manually: the photos (does each show the right drink), the five recipes marked "from memory" (Rossini, Negroni Sbagliato, Pimm's Cup, Blood and Sand, Rob Roy, and the old Vodka Martini, Screwdriver, White Russian, Aperol Spritz, Gin and Tonic), the iPhone PWA with the larger first-launch cache (the images total about 7.3 MB, 1.9 MB of it new), and the Android app, which gets the new data only after `npx cap sync android` and a rebuild.

**Pipeline notes:** this was the longest run (the implementer about 31 minutes, the first verifier about 9 minutes before it was stopped, the second about 20 minutes), because of the recipe checks and the image work. The `AskUserQuestion` dialog did not appear again, and the fallback (stop and ask in text) worked. The resumed implementer (the same agent, through `SendMessage`) worked, while a stopped verifier could not be resumed.

---

## 2026-11-28 - Documentation fixes after step 13

**Tool:** Claude Code (Claude Sonnet 5.5). The author asked for the two documentation fixes from the verifier's notes.

**Output:**
- `docs/DATA_SOURCES.md`: the sentence about the image width now names the exceptions (`rossini.jpg` is 528x1280 and cropped, `kalimotxo.jpg` is 303x400 because the source is small, and the Blood and Sand photo was cropped).
- `DESIGN.md` section 15, risk R1: it now says which recipes were checked against the IBA website or another source in step 13, and that a few recipes are still from memory and marked in `docs/DATA_SOURCES.md`.

No code or data changed.

---

## 2026-11-29 - Request: change the catalogue to the author's taste (new step 14)

**Tool:** Claude Code (Claude Sonnet 5.5). The author had tested the app on Netlify on an iPhone and said it all works.

**Request (author, in English):** remove the ingredients cachaça, crème de cassis and Drambuie; add egg whites, Kahlúa and vanilla syrup; remove Caipirinha, Rossini, Bellini and similar, Sbagliato, Kir and Kir Royale, Kalimotxo; add drinks with fruit, for example a blueberry whiskey sour with egg whites and similar combinations; and the Espresso Martini should be with Kahlúa, vanilla syrup, espresso and vodka and maybe coffee bitters.

**Interpretations by the assistant (the author can correct them):**
- Removing an ingredient removes the cocktails that need it. Drambuie is only used by Rusty Nail, so Rusty Nail goes too (crème de cassis is used only by Kir and Kir Royale, cachaça only by Caipirinha).
- "Rossini, Bellini etc." was read as Bellini and Rossini (the prosecco and fruit purée drinks). Mimosa and Hugo stay.
- The ingredient "coffee liqueur" is renamed to Kahlúa (id `kahlua`), because a second ingredient for the same thing would break the ingredient granularity rule of SPEC. Black Russian and White Russian use it too.
- Coffee bitters is added as an optional ingredient of the Espresso Martini ("maybe"). Optional ingredients are ignored by matching, so it does not block the drink.
- The Espresso Martini then follows the author's taste, not the IBA recipe, and `DATA_SOURCES.md` has to say so. Ingredients that no cocktail uses after the changes (peach purée, strawberry) are removed, because a test requires every ingredient to be used.
- The number of new fruit drinks was not given. The target is about 8 to 10, all well-documented drinks with a photo available on Wikimedia Commons.

**Output:** `DESIGN.md`: step 14 in the implementation order (`open`) and a sentence in the dataset rule of section 5 (a documented variant of a classic is a real drink, and a recipe may follow the author's own taste when `DATA_SOURCES.md` says so). The data work is run through the pipeline as step 14.

---

## 2026-11-29 - Step 14 (catalogue to the author's taste) and the end of the strict pipeline

**Tool:** Claude Code (Claude Sonnet 5.5). Roles: orchestrator, `implementer` (Sonnet) for the data work. The verifier was not run: the author then said that the project is finished from the school point of view, and that the strict implementer/verifier flow is no longer needed.

**Result of step 14:**
- Removed: cachaça, crème de cassis, Drambuie, peach purée; Caipirinha, Kir, Kir Royale, Rusty Nail, Bellini, Rossini, Negroni Sbagliato, Kalimotxo.
- `coffee-liqueur` became `kahlua`. New ingredients: egg white, vanilla syrup, coffee bitters, blueberries, raspberries, passion fruit.
- The Espresso Martini follows the author's variant (vodka, Kahlúa, vanilla syrup, espresso, optional coffee bitters).
- 8 new cocktails with photos and sources in `docs/DATA_SOURCES.md`: Blueberry Whiskey Sour, Clover Club, Pornstar Martini, New York Sour, Strawberry Daiquiri, Lemon Drop Martini, Jungle Bird, Sangria. 60 cocktails and 55 ingredients in total.
- Checked by the assistant: tests (270 of 271 pass), build and lint green, and three of the new photos looked at.

**Decisions taken by the assistant (the author gave no answer, and then asked for autonomy):** the Blueberry Whiskey Sour uses a photo of a plain Whiskey Sour with egg white foam (there is no photo of the exact drink on Commons), and the test "every ingredient is required somewhere" has an explicit allow-list with `coffee-bitters` (optional only).

**Known open item:** the 8 image files of the removed cocktails (`caipirinha`, `kir`, `kir-royale`, `rusty-nail`, `rossini`, `bellini`, `negroni-sbagliato`, `kalimotxo`, all `.jpg` in `src/assets/images/cocktails/`) could not be deleted, because the permission system denied `rm` and `git rm`. The test "has no image file that no cocktail uses" fails until the author deletes them.

---

## 2026-11-29 - Extra features without the strict pipeline (steps 15 to 20)

**Tool:** Claude Code (Claude Sonnet 5.5). No implementer/verifier run: after step 14 the author said that the project is finished from the school point of view, asked to relax the rules, to ask only about big feature decisions, and to add as many useful features as possible at the assistant's own judgement. One helper agent (`implementer`, Sonnet) did the data work for the non-alcoholic drinks in parallel, with photos and sources; its photos were looked at by the assistant.

**Request (translated):** the author tested the app on Netlify on an iPhone and it works great. Now relax the rules, do not ask for input unless a big feature decision is needed, build more cool and useful features, and do not use the strict flow unless it is needed. "Do what you want."

**Output (details in `DESIGN.md`, section 16):**
- Data: `abv` on the alcoholic ingredients, six non-alcoholic cocktails with photos (Virgin Mojito, Shirley Temple, Roy Rogers, Arnold Palmer, Virgin Colada, Diabolo Menthe) and three new ingredients (ginger ale, iced tea, mint syrup).
- Find: search ignores accents and finds a cocktail by ingredient; chips "Can make", "Favourites", "No alcohol"; count in the title row.
- Plan: shopping list (cart buttons, "To buy" tab, "Add missing ingredients" on the detail, share as text), "Buy next" tips on Discover, ready-made bars, cocktail of the day, "Surprise me".
- Cook: number of drinks with scaled amounts, units (ml and oz, ml, oz), strength estimate and standard drinks, the screen stays on while the timer runs, similar cocktails, share the recipe.
- Remember: "I made this" count, own notes, backup file (save, copy, restore), "Delete my data".
- Look and legal: dark, light or phone theme (Ionic class-based dark palette), photo credits page (author and licence of every photo) built from `docs/DATA_SOURCES.md` by `scripts/build-credits.mjs`, because the app is now on a public address (Netlify).
- Documents: `DESIGN.md` (screens, services, persistence, steps 15 to 20, section 16), `SPEC.md` (three rows of the out-of-scope table and a section "Added after the submission", changed at the author's request), `docs/BACKLOG.md` (epic E8).

**Checks by the assistant:** about 160 new unit tests (429 in total, all pass except the known orphan-image test), lint and build green, and a headed browser check on the iPhone 15 profile (WebKit) and the Pixel 7 profile (Chromium): Discover with a ready-made bar and the Buy-next tips, the detail with servings and the shopping button, Cocktails with the "No alcohol" chip, the shopping list, and the settings in the dark theme. Controls were measured at 48 px or more (two icon buttons had 47 px and were fixed).

**Findings and open items:**
- The permission system denied `rm` again. The 8 image files of the cocktails removed in step 14 (`caipirinha`, `kir`, `kir-royale`, `rusty-nail`, `rossini`, `bellini`, `negroni-sbagliato`, `kalimotxo`, all `.jpg` in `src/assets/images/cocktails/`) and the helper script `scripts/patch-docs-once.cjs` still have to be deleted by the author. Until the images are gone, the test "has no image file in the folder that no cocktail uses" fails.
- Not done on purpose, as a big decision for the author: adding and editing the author's own recipes (SPEC "Out of scope"), which needs a new data model, a form, and own ingredients.

---

## 2026-11-29 - Own recipes (step 21)

**Tool:** Claude Code (Claude Sonnet 5.5), directly, without the implementer/verifier pipeline (the rules were relaxed, see the entry above).

**Request (translated):** the author answered the open question: "I want adding my own recipes."

**Output (details in `DESIGN.md`, section 17):** `custom-recipes.ts` (pure rules and cleaning), `CustomRecipesService` (storage in Preferences), the merge in `CocktailService` and `IngredientService`, `UserStateService.forgetCocktail`, backup and "Delete my data" including the recipes, the form page `features/recipe-form/` (routes `recipe/new` and `recipe/:id/edit`), the "+" button and "My recipes" chip on Cocktails, the "My recipe" tag, edit and delete on the detail, the placeholder image `custom-cocktail.svg` (also in the service worker config). `SPEC.md`: the out-of-scope row was replaced by "sharing recipes with other users" and a bullet was added to "Added after the submission" (the author asked for this feature). `DESIGN.md` step 21 and section 17, `docs/BACKLOG.md` US-8.7.

**Checks by the assistant:** about 60 new unit tests (rules, cleaning, storage and restart, merge with the matcher, backup round trip, form, detail, list, settings). Lint and build are green. A headed browser check on the iPhone 15 profile (WebKit): wrote a recipe with an own ingredient, saved it, saw it on the detail with the strength and ounces, in the list with the filter "My recipes", reloaded (it stays), opened the edit form (filled). Pixel 7 profile (system Chrome, because the Chromium of Playwright is not installed): dark theme, the error list, and all controls at 48 px or more.

**Findings:**
- The count in the title row said "1 cocktails". Fixed ("1 cocktail").
- The iOS look of Ionic ignores `fill="outline"`, so the text fields got a border of their own for iOS only.
- A bundled ingredient "Elderflower syrup" already exists, so the tests use "Rhubarb syrup" as the own ingredient.
- The 8 orphan images and `scripts/patch-docs-once.cjs` are still waiting for the author to delete them.
