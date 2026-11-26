import { TestBed } from '@angular/core/testing';
import { Capacitor } from '@capacitor/core';
import { MediaType } from '@capacitor/camera';
import { Directory } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';
import type { Mock } from 'vitest';
import { CAMERA_PLUGIN, CameraApi, CameraPermissionDeniedError, CameraService, FILESYSTEM_PLUGIN, FilesystemApi } from './camera.service';
import { UserStateService } from './user-state.service';

// A tiny JPEG as base64 and as the data URL the app shows. The Camera plugin gives the app a URL like this one
// (on the web a blob URL, on Android a localhost URL).
const PHOTO_BASE64 = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==';
const PHOTO_URL = `data:image/jpeg;base64,${PHOTO_BASE64}`;
const NOW = 1_700_000_000_000;

describe('CameraService (features 7.1, 7.2)', () => {
  let camera: CameraService;
  let userState: UserStateService;
  /** The photo folder of the fake Filesystem: path -> base64 content. */
  let files: Map<string, string>;
  let takePhoto: Mock<CameraApi['takePhoto']>;
  let writeFile: Mock<FilesystemApi['writeFile']>;
  let deleteFile: Mock<FilesystemApi['deleteFile']>;
  let readFile: Mock<FilesystemApi['readFile']>;
  let stat: Mock<FilesystemApi['stat']>;
  let getUri: Mock<FilesystemApi['getUri']>;

  // A Capacitor plugin is a proxy that cannot be spied on. The real Camera plugin needs a user gesture and a file
  // chooser, and jsdom has no IndexedDB for the web Filesystem. So the service gets both plugins through injection
  // tokens, and the tests provide fakes at that boundary. Everything the service does around the plugins
  // (file name, order of the calls, what is deleted, error handling) is tested for real.
  beforeEach(async () => {
    await Preferences.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);

    files = new Map<string, string>();
    takePhoto = vi.fn<CameraApi['takePhoto']>().mockResolvedValue({ type: MediaType.Photo, saved: false, webPath: PHOTO_URL });
    writeFile = vi.fn<FilesystemApi['writeFile']>(async (options) => {
      files.set(options.path, options.data as string);
      return { uri: options.path };
    });
    deleteFile = vi.fn<FilesystemApi['deleteFile']>(async (options) => {
      if (!files.delete(options.path)) {
        throw new Error('File does not exist.');
      }
    });
    readFile = vi.fn<FilesystemApi['readFile']>(async (options) => {
      const data = files.get(options.path);
      if (data === undefined) {
        throw new Error('File does not exist.');
      }
      return { data };
    });
    stat = vi.fn<FilesystemApi['stat']>(async (options) => {
      if (!files.has(options.path)) {
        throw new Error('File does not exist.');
      }
      return { name: options.path, type: 'file', size: 1, mtime: 0, uri: options.path };
    });
    getUri = vi.fn<FilesystemApi['getUri']>(async (options) => ({ uri: `file:///data/${options.path}` }));
    TestBed.configureTestingModule({
      providers: [
        { provide: CAMERA_PLUGIN, useValue: { takePhoto } satisfies CameraApi },
        { provide: FILESYSTEM_PLUGIN, useValue: { writeFile, deleteFile, readFile, stat, getUri } satisfies FilesystemApi },
      ],
    });

    userState = TestBed.inject(UserStateService);
    await userState.ready;
    camera = TestBed.inject(CameraService);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('takePhoto', () => {
    it('saves the photo as <cocktail-id>-<timestamp>.jpeg in the photos folder of Directory.Data', async () => {
      const fileName = await camera.takePhoto('negroni');

      expect(fileName).toBe(`negroni-${NOW}.jpeg`);
      expect(writeFile).toHaveBeenCalledTimes(1);
      expect(writeFile).toHaveBeenCalledWith(
        expect.objectContaining({ path: `photos/negroni-${NOW}.jpeg`, directory: Directory.Data, recursive: true }),
      );
      expect(files.get(`photos/negroni-${NOW}.jpeg`)).toBe(PHOTO_BASE64);
    });

    it('opens the camera, and on the web through a file input', async () => {
      await camera.takePhoto('negroni');

      expect(takePhoto).toHaveBeenCalledWith(expect.objectContaining({ webUseInput: true }));
    });

    it('uses a new file name for each photo, so a cached old image is never shown', async () => {
      const first = await camera.takePhoto('negroni');
      vi.setSystemTime(NOW + 1000);
      const second = await camera.takePhoto('negroni');

      expect(second).not.toBe(first);
    });

    it('deletes the previous photo file of the cocktail', async () => {
      files.set('photos/negroni-1.jpeg', 'old');
      await userState.setPhoto('negroni', 'negroni-1.jpeg');

      const fileName = await camera.takePhoto('negroni');

      expect(deleteFile).toHaveBeenCalledWith(expect.objectContaining({ path: 'photos/negroni-1.jpeg', directory: Directory.Data }));
      expect([...files.keys()]).toEqual([`photos/${fileName}`]);
    });

    it('does not touch the photo of another cocktail', async () => {
      files.set('photos/daiquiri-1.jpeg', 'other');
      await userState.setPhoto('daiquiri', 'daiquiri-1.jpeg');

      await camera.takePhoto('negroni');

      expect(deleteFile).not.toHaveBeenCalled();
      expect(files.has('photos/daiquiri-1.jpeg')).toBe(true);
    });

    it('does not delete anything when the cocktail had no photo', async () => {
      await camera.takePhoto('negroni');

      expect(deleteFile).not.toHaveBeenCalled();
    });

    it('still returns the new file name when the previous file is already gone', async () => {
      await userState.setPhoto('negroni', 'negroni-1.jpeg');

      const fileName = await camera.takePhoto('negroni');

      expect(fileName).toBe(`negroni-${NOW}.jpeg`);
      expect(files.has(`photos/${fileName}`)).toBe(true);
    });

    it('keeps the previous photo when the new file cannot be saved', async () => {
      files.set('photos/negroni-1.jpeg', 'old');
      await userState.setPhoto('negroni', 'negroni-1.jpeg');
      writeFile.mockRejectedValue(new Error('No space left'));

      await expect(camera.takePhoto('negroni')).rejects.toThrow('No space left');

      expect(deleteFile).not.toHaveBeenCalled();
      expect(files.get('photos/negroni-1.jpeg')).toBe('old');
    });

    it('returns nothing and changes nothing when the user cancels', async () => {
      files.set('photos/negroni-1.jpeg', 'old');
      await userState.setPhoto('negroni', 'negroni-1.jpeg');
      takePhoto.mockRejectedValue(new Error('User cancelled photos app'));

      const fileName = await camera.takePhoto('negroni');

      expect(fileName).toBeUndefined();
      expect(writeFile).not.toHaveBeenCalled();
      expect(deleteFile).not.toHaveBeenCalled();
    });

    it('treats any other plugin error as cancelled', async () => {
      takePhoto.mockRejectedValue(new Error('Something else happened'));

      expect(await camera.takePhoto('negroni')).toBeUndefined();
      expect(writeFile).not.toHaveBeenCalled();
    });

    it('treats a result without a path as cancelled', async () => {
      takePhoto.mockResolvedValue({ type: MediaType.Photo, saved: false });

      expect(await camera.takePhoto('negroni')).toBeUndefined();
      expect(writeFile).not.toHaveBeenCalled();
    });

    it('rejects with CameraPermissionDeniedError when the camera permission is denied (web error text)', async () => {
      files.set('photos/negroni-1.jpeg', 'old');
      await userState.setPhoto('negroni', 'negroni-1.jpeg');
      takePhoto.mockRejectedValue(new Error('User denied access to camera'));

      await expect(camera.takePhoto('negroni')).rejects.toBeInstanceOf(CameraPermissionDeniedError);

      expect(writeFile).not.toHaveBeenCalled();
      expect(deleteFile).not.toHaveBeenCalled();
      expect(files.get('photos/negroni-1.jpeg')).toBe('old');
    });

    it('rejects with CameraPermissionDeniedError for the error of the native plugin', async () => {
      takePhoto.mockRejectedValue({ message: 'Camera permission denied', code: 'OS-PLUG-CAMR-0003' });

      await expect(camera.takePhoto('negroni')).rejects.toBeInstanceOf(CameraPermissionDeniedError);
    });

    it('does not report a failed file write as a denied permission', async () => {
      writeFile.mockRejectedValue(new Error('No space left'));

      const result = camera.takePhoto('negroni');

      await expect(result).rejects.toThrow('No space left');
      await expect(result).rejects.not.toBeInstanceOf(CameraPermissionDeniedError);
    });

    it('takes a photo again after a denial', async () => {
      takePhoto.mockRejectedValueOnce(new Error('User denied access to camera'));
      await expect(camera.takePhoto('negroni')).rejects.toBeInstanceOf(CameraPermissionDeniedError);

      expect(await camera.takePhoto('negroni')).toBe(`negroni-${NOW}.jpeg`);
    });
  });

  describe('getPhotoUrl', () => {
    it('on the web reads the file back and returns a data URL', async () => {
      files.set('photos/negroni-1.jpeg', PHOTO_BASE64);

      expect(await camera.getPhotoUrl('negroni-1.jpeg')).toBe(PHOTO_URL);
    });

    it('returns nothing when the file is gone', async () => {
      expect(await camera.getPhotoUrl('negroni-1.jpeg')).toBeUndefined();
    });

    it('shows a photo that was just taken', async () => {
      const fileName = await camera.takePhoto('negroni');

      expect(await camera.getPhotoUrl(fileName as string)).toBe(PHOTO_URL);
    });

    describe('on a native platform', () => {
      beforeEach(() => {
        vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
        vi.spyOn(Capacitor, 'convertFileSrc').mockImplementation((uri) => uri.replace('file://', 'http://localhost/_capacitor_file_'));
      });

      it('converts the file URI into a URL the WebView can show', async () => {
        files.set('photos/negroni-1.jpeg', PHOTO_BASE64);

        expect(await camera.getPhotoUrl('negroni-1.jpeg')).toBe('http://localhost/_capacitor_file_/data/photos/negroni-1.jpeg');
        expect(stat).toHaveBeenCalledWith(expect.objectContaining({ path: 'photos/negroni-1.jpeg', directory: Directory.Data }));
        expect(readFile).not.toHaveBeenCalled();
      });

      it('returns nothing when the file is gone', async () => {
        expect(await camera.getPhotoUrl('negroni-1.jpeg')).toBeUndefined();
      });
    });
  });
});
