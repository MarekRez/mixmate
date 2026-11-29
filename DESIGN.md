# MixMate - Design Document

This document explains how MixMate is built. What the app must do is defined in [SPEC.md](SPEC.md), and features are referred to by their number there (e.g. *feature 3.2*).

This document contains no implementation. The type and JSON snippets only describe the shape of the data.

---

## 1. Overview

MixMate is an offline-first mobile app built with Ionic, Angular 22 and Capacitor. It has no backend. The app ships with its recipe data, and all user data stays on the device.

The same code is delivered as a native Android app and as an installable web app (PWA) for iPhone (see section 11).

**Goal and scope:** this document designs everything in [SPEC.md](SPEC.md), features 1.1 to 7.2. Nothing outside SPEC is in scope, and everything under "Out of scope" there is excluded. The work is split into numbered implementation steps (section 14), and each step is one run of the multi-agent pipeline (`/implement DESIGN.md <step>`).

The main interaction:

**Select ingredients → see matching cocktails → open recipe → prepare drink.**

## 2. Design principles

- Keep the number of taps needed to reach a cocktail low.
- Prefer simple local data over backend infrastructure.
- The app must work offline.
- Recipes must stay readable while the user is making a drink.
- Avoid features that do not support the main workflow.
- Keep the architecture simple enough for a semester project.

## 3. Main user flow

1. The user opens the app and lands on Discover.
2. On first use, Discover asks the user to select ingredients (feature 3.3).
3. The user marks available ingredients on the Ingredients screen (2.1, 2.2).
4. The user returns to Discover, which shows the cocktails they can make and those missing one ingredient (3.1, 3.2).
5. The user opens a cocktail and follows the recipe (4.1, 4.2).
6. If needed, the user starts the preparation timer, and the phone vibrates when it ends (5.1, 5.2).
7. The user can mark the cocktail as a favourite or take a photo of the drink (6.1, 7.1).

---

## 4. Navigation and screens

The app uses an Ionic tab bar with four tabs. The cocktail detail opens over the tabs, so the recipe has the whole screen.

| Route | Screen | Features |
|---|---|---|
| `/tabs/discover` (default) | Discover | 3.1, 3.2, 3.3 |
| `/tabs/ingredients` | Ingredients | 2.1, 2.2, 2.4 |
| `/tabs/cocktails` | Cocktails | 4.3, 4.4 |
| `/tabs/favourites` | Favourites | 6.2 |
| `/cocktail/:id` | Cocktail detail | 4.1, 4.2, 5.1, 5.2, 6.1, 7.1 |
| `/recipe/new`, `/recipe/:id/edit` | Form to write or edit an own recipe | extra (section 17) |
| `/settings` | Settings (units, theme, backup, delete my data) | extra (section 16) |
| `/credits` | Photo credits | extra (section 16) |

### 4.1 Discover
- **Can make now** section.
- **Missing one ingredient** section. Each card names the missing ingredient.
- **Empty state:** if no ingredients are selected, a message and a button that opens Ingredients. If nothing can be made, the "Missing one ingredient" section comes first.

### 4.2 Ingredients
- Ingredients are grouped by category, and each has an available/unavailable toggle.
- A search field filters the list by name.
- Staples (ice, water) are not listed.

### 4.3 Cocktails
- The whole catalogue, with search by name and a filter by method.
- Each item shows whether the user can make it now.

### 4.4 Cocktail detail
- Image, name and method.
- Ingredients with amounts. An amount in ml is also shown in ounces. Missing ones are highlighted, and optional ones are labelled.
- Numbered steps.
- A timer, when the recipe or its method needs one.
- A favourite toggle.
- The user's photo, if there is one, and a button to take a new photo.

### 4.5 Favourites
- A list of favourite cocktails. Tapping one opens its detail.
- An empty state that explains how to add a favourite.

### Shared component
- **Cocktail card:** image, name, method, and optionally the name of the missing ingredient (Discover) or a line that says whether the user can make it now (Cocktails). It links to the cocktail detail. Used on Discover, Cocktails and Favourites.

---

## 5. Data model

### Ingredient

```ts
type IngredientCategory =
  'spirits' | 'liqueurs' | 'juices' | 'syrups' |
  'bitters' | 'fruit-and-herbs' | 'mixers' | 'other';

interface Ingredient {
  id: string;            // kebab-case, e.g. 'white-rum'
  name: string;          // English display name
  category: IngredientCategory;
  staple?: boolean;      // ice, water: always available, never missing, not listed
}
```

### Recipe ingredient

```ts
interface RecipeIngredient {
  ingredientId: string;
  amount?: number;       // omitted for "top up", "as needed" or a garnish
  unit: string;          // 'ml', 'dash', 'piece', 'top up', 'as needed'
  optional?: boolean;    // e.g. a garnish; ignored by matching
}
```

### Cocktail

```ts
type PreparationMethod = 'shake' | 'stir' | 'build' | 'blend';

interface Cocktail {
  id: string;            // kebab-case, e.g. 'negroni'
  name: string;
  image: string;         // path under assets/images/cocktails/
  method: PreparationMethod;
  ingredients: RecipeIngredient[];
  instructions: string[];          // one item per numbered step
  preparationTimeSeconds?: number; // if omitted: shake 15 s, stir 30 s, otherwise no timer
}
```

