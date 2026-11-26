import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, posix, resolve } from 'node:path';

// Step 11 is configuration, not logic. These tests check what a build cannot: that the
// service worker configuration covers the files this project really ships, that the
// manifest and the icons are consistent, and that the Android project allows Android 7.
// They do not replace installing the PWA and the APK on real devices.
const root = process.cwd();
const fromRoot = (...parts: string[]) => resolve(root, ...parts);
const readText = (...parts: string[]) => readFileSync(fromRoot(...parts), 'utf8');
const readJson = <T>(...parts: string[]): T => JSON.parse(readText(...parts)) as T;

function pngSize(file: string): { width: number; height: number } {
  const bytes = readFileSync(file);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function isPng(file: string): boolean {
  const bytes = readFileSync(file);
  return [0x89, 0x50, 0x4e, 0x47].every((byte, index) => bytes[index] === byte);
}

function filesUnder(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

// The same glob rules as the Angular service worker: ** crosses folders, * does not.
function globToRegExp(glob: string): RegExp {
  const source = glob
    .replace(/[.+^${}[\]\\]/g, '\\$&')
    .replace(/\*\*\//g, '\u0000')
    .replace(/\*\*/g, '\u0001')
    .replace(/\*/g, '[^/]*')
    .replace(/\?/g, '[^/]')
    .replace(/\u0000/g, '(?:.+/)?')
    .replace(/\u0001/g, '.*');
  return new RegExp(`^${source}$`);
}

interface AssetGroup {
  name: string;
  installMode?: string;
  resources: { files?: string[] };
}
interface NgswConfig {
  index: string;
  assetGroups: AssetGroup[];
}

interface ManifestIcon {
  src: string;
  sizes: string;
  type?: string;
  purpose?: string;
}
interface Manifest {
  name: string;
  short_name: string;
  display: string;
  start_url: string;
  theme_color: string;
  background_color: string;
  icons: ManifestIcon[];
}

describe('PWA: service worker', () => {
  const angularJson = readJson<{
    projects: { app: { architect: { build: { options: { serviceWorker?: unknown }; configurations: Record<string, { serviceWorker?: unknown }> } } } };
  }>('angular.json');
  const build = angularJson.projects.app.architect.build;

  it('is enabled for the production build only', () => {
    expect(build.configurations['production'].serviceWorker).toBe('ngsw-config.json');
    expect(build.options.serviceWorker).toBeFalsy();
    expect(build.configurations['development'].serviceWorker).toBeFalsy();
  });

  it('registers the worker only in production, so ng serve and the unit tests are not affected', () => {
    const main = readText('src', 'main.ts');
    expect(main).toContain('provideServiceWorker');
    expect(main).toMatch(/enabled:\s*!isDevMode\(\)/);
  });

  describe('ngsw-config.json', () => {
    const config = readJson<NgswConfig>('ngsw-config.json');
    const patterns = config.assetGroups.flatMap((group) =>
      (group.resources.files ?? []).map((glob) => ({ group, regExp: globToRegExp(glob) })),
    );
    const groupsFor = (urlPath: string) =>
      patterns.filter((pattern) => pattern.regExp.test(urlPath)).map((pattern) => pattern.group);

    // The build output goes to www/ without a browser/ sub-folder, so URLs are relative to www/.
    const shipped = (folder: string) =>
      filesUnder(fromRoot('src', 'assets', folder)).map(
        (file) => '/assets/' + posix.relative(fromRoot('src', 'assets').replaceAll('\\', '/'), file.replaceAll('\\', '/')),
      );

    it('caches the app shell on the first load', () => {
      for (const url of ['/index.html', '/manifest.webmanifest', '/main-ABCDEF.js', '/styles-ABCDEF.css']) {
        const groups = groupsFor(url);
        expect(groups.length, url).toBeGreaterThan(0);
        expect(groups.some((group) => group.installMode !== 'lazy'), url).toBe(true);
      }
    });

    it('caches every bundled JSON data file on the first load', () => {
      const files = shipped('data');
      expect(files.length).toBeGreaterThan(0);
      for (const url of files) {
        expect(groupsFor(url).some((group) => group.installMode === 'prefetch'), url).toBe(true);
      }
    });

    it('caches every cocktail image on the first load', () => {
      const files = shipped('images/cocktails');
      expect(files.length).toBeGreaterThanOrEqual(30);
      for (const url of files) {
        expect(groupsFor(url).some((group) => group.installMode === 'prefetch'), url).toBe(true);
      }
    });

    it('caches the icons', () => {
      for (const url of shipped('icon').filter((file) => file.endsWith('.png'))) {
        expect(groupsFor(url).length, url).toBeGreaterThan(0);
      }
    });
  });
});

describe('PWA: manifest and index.html', () => {
  const manifestPath = ['src', 'manifest.webmanifest'];
  const manifest = readJson<Manifest>(...manifestPath);
  const iconFile = (icon: ManifestIcon) => fromRoot('src', icon.src);

  it('names the app MixMate and starts it as a standalone app', () => {
    expect(manifest.name).toBe('MixMate');
    expect(manifest.short_name).toBe('MixMate');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBeTruthy();
  });

  it('uses the Ionic primary colour as theme colour and a hex background colour', () => {
    expect(manifest.theme_color.toLowerCase()).toBe('#0054e9');
    expect(manifest.background_color).toMatch(/^#[0-9a-fA-F]{6}$/);
  });

  it('lists 192 and 512 px icons and a maskable icon, and the files exist with those sizes', () => {
    const sizes = manifest.icons.map((icon) => icon.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
    expect(manifest.icons.some((icon) => icon.purpose?.includes('maskable'))).toBe(true);
    for (const icon of manifest.icons) {
      expect(existsSync(iconFile(icon)), icon.src).toBe(true);
      expect(isPng(iconFile(icon)), icon.src).toBe(true);
      const { width, height } = pngSize(iconFile(icon));
      expect(`${width}x${height}`, icon.src).toBe(icon.sizes);
    }
  });

  describe('index.html', () => {
    const html = readText('src', 'index.html');

    it('links the manifest and sets the theme colour and the title', () => {
      expect(html).toMatch(/<link[^>]+rel="manifest"[^>]+href="manifest\.webmanifest"/);
      expect(html).toMatch(/<meta[^>]+name="theme-color"[^>]+content="#0054e9"/i);
      expect(html).toContain('<title>MixMate</title>');
    });

    it('has what Safari needs for Add to Home Screen', () => {
      expect(html).toMatch(/<meta[^>]+name="apple-mobile-web-app-capable"[^>]+content="yes"/);
      expect(html).toMatch(/<meta[^>]+name="apple-mobile-web-app-title"[^>]+content="MixMate"/);
      expect(html).toContain('viewport-fit=cover');
      const touchIcon = /<link[^>]+rel="apple-touch-icon"[^>]+href="([^"]+)"/.exec(html);
      expect(touchIcon).not.toBeNull();
      const file = fromRoot('src', touchIcon![1]);
      expect(existsSync(file)).toBe(true);
      expect(pngSize(file)).toEqual({ width: 180, height: 180 });
    });
  });
});

describe('Android project', () => {
  const androidRoot = fromRoot('android');
  const mainRes = join(androidRoot, 'app', 'src', 'main', 'res');

  it('is built from the Angular output folder', () => {
    const angularJson = readJson<{
      projects: { app: { architect: { build: { options: { outputPath: { base: string; browser: string } } } } } };
    }>('angular.json');
    const outputPath = angularJson.projects.app.architect.build.options.outputPath;
    const outputFolder = [outputPath.base, outputPath.browser].filter(Boolean).join('/');
    expect(readText('capacitor.config.ts')).toContain(`webDir: '${outputFolder}'`);
  });

  it('allows Android 7.0 (API 24)', () => {
    const variables = readFileSync(join(androidRoot, 'variables.gradle'), 'utf8');
    const minSdk = Number(/minSdkVersion\s*=\s*(\d+)/.exec(variables)?.[1]);
    expect(minSdk).toBeLessThanOrEqual(24);
  });

  it('declares the CAMERA permission, so the plugin asks at runtime, and keeps the camera optional', () => {
    const manifest = readFileSync(join(androidRoot, 'app', 'src', 'main', 'AndroidManifest.xml'), 'utf8');
    // Without the permission the plugin cannot ask, and the "denied" case would never happen.
    expect(manifest).toMatch(/<uses-permission[^>]+android:name="android\.permission\.CAMERA"/);
    // The camera stays optional, so devices and emulators without one can still install the app.
    expect(manifest).toMatch(/<uses-feature[^>]+android:name="android\.hardware\.camera"[^>]+android:required="false"/);
  });

  it('has a MixMate launcher icon in every density', () => {
    const densities: [string, number, number][] = [
      ['mdpi', 48, 108],
      ['hdpi', 72, 162],
      ['xhdpi', 96, 216],
      ['xxhdpi', 144, 324],
      ['xxxhdpi', 192, 432],
    ];
    for (const [density, launcher, foreground] of densities) {
      const folder = join(mainRes, `mipmap-${density}`);
      for (const name of ['ic_launcher.png', 'ic_launcher_round.png']) {
        expect(pngSize(join(folder, name)), `${density}/${name}`).toEqual({ width: launcher, height: launcher });
      }
      expect(pngSize(join(folder, 'ic_launcher_foreground.png')), `${density}/foreground`).toEqual({
        width: foreground,
        height: foreground,
      });
    }
  });

  it('uses the icon colour as the adaptive icon background', () => {
    const background = readFileSync(join(mainRes, 'values', 'ic_launcher_background.xml'), 'utf8');
    expect(background.toLowerCase()).toContain('#0054e9');
  });
});
