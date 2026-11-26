import { InjectionToken, Service, inject } from '@angular/core';
import { Camera } from '@capacitor/camera';
import type { CameraPlugin } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import type { FilesystemPlugin } from '@capacitor/filesystem';
import { UserStateService } from './user-state.service';

export type CameraApi = Pick<CameraPlugin, 'takePhoto'>;
export type FilesystemApi = Pick<FilesystemPlugin, 'writeFile' | 'readFile' | 'deleteFile' | 'stat' | 'getUri'>;

// The plugins are injected so that the tests can replace them: a Capacitor plugin is a proxy that cannot be
// spied on, the real camera needs a user gesture and a file chooser, and jsdom has no IndexedDB for the web Filesystem.
// The factories return plain objects and not the plugin proxies themselves: when the injector is destroyed Angular
// looks for `ngOnDestroy` on every value, and a Capacitor proxy answers with a function that rejects ("not implemented on web").
export const CAMERA_PLUGIN = new InjectionToken<CameraApi>('Capacitor Camera', {
  factory: () => ({ takePhoto: (options) => Camera.takePhoto(options) }),
});
export const FILESYSTEM_PLUGIN = new InjectionToken<FilesystemApi>('Capacitor Filesystem', {
  factory: () => ({
    writeFile: (options) => Filesystem.writeFile(options),
    readFile: (options) => Filesystem.readFile(options),
    deleteFile: (options) => Filesystem.deleteFile(options),
    stat: (options) => Filesystem.stat(options),
    getUri: (options) => Filesystem.getUri(options),
  }),
});

const PHOTO_FOLDER = 'photos';

/** `takePhoto` rejects with this when the user refused the camera permission, so that the screen can tell them. */
export class CameraPermissionDeniedError extends Error {}

/**
 * Whether the error of the Camera plugin says that the permission was refused. The plugin has no common error code
 * for it ("User denied access to camera" on the web, a message and a plugin-specific code on Android), and a cancelled
 * capture is also an error, so the text is the only thing that tells them apart. Check this on a real device.
 */
function isPermissionDenied(error: unknown): boolean {
  const text = error instanceof Error ? error.message : typeof error === 'object' && error !== null ? JSON.stringify(error) : String(error);
  return /denied|permission/i.test(text);
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Takes photos of cocktails and stores them on the device (DESIGN.md, sections 8 to 10): Capacitor Camera
 * takes the photo, Capacitor Filesystem keeps the file in `Directory.Data`. It hides the platform difference
 * when a photo is shown. It does not store the file name: the caller gives it to `UserStateService.setPhoto`.
 */
@Service()
export class CameraService {
  private readonly camera = inject(CAMERA_PLUGIN);
  private readonly filesystem = inject(FILESYSTEM_PLUGIN);
  private readonly userState = inject(UserStateService);

  /**
   * Takes a photo for a cocktail, saves it as `photos/<cocktail-id>-<timestamp>.jpeg` and deletes the previous
   * photo file of that cocktail. Returns the new file name, or undefined when the user cancelled (nothing changes
   * then). Rejects with `CameraPermissionDeniedError` when the camera permission is denied, so that the screen can
   * tell the user. Any other failure (saving the file) is thrown as it is, and then the previous photo is kept.
   */
  async takePhoto(cocktailId: string): Promise<string | undefined> {
    const webPath = await this.capture();
    if (webPath === undefined) {
      return undefined;
    }

    const fileName = `${cocktailId}-${Date.now()}.jpeg`;
    // The webPath works on every platform (a blob URL on the web, a localhost URL in the Android WebView).
    const base64 = (await readAsDataUrl(await (await fetch(webPath)).blob())).split(',')[1];
    await this.filesystem.writeFile({
      path: `${PHOTO_FOLDER}/${fileName}`,
      directory: Directory.Data,
      data: base64,
      recursive: true,
    });

    await this.deleteFile(this.userState.cocktailPhotos()[cocktailId]);
    return fileName;
  }

  /**
   * A URL that an `<img>` can show for a stored photo, or undefined when the file does not exist (any more).
   * Android: the file URI converted for the WebView. Web (PWA): the file is read back as a data URL.
   */
  async getPhotoUrl(fileName: string): Promise<string | undefined> {
    const options = { path: `${PHOTO_FOLDER}/${fileName}`, directory: Directory.Data };
    try {
      if (Capacitor.isNativePlatform()) {
        await this.filesystem.stat(options); // throws when the file is missing, getUri does not
        return Capacitor.convertFileSrc((await this.filesystem.getUri(options)).uri);
      }
      const { data } = await this.filesystem.readFile(options);
      return typeof data === 'string' ? `data:image/jpeg;base64,${data}` : await readAsDataUrl(data);
    } catch {
      return undefined;
    }
  }

  /** Opens the camera. Returns where the photo can be read, or undefined when nothing was taken. */
  private async capture(): Promise<string | undefined> {
    try {
      // webUseInput: on the web a file input, which opens the camera of an iPhone, instead of PWA Elements.
      const result = await this.camera.takePhoto({ quality: 80, webUseInput: true });
      return result.webPath;
    } catch (error) {
      // Cancelling is also an error of the plugin, and the app only has to tell the user about a refused permission.
      if (isPermissionDenied(error)) {
        throw new CameraPermissionDeniedError('The camera permission was denied.', { cause: error });
      }
      return undefined;
    }
  }

  /** The old photo may already be gone (deleted outside the app), and that is no reason to fail the new one. */
  private async deleteFile(fileName: string | undefined): Promise<void> {
    if (fileName === undefined) {
      return;
    }
    try {
      await this.filesystem.deleteFile({ path: `${PHOTO_FOLDER}/${fileName}`, directory: Directory.Data });
    } catch {
      // Nothing to delete.
    }
  }
}