### Match result

This is calculated at runtime and never stored.

```ts
type MatchStatus = 'can-make' | 'missing-one' | 'missing-many';

interface CocktailMatch {
  cocktail: Cocktail;
  missingIngredientIds: string[];  // required, non-staple ingredients the user lacks
  status: MatchStatus;
}
```

### User state

```ts
interface UserState {
  availableIngredientIds: string[];
  favouriteCocktailIds: string[];
  cocktailPhotos: Record<string, string>; // cocktail ID -> photo file name
}
```

### Dataset files

`src/assets/data/ingredients.json`:

```json
[
  { "id": "gin", "name": "Gin", "category": "spirits" },
  { "id": "campari", "name": "Campari", "category": "liqueurs" },
  { "id": "ice", "name": "Ice", "category": "other", "staple": true }
]
```

`src/assets/data/cocktails.json`:

```json
[
  {
    "id": "negroni",
    "name": "Negroni",
    "image": "assets/images/cocktails/negroni.jpg",
    "method": "stir",
    "ingredients": [
      { "ingredientId": "gin", "amount": 30, "unit": "ml" },
      { "ingredientId": "campari", "amount": 30, "unit": "ml" },
      { "ingredientId": "sweet-vermouth", "amount": 30, "unit": "ml" },
      { "ingredientId": "ice", "unit": "as needed" },
      { "ingredientId": "orange", "amount": 1, "unit": "slice", "optional": true }
    ],
    "instructions": [
      "Pour gin, Campari and vermouth into a mixing glass with ice.",
      "Stir until well chilled.",
      "Strain into an old-fashioned glass over fresh ice.",
      "Garnish with an orange slice."
    ]
  }
]
```

Dataset rules:
- At least 30 cocktails (feature 1.1). They come from the IBA official cocktails list and from well-known European cocktails (for example Italian, French, Spanish, German, British and Central European ones), so the catalogue is not only American. Every cocktail must be a real, documented drink, and `docs/DATA_SOURCES.md` records where its recipe comes from. A widely documented variant of a classic counts as a real drink (for example a Blueberry Whiskey Sour). A recipe may follow the author's own taste (for example the Espresso Martini with Kahlúa and vanilla syrup) when `docs/DATA_SOURCES.md` says so.
- All names are in English, and IDs are kebab-case.
- Ingredients are kept simple, as decided in SPEC:
  - a fresh fruit also covers its juice (`lime`, not `lime-juice`),
  - varieties of one spirit are one ingredient (`rum`, `whiskey`),
  - sweet and dry vermouth are separate,
  - there are no substitutes and no hierarchy.
- Amounts are stored in millilitres. Wherever an amount in ml is shown, it is also shown in US fluid ounces (1 oz = 29.5735 ml), rounded to one decimal place with a trailing ".0" dropped, for example "30 ml (1 oz)", "15 ml (0.5 oz)", "10 ml (0.3 oz)". Other units (dash, piece, top up and so on) are shown as they are.
- Every `ingredientId` must exist in `ingredients.json`. A unit test checks this.
- Images are downloaded from the web (Wikipedia / Wikimedia Commons, as 600 px wide JPEG versions) and saved as `assets/images/cocktails/<cocktail-id>.jpg`. Each file must be a real JPEG of 5-500 KB, and no two cocktails share a file. The source URL of each image is recorded in `docs/DATA_SOURCES.md`. These rules are checked by `images.spec.ts`.

---

## 6. Matching logic

For each cocktail:

1. Take its ingredients and drop the optional ones.
2. Drop the staples.
3. The remaining ingredients that are not among the user's available ingredient IDs are the **missing** ones.
4. Classify the cocktail:
   - 0 missing → `can-make` (Discover, "Can make now")
   - 1 missing → `missing-one` (Discover, "Missing one ingredient")
   - 2 or more missing → `missing-many` (only in the full catalogue)

Example: the user has gin and Campari. The Negroni needs gin, Campari and sweet vermouth (ice is a staple, and the orange slice is optional), so the result is `missing-one` with sweet vermouth missing.

The matching is a pure function with no Angular or Capacitor dependencies, so it can be unit-tested directly. It is calculated in one place only (see `CocktailMatcherService`), and screens never repeat it.

---

## 7. Project structure

```text
src/
  app/
    core/
      models/            Ingredient, Cocktail, UserState, CocktailMatch types
      services/          services from section 8
    features/
      tabs/              tab bar layout
      discover/          Discover page
      ingredients/       Ingredients page
      cocktails/         Cocktails page
      cocktail-detail/   Cocktail detail page
      favourites/        Favourites page
    shared/
      components/
        cocktail-card/
  assets/
    data/
      ingredients.json
      cocktails.json
    images/
      cocktails/         catalogue images, named <cocktail-id>.jpg
```

Each page is a standalone component, lazy-loaded from the router.

---

## 8. Services (internal API)

There is no backend, so the app's API is the public interface of its services. Components only talk to these services. They never load JSON files or call Capacitor plugins directly. If an online API is ever added, only the services change.

State is exposed as read-only Angular signals. Methods change the state.

| Service | State (read-only) | Methods | Features |
|---|---|---|---|
| `IngredientService` | all ingredients (`ingredients()`, staples included) | `getById(id)`; `search(query)` returns non-staple ingredients whose name contains the query; `listByCategory(query?)` returns `IngredientGroup[]` (`{category, ingredients}`) of non-staple ingredients in the SPEC category order, optionally filtered by the same name query, and leaves out empty groups | 1.2, 2.1, 2.4 |
| `CocktailService` | all cocktails (`cocktails()`) | `getById(id)`; `search(query?, method?)` filters by name or by the name of an ingredient (ignoring case and accents, name matches first) and by preparation method, and returns the whole catalogue when both are empty | 1.1, 4.3, 4.4 |
| `CocktailMatcherService` | `matches()`: one `CocktailMatch` per cocktail, in catalogue order. `canMake()` and `missingOne()`: the matches with status `can-make` and `missing-one`, each sorted by cocktail name A to Z. All three are recalculated automatically when the available ingredients change. | `getMatch(cocktailId)` returns the match of one cocktail, or `undefined` for an unknown id. The matching rule is **not** a method of this service: it is the standalone pure function `matchCocktail(cocktail, availableIds, stapleIds)` in `core/services/cocktail-matcher.ts` (section 6), and the service only calls it. | 3.1, 3.2, 4.2 |
| `UserStateService` | `availableIngredientIds()`, `favouriteCocktailIds()`, `shoppingListIds()`, `cocktailNotes()`, `cocktailMade()`, `cocktailPhotos()`; `ready`, a `Promise<void>` that resolves when the stored values are loaded; and `loaded()`, a read-only signal that is `false` until then and `true` afterwards | `toggleIngredient(id)`, `toggleFavourite(id)` and `setPhoto(cocktailId, fileName \| null)` (`null` removes the reference). Also `toggleShopping`, `addToShopping`, `markBought`, `addAvailable`, `setNote`, `markMade`, `backupData()`, `restore(raw)` and `resetAll()` (section 16). All three are `async` and return `Promise<void>`, because they save to Preferences. | 2.2, 2.3, 6.1, 6.2, 7.2 |
| `PreparationTimerService` | remaining seconds (or none if no timer is running), and `cocktailId()`, the cocktail the running timer belongs to (so the detail page shows a timer only for the cocktail on screen) | start for a cocktail; cancel | 5.1, 5.2 |
| `SettingsService` | `settings()`: `units` (`both`, `ml`, `oz`), `theme` (`system`, `light`, `dark`), `keepAwake` | `update(change)`, `restore(raw)`. Saved in Preferences, key `settings`. | extra |
| `BackupService` | none | `createBackup()` returns the text of a versioned JSON file, `restoreBackup(text)` replaces the data and settings (nothing changes when the text is not a backup) | extra |
| `ShareService` | none | `shareText(title, text)` uses the share sheet or the clipboard, `copyText(text)` | extra |
| `ScreenWakeLockService`, `ThemeService` | none | keep the screen on while the timer runs; switch the dark palette by class | extra |
| `CameraService` | none | take a photo for a cocktail (returns the file name, or nothing if the user cancelled; if the camera permission is denied it rejects with an error, so that the screen can show a message); get a displayable URL for a photo file | 7.1, 7.2 |

Notes:
- **Loading data:** the JSON files are bundled with the app and loaded once at startup, so the data is available synchronously and works offline.
- **User state is loaded asynchronously:** Capacitor Preferences is asynchronous, so the `UserStateService` signals are empty until `ready` resolves. Every screen that reads the user state (Ingredients, Discover, Cocktails, Favourites, the detail) shows its content, including its empty states, only when `loaded()` is `true`, and shows nothing (or a spinner) before that. Otherwise a user with saved data would briefly see the empty state on every cold start, and a very fast tap on a toggle could save the wrong state. The Ingredients page from step 5 is changed to follow this rule in step 6. Computed values such as the matches in `CocktailMatcherService` need no special handling, because they update when the signals change. The toggle and set methods wait for `ready` themselves.
- **Saving can fail:** a method updates the signal first and then saves. If the save fails (for example blocked browser storage), the method rejects after the state has changed. Callers in screens catch the error and may ignore it, because the app keeps working with the in-memory state.
- **Timer:** `PreparationTimerService` takes the duration from `preparationTimeSeconds` or the default for the method. At zero it shows the end on screen and triggers Capacitor Haptics. On the web, where haptics is not available, it only shows the end on screen.
- **Photos:** `CameraService` takes the photo with Capacitor Camera, saves it with Capacitor Filesystem, deletes the previous photo of that cocktail, and returns the new file name. `UserStateService` then stores the file name.
- **Displaying a photo:** `CameraService` also hides the platform difference. On Android, the file URI is converted to a displayable URL. On the web (PWA), the file is read back and shown as a data URL.

---

## 9. Persistence

| What | Where | Format |
|---|---|---|
| Recipes, ingredients | bundled JSON in `assets/data/` | see section 5 |
| Available ingredients | Capacitor Preferences, key `availableIngredientIds` | JSON array of IDs |
| Favourites | Capacitor Preferences, key `favouriteCocktailIds` | JSON array of IDs |
| Shopping list | Capacitor Preferences, key `shoppingListIds` | JSON array of ingredient IDs |
| Notes | Capacitor Preferences, key `cocktailNotes` | JSON object, cocktail ID → text |
| Made it | Capacitor Preferences, key `cocktailMade` | JSON object, cocktail ID → `{count, last}` |
| Settings | Capacitor Preferences, key `settings` | JSON object |
| Own recipes | Capacitor Preferences, keys `customCocktails` and `customIngredients` | JSON arrays of `Cocktail` and `Ingredient` objects (`custom: true`) |
| Photo references | Capacitor Preferences, key `cocktailPhotos` | JSON object, cocktail ID → file name |
| Photo files | Capacitor Filesystem, `Directory.Data`, folder `photos/` | `<cocktail-id>-<timestamp>.jpeg` |

- `UserStateService` loads all keys at startup and saves a key immediately after each change.
- A missing or invalid value is replaced by an empty default, so the app never crashes on bad stored data (feature 2.3).
- IDs that no longer exist in the dataset are ignored.
- Photo files are saved into `Directory.Data`, because the Camera plugin only returns a temporary file. The service reads the photo from the returned path and writes it as base64 with `writeFile`, because `Filesystem.copy` does not work from a blob URL on the web. Storing images as base64 in Preferences is not suitable.
- A timestamp in the file name makes sure the new image is shown instead of a cached old one.

---

## 10. Native device integrations

Every plugin is used through a service. Each plugin has a web implementation, which is used in the iPhone PWA and in `ng serve`.

| Integration | Capacitor plugin | Used for | Android app | Web / iPhone PWA | Status |
|---|---|---|---|---|---|
| Haptics | `@capacitor/haptics` | vibration when the timer ends | vibrates | nothing (iOS does not let web apps vibrate) | installed |
| Camera | `@capacitor/camera` | taking a photo of a drink | native camera | file input (`webUseInput`), which opens the iPhone camera | installed |
| Preferences | `@capacitor/preferences` | user state | native storage | `localStorage` | installed |
| Filesystem | `@capacitor/filesystem` | storing photo files | app data directory | IndexedDB | installed |

- **Camera permissions:** the Android manifest declares the `CAMERA` permission (the plugin documentation says it is optional, but with it the plugin asks the user at runtime, so the "permission denied" case of section 12 can happen on Android) and the camera feature with `required="false"`, so that a device or emulator without a camera can still install the app. The PWA needs HTTPS for camera access, which the hosting in section 11 provides.
- **Graceful degradation:** if a native capability is not available, the app must not crash. For example, the timer end is always shown on screen as well.
- **Accelerometer:** not used in version 1.

---

## 11. Platforms and delivery

Development happens on Windows and no Mac is available, so a native iOS build is not possible. The same build output is delivered in two ways:

| Target | Build | How it gets on the phone |
|---|---|---|
| **Android** (Android 7.0 or newer) | `ng build`, `npx cap sync android`, then build the APK in Android Studio | Install the APK on the author's previous Android phone (over USB or as a file), or run it in the Android emulator |
| **iPhone** (PWA) | `ng build` with the Angular service worker (`ng add @angular/pwa`) | Deploy to free static hosting over HTTPS (e.g. GitHub Pages, which needs a public repo, or Netlify). Open the link in Safari, then choose Share → Add to Home Screen |

- **Offline:** the service worker caches the app, the JSON data and the cocktail images, so the PWA works offline after the first launch.
- **Storage:** on iPhone, user data and photos live in the browser storage of the web app, so they are only kept on that phone.
- **New dependencies:** `@angular/service-worker` (installed by `ng add @angular/pwa`, the official Angular schematic for the service worker and the web app manifest) and `@capacitor/android` (needed by `npx cap add android`).
- **Hosting under a sub-path:** `index.html` has `<base href="/">`. On a project site such as GitHub Pages (`https://<user>.github.io/mixmate/`) build with `npx ng build --base-href /mixmate/` and copy `index.html` to `404.html` (so that a deep link opens the app). On Netlify or a custom domain at the root, no change is needed.

---

## 12. Error and edge cases

| Case | Behaviour | Feature |
|---|---|---|
| No ingredients selected | Discover shows an empty state with a link to Ingredients | 3.3 |
| Nothing can be made | A message is shown, and "Missing one ingredient" comes first | 3.3 |
| Missing or corrupted stored data | Empty default, no crash | 2.3 |
| Camera permission denied | A message is shown, and the app keeps working | 7.1 |
| Photo capture cancelled | Nothing changes | 7.1 |
| Photo file deleted outside the app | The detail shows no photo, and the reference is removed | 7.2 |
| Cocktail without a timer (build, blend) | No timer is offered | 5.1 |
| Optional and staple ingredients | Ignored by matching | 1.2, 3.1 |

---

## 13. Testing

The acceptance criteria in [SPEC.md](SPEC.md) are the test plan.

**Automated unit tests (Vitest):**
1. Matching logic: `can-make`, `missing-one`, `missing-many`, and the handling of optional and staple ingredients (1.2, 3.1, 3.2).
2. Dataset validation: at least 30 cocktails, and every `ingredientId` exists (1.1).
3. User state: toggling ingredients and favourites, and corrupted stored data (2.2, 2.3, 6.1).
4. Search and filter (2.4, 4.3, 4.4).
5. Timer duration defaults (5.1).

**Manual tests in the Android app (phone or emulator):**
- Haptics at the end of the timer (5.2).
- Taking, replacing and keeping photos, plus permission denied and cancel (7.1, 7.2).

**Manual tests in the iPhone PWA:**
- It installs with Add to Home Screen and works offline in airplane mode.
- The timer end is shown on screen (5.2).
- Taking a photo, and keeping it after the app is closed (7.1, 7.2).

**User test:** the success criterion test with 5 users (SPEC, "Success criterion").

### 13.1 Commands (authoritative)

The implementer and the verifier agents use exactly these commands, from the repository root:

| Purpose | Command | Notes |
|---|---|---|
| Unit tests | `npx ng test --watch=false` | Vitest in jsdom. Capacitor plugins run with their web implementations, so tests use the real plugin (for example Preferences on `localStorage`) and need no mocks. The exception is `CameraService`: jsdom has no IndexedDB and the camera needs a file chooser, so the service gets the Camera and Filesystem plugins through two injection tokens (`CAMERA_PLUGIN`, `FILESYSTEM_PLUGIN`), and its tests provide fakes. |
| Build (also type-checks) | `npx ng build` | Output goes to `www/`, which is git-ignored. |
| Lint | `npx ng lint` | |
| Android sync (step 11 only) | `npx cap sync android` | |

- All of the first three must pass before an agent reports. Failing tests must never be disabled, skipped or deleted.
- Node.js 24.15 or newer is required. If `npx ng` complains about the Node version, stop and report it. Do not work around it.
- Component tests for pages are allowed, but a green build, lint and unit tests do not prove that a screen looks and feels right. For screens, the agents also check the app in a headless browser (section 13.2). What a browser cannot show is checked manually by the author against the acceptance criteria in SPEC.md (see risk R5).

### 13.2 Screen check in a browser (steps 5 to 10)

The tool is the **Playwright CLI** (`playwright-cli`, package `@playwright/cli`), installed globally on the author's machine together with a headless Chromium. It was chosen because it costs the fewest tokens:
- a command prints a few lines, and the page snapshot (about 4 kB for the whole Ingredients page), the console log and the screenshots (about 26 kB) are written to files that the agent opens only when needed;
- it adds no tool definitions to the agent's context, while the Chrome DevTools MCP server adds 32 and needs Chrome started with a debugging port;
- it runs from Bash, so every subagent can use it.

The "Claude in Chrome" extension drives the author's own browser, so subagents and unattended runs cannot use it.

Commands (Bash):

| Purpose | Command |
|---|---|
| Start the app | from the repository root, in the background: `npx ng serve --port 4300 --no-open`, output to a log file in the temp folder. Wait until `curl http://localhost:4300/` returns 200. If port 4300 is already in use, stop that server first. |
| Open a page as an iPhone | `playwright-cli -s=ios open <url> --headed --browser=webkit --device="iPhone 15"`. WebKit is the engine of Safari, and Ionic switches to its iOS look on an iPhone. |
| Open a page as an Android phone | `playwright-cli -s=android open <url> --headed --device="Pixel 7"`. Chromium is the engine of the Android WebView, and Ionic uses its Material look. |
| Read the page | `snapshot` (the text tree is saved to a file, so search it with `grep`), or `find "<text>"`, which prints only the matches with their context. `find` is the cheapest way to check texts and states such as `[checked]`. |
| Act | `click <ref>`, `fill <ref> "<text>"`, `press <key>`, `goto <url>`, `reload`. The refs come from the last snapshot. |
| Look at it | `screenshot --filename=<name>.png`, then read the file with the Read tool |
| Finish | `playwright-cli -s=<name> close`, then stop the dev server: find the process with `netstat -ano \| grep ":4300 .*LISTENING"` and run `taskkill //PID <pid> //T //F` |

Rules:
- Run the `playwright-cli` commands from a temporary folder **outside the repository**. The tool writes `.playwright-cli/` and the screenshots into the current folder, and the repository must stay unchanged (`git status`).
- Use the text commands first. Take at most one screenshot per screen and profile, and look at it only to judge layout, readability, touch target size and whether a state is clearly visible. Do not print whole snapshot files. `playwright-cli --help` (7.7 kB) and the skill `.claude/skills/playwright-cli/SKILL.md` (15 kB) are only for an unclear command, and are read only then.
- The two profiles differ visibly (iOS look against Material look, for example a different toggle and title), so a screen is checked in both. The **implementer** checks the iPhone profile only. The **verifier** checks both, and for the Android profile the text commands are usually enough, plus one screenshot for each new screen. The author's own phone is an iPhone, so the iPhone profile is the main one.
- Do not use the real Android emulator or an Android Studio setup for the agents. It is gigabytes large, the CLI cannot drive it, and it would only add the native parts (haptics, the camera, the APK), which are checked manually on a real phone (step 11).
- **Always open the browser with `--headed`**, so that the author can watch what the agent does. This is a rule of the author. A headed browser is never shut down automatically (headless ones stop after an hour without a command), so it must be closed with `close` at the end. If a session is left over, `playwright-cli close-all` closes it, and `playwright-cli kill-all` kills a stuck one. Run the two profiles one after the other, not at the same time, so that two windows do not cover each other.
- Check the browser console for errors.
- Always close the browser and stop the server before reporting.

What it can prove: texts, states, filtering, navigation, persistence after a reload (Preferences uses `localStorage` in the browser), and console errors. What it cannot prove: haptics, the native camera, the Android app (the APK), installing the iPhone PWA, the safe areas around a notch, the iOS keyboard, and the feel of a real touch. Those stay manual (section 13 and risk R5). WebKit is the engine of Safari, but it is not Safari itself.

---

## 14. Implementation order

Each step is **one run of the pipeline**: `/implement DESIGN.md <step>`. A run implements only its step, treats earlier steps as already present, and must leave unit tests, build and lint green and the app runnable. Tests are written before the code, as required in `agents/claude.md`.

| # | Step | Features | Touches | Status |
|---|---|---|---|---|
| 1 | Models, `matchCocktail` function, `ingredients.json`, `cocktails.json`, cocktail images, `DATA_SOURCES.md`, and their tests | 1.1, 1.2 (and the logic of 3.1, 3.2, 4.2) | `core/models/`, `core/services/cocktail-matcher.ts`, `core/data/`, `assets/` | done |
| 2 | `IngredientService` and `CocktailService`: load the bundled JSON, lookups by ID, non-staple ingredients grouped by category, search by name, filter by method | 2.1, 2.4, 4.3, 4.4 (logic only) | `core/services/` | done |
| 3 | `UserStateService` on Capacitor Preferences: available ingredients, favourites, photo references (the photo map is only stored here). Add `@capacitor/preferences`. Corrupted or unknown stored values give empty defaults. | 2.2, 2.3, 6.1 (state only) | `core/services/`, `package.json` | done |
| 4 | `CocktailMatcherService`: signals with the matches for all cocktails, recalculated when the available ingredients change. It only calls `matchCocktail`. | 3.1, 3.2, 4.2 (wiring only) | `core/services/` | done |
| 5 | App shell and Ingredients page: tab bar with four tabs, lazy routes, placeholder pages for the other tabs, the Ingredients screen. Remove the Ionic starter `home` page. | 2.1, 2.2, 2.4 | `features/tabs/`, `features/ingredients/`, `app.routes.ts` | done |
| 6 | First extend `UserStateService` with the `loaded()` signal and `CocktailMatcherService` with `canMake()`, `missingOne()` and `getMatch(cocktailId)`, exactly as in section 8 (test first). Change the Ingredients page to show its list only when `loaded()` is `true`. Then the cocktail card component and the Discover page, including the empty states. Screens use these signals and never filter or sort `matches()` themselves. | 3.1, 3.2, 3.3 | `core/services/`, `features/ingredients/`, `shared/components/cocktail-card/`, `features/discover/` | done |
| 7 | Cocktail detail page with the missing-ingredient highlighting and the favourite toggle. Add the `/cocktail/:id` route and the link from the cocktail card (the card has no link until now). Also fix the "Select ingredients" button on Discover so that it follows the touch target rule below (it is 36 px high now). | 4.1, 4.2, 6.1 | `features/cocktail-detail/`, `shared/components/cocktail-card/`, `features/discover/`, `app.routes.ts` | done |
| 8 | Cocktails page (search and method filter) and Favourites page | 4.3, 4.4, 6.2 | `features/cocktails/`, `features/favourites/` | done |
| 9 | `PreparationTimerService` and the timer on the detail page, with Capacitor Haptics and the on-screen end. Also make the search field on the Ingredients page at least 48 px high (field and clear button), as step 8 did on Cocktails, so that it follows the touch target rule below (it is 36 px high now). | 5.1, 5.2 | `core/services/`, `features/cocktail-detail/`, `features/ingredients/` | done |
| 10 | `CameraService` and the photo on the detail page. Add `@capacitor/camera` and `@capacitor/filesystem`. | 7.1, 7.2 | `core/services/`, `features/cocktail-detail/`, `package.json` | done |
| 11 | Delivery: `ng add @angular/pwa` (service worker and manifest), `npx cap add android`, app icon | none (SPEC constraints, section 11 here) | `package.json`, `android/`, `ngsw-config.json`, `manifest` | done |
| 12 | Show every amount in ml also in US fluid ounces on the cocktail detail page, as in the dataset rules in section 5 (a pure formatting function with tests, one decimal place, other units unchanged). | 4.1 | `features/cocktail-detail/` | done |
| 13 | Extend the catalogue: about 30 more cocktails (so about 60 in total) with the ingredients they need and their images, with a focus on European cocktails, as in the dataset rules in section 5. The data tests are extended with the new data (for example the table of ml amounts in `format-amount.spec.ts`), and `docs/DATA_SOURCES.md` records the recipe and image sources. | 1.1, 1.2 | `assets/data/`, `assets/images/cocktails/`, `core/data/`, `features/cocktail-detail/` (tests only), `docs/DATA_SOURCES.md` | done |
| 14 | Change the catalogue to the author's taste. Remove the ingredients cachaça, crème de cassis and Drambuie together with the cocktails that need them (Caipirinha, Kir, Kir Royale, Rusty Nail), and also remove Bellini, Rossini, Negroni Sbagliato and Kalimotxo. Ingredients that no cocktail uses any more are removed too. Rename the ingredient coffee liqueur to Kahlúa (id `kahlua`, used by Black Russian, White Russian and the Espresso Martini). Add the ingredients egg white and vanilla syrup (and blueberry or other fruit as the new drinks need). Change the Espresso Martini to the author's recipe: vodka, Kahlúa, vanilla syrup and espresso, with coffee bitters as an optional ingredient. Add fruit-forward cocktails, with egg white where the drink has it, for example a Blueberry Whiskey Sour and similar well-documented fruit sours and fruit drinks. Images, tests and `docs/DATA_SOURCES.md` follow the data. | 1.1, 1.2 | `assets/data/`, `assets/images/cocktails/`, `core/data/`, `features/cocktail-detail/` (tests only), `docs/DATA_SOURCES.md` | done |
| 15 | Alcohol by volume (`abv`) on the alcoholic ingredients, six non-alcoholic cocktails with photos (Virgin Mojito, Shirley Temple, Roy Rogers, Arnold Palmer, Virgin Colada, Diabolo Menthe). | extra | `assets/`, `core/data/` | done |
| 16 | Search ignores accents and also finds a cocktail by the name of an ingredient. Cocktails page: chips "Can make", "Favourites", "No alcohol" and a count. | extra | `core/services/`, `features/cocktails/` | done |
| 17 | Shopping list (Ingredients tab "To buy", the cart buttons, "Add missing to the list" on the detail), share as text. | extra | `core/services/`, `features/ingredients/`, `features/cocktail-detail/` | done |
| 18 | Discover: cocktail of the day, "Surprise me", ready-made bars for a new user, "Buy next" tips (the ingredient that unlocks the most cocktails). | extra | `features/discover/` | done |
| 19 | Detail: number of drinks (amounts scale), strength estimate, "I made this" count, own notes, share the recipe, similar cocktails. | extra | `features/cocktail-detail/` | done |
| 20 | Settings page (units, theme with a manual dark mode, keep the screen awake), backup as a file or text and restore, delete my data. Photo credits page built from `docs/DATA_SOURCES.md` by `scripts/build-credits.mjs`. | extra | `features/settings/`, `features/credits/`, `core/services/`, `scripts/` | done |
| 21 | Own recipes: model, storage, form, edit and delete, backup (section 17). | extra | `core/`, `features/recipe-form/`, `features/cocktails/`, `features/cocktail-detail/` | done |

Rules for all steps:
- Follow the structure in section 7 and the service interface in section 8. A step must not change a data model or a service interface from this document. If a step cannot be done as written, the agent records a deviation, and the author changes the design afterwards.
- Add a dependency only when the step names it above.
- The value of Ionic's `ion-searchbar` can be `null` or `undefined` (for example when it is cleared). A page converts it to an empty string (`value ?? ''`) before it calls a `search` method, and the services keep a plain `string` parameter.
- If a step needs a decision about the direction of the implementation that this document does not make, the agent records it as an open question in its report instead of choosing silently. The orchestrator then asks the author.
- Steps 5 to 10 add screens, so they must follow the UI/UX rules in `agents/claude.md` (large touch targets, mobile layout) and use Ionic components.
- **Touch targets:** every button and other tappable control is at least 48 px high, and this is checked in the screen check by measuring the element in the browser (for example with `eval`). Do not rely on a CSS property by name: `ion-button` ignores `--min-height` (the Discover button had 36 px although the code said 48 px). Use what works, for example the `--padding-top` and `--padding-bottom` properties or the `size` attribute, and check the result.

---

## 16. Extra features (after the school submission)

The school part (steps 1 to 14) is finished. The author then asked for more useful features without the strict pipeline, so steps 15 to 20 were built directly, with unit tests and a browser check on the iPhone and Android profiles. They are all local (no backend), work offline, and keep the 48 px touch target rule. `SPEC.md` has a short section "Added after the submission".

- **Find:** search by name, by ingredient and without accents; filters "Can make", "Favourites", "No alcohol"; count.
- **Plan:** shopping list with a cart button, "Buy next" tips on Discover (a pure function `suggestPurchases` over the matches that miss one ingredient), ready-made bars (`bar-presets.ts`), cocktail of the day (same drink all day) and "Surprise me".
- **Cook:** the number of drinks (1 to 12) scales the amounts, the units can be ml and oz, ml only or oz only, the strength is estimated by `estimateStrength` (alcohol of the required ingredients, diluted by the method: shake x1.25, stir x1.2, build x1.1, blend x1.3, standard drink = 10 g), the screen stays on while the timer runs (Screen Wake Lock API, nothing on a browser without it).
- **Remember:** "I made this" count with the last day, own notes per cocktail, backup of all of this as a versioned JSON file (`{app: "mixmate", version: 1, data}`, photos not included) that can be saved, copied and restored, and "Delete my data" (photos stay).
- **Look:** theme system, light or dark (Ionic class-based dark palette, `ion-palette-dark` on `html`).
- **Credits:** the photo credits page lists author and licence of every photo, which the Creative Commons licences require. `credits.json` is generated from `docs/DATA_SOURCES.md` and a test checks that it is complete and up to date.

Known approximations: the strength is an estimate (a top up counts as 60 ml, fruit as 0 ml). A backup restores ingredients, favourites, shopping list, notes, counts and settings, not photos. The Wake Lock needs a recent Safari (16.4 or newer).

---

## 17. Own recipes (after the school submission)

The author asked for the feature that was out of scope: writing, editing and deleting own cocktails (step 21). It is local like everything else.

**Model.** `Cocktail` and `Ingredient` got an optional `custom: true`. A recipe of the user has the same shape as a bundled one, so matching, search, strength, ounces, favourites, notes and the timer work without changes. Its `image` is the placeholder `assets/images/custom-cocktail.svg` (the user can still add a photo of the made drink on the detail). Every id of something the user made starts with `my-` (`my-garden-gin`, `my-rhubarb-syrup`), so it never clashes with the bundled data; a number is added when the id is taken.

**Services.**
- `CustomRecipesService` (new): only storage. `cocktails()`, `ingredients()`, `ready`, `save(cocktail, newIngredients)` (add or replace), `remove(id)`, `clear()`, `backupData()`, `restore(raw)`. An ingredient of the user that no recipe uses is removed automatically. It does not depend on the other services.
- `CocktailService.cocktails()` and `IngredientService.ingredients()` are now computed: bundled data first, then the user's. The matcher, search and the pages did not change.
- `UserStateService` waits for `CustomRecipesService.ready` before it checks stored ids, and has `forgetCocktail(id)` (favourite, note, count, photo reference of a deleted recipe).
- `custom-recipes.ts` (pure functions, tested): `checkRecipe`, `checkIngredient`, `newCustomId`, `sanitizeCocktails`, `sanitizeIngredients`.

**Rules of a recipe.** Name 1 to 60 characters and not used by another cocktail (ignoring case and accents); at least 2 ingredients, each once; a unit from the list (ml, tsp, dash, splash, piece, slice, wedge, twist, leaf, sprig need an amount above 0, "top up" and "as needed" have none); at least one ingredient that is required and not ice or water; 1 to 20 steps of at most 500 characters; at most 20 lines. At most 100 recipes and 100 own ingredients. A restored backup is cleaned with the same rules (unknown or broken parts are dropped).

**Screens.** The Cocktails tab has a "+" button (`/recipe/new`) and a chip "My recipes" (only when one exists); a card and the detail show a "My recipe" tag. The form `RecipeFormPage`: name, method, ingredient lines (a native `<select>` grouped by category, because the phone shows its own picker; amount, unit, optional), "Ingredient not in the list? Add your own" (name, category, alcohol %; it is stored only when the recipe is saved and uses it), steps, errors in a list. The detail of an own recipe has "Edit the recipe" and "Delete the recipe" (with a confirmation). "Delete my data" in the settings deletes the recipes too.

**Backup.** The backup file (version 1) has the optional keys `customCocktails` and `customIngredients`. A backup without them (made before) leaves the recipes alone; one with them replaces them. Recipes are restored before the favourites and notes, which may refer to them.

**Known limits.** The user's photo files are not deleted from the device when a recipe is deleted (only the reference). There is no timer time per recipe (the default of the method is used). No import of a single recipe from text.

---

## 15. Risks and accepted trade-offs

| # | Risk | Decision |
|---|---|---|
| R1 | The recipes of the first 32 cocktails were written from the AI's memory. In step 13 most of them were compared with the IBA website and the differences were recorded, and most of the 28 new recipes were checked against the IBA website or another source. Five new ones (Rossini, Negroni Sbagliato, Pimm's Cup, Blood and Sand, Rob Roy) and a few old ones are still from memory, and `docs/DATA_SOURCES.md` marks them. | Accepted for now. Spot-check the marked ones before the presentation. |
| R2 | Image licences (CC BY, CC BY-SA) require attribution when the app is published. | Accepted, because the app is not published (SPEC, "Out of scope"). Must be fixed before any publication. |
| R3 | Capacitor plugins behave differently on Android and on the web (storage, camera, haptics). Unit tests run only the web side. | Services hide the difference (sections 8 and 10). Native behaviour is tested manually (section 13). |
| R4 | On the iPhone the PWA keeps data in browser storage, which is lost if the user clears the Safari data of the app. | Accepted for version 1. |
| R5 | Unit tests, build and lint cannot show that a screen looks and feels right, and no automated end-to-end tests exist. | Both agents check the screens of steps 5 to 10 in a headless browser (section 13.2). The author still checks what a browser cannot show: haptics, the camera, the Android app, the iPhone PWA and the feel of a touch. |
| R6 | The Angular CLI refuses to run on Node versions older than 24.15 (and a broken nvm install breaks `npx`). | Documented in `agents/claude.md`. Agents report the problem and do not work around it. |
| R7 | A pipeline run is as good as the design document. A wrong design produces correct code for the wrong thing. | The verifier separates implementation problems from design problems and stops on design problems. The author reads the report. |

---

Scope limits are listed in [SPEC.md](SPEC.md), under "Out of scope". The design must not add anything listed there.
