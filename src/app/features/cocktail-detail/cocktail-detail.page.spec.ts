import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import type { Mock } from 'vitest';
import { Haptics } from '@capacitor/haptics';
import { Preferences } from '@capacitor/preferences';
import { routes } from '../../app.routes';
import { CameraPermissionDeniedError, CameraService } from '../../core/services/camera.service';
import { CocktailService } from '../../core/services/cocktail.service';
import { PreparationTimerService } from '../../core/services/preparation-timer.service';
import { UserStateService } from '../../core/services/user-state.service';
import { CocktailDetailPage } from './cocktail-detail.page';

describe('CocktailDetailPage', () => {
  let fixture: ComponentFixture<CocktailDetailPage>;
  let userState: UserStateService;

  const root = (): HTMLElement => fixture.nativeElement;
  const q = (testId: string): HTMLElement | null => root().querySelector(`[data-testid="${testId}"]`);
  const text = (testId: string): string => q(testId)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const ingredient = (id: string): HTMLElement | null => q(`ingredient-${id}`);
  const open = (id: string): void => {
    fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
  };
  const select = async (...ids: string[]): Promise<void> => {
    for (const id of ids) {
      await userState.toggleIngredient(id);
    }
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await Preferences.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    userState = TestBed.inject(UserStateService);
    await userState.ready;
    fixture = TestBed.createComponent(CocktailDetailPage);
  });

  describe('recipe (feature 4.1)', () => {
    beforeEach(() => open('negroni'));

    it('shows the image, the name and the preparation method', () => {
      const negroni = TestBed.inject(CocktailService).getById('negroni');
      const image = root().querySelector('img');

      expect(text('name')).toBe('Negroni');
      expect(text('method')).toBe('stir');
      expect(image?.getAttribute('src')).toContain(negroni?.image);
      expect(image?.getAttribute('alt')).toBe('Negroni');
    });

    it('shows each ingredient with its name, amount and unit', () => {
      expect(text('ingredient-gin')).toContain('Gin');
      expect(text('amount-gin')).toBe('30 ml (1 oz)');
      expect(text('amount-sweet-vermouth')).toBe('30 ml (1 oz)');
    });

    it('shows an amount in ml also in ounces, and other units unchanged', () => {
      open('cuba-libre');
      expect(text('amount-rum')).toBe('50 ml (1.7 oz)');
      expect(text('amount-cola')).toBe('120 ml (4.1 oz)');
      expect(text('amount-lime')).toBe('10 ml (0.3 oz)');
      expect(text('amount-ice')).toBe('as needed');
    });

    it('shows only the unit when an ingredient has no amount', () => {
      expect(text('amount-ice')).toBe('as needed');
    });

    it('shows the numbered steps in order', () => {
      const negroni = TestBed.inject(CocktailService).getById('negroni');
      const list = q('steps');
      const steps = Array.from(list?.querySelectorAll('li') ?? []).map((item) => item.textContent?.trim());

      expect(list?.tagName).toBe('OL');
      expect(steps).toEqual(negroni?.instructions);
    });

    it('has a back button to the tabs', () => {
      const back = root().querySelector('ion-back-button');

      expect(back).not.toBeNull();
      expect(back?.getAttribute('default-href') ?? (back as { defaultHref?: string }).defaultHref).toBe(
        '/tabs/discover',
      );
    });
  });

  describe('missing and optional ingredients (feature 4.2)', () => {
    beforeEach(() => open('negroni'));

    it('highlights the required ingredients the user lacks, and only those', async () => {
      await select('gin', 'campari');

      expect(ingredient('sweet-vermouth')?.getAttribute('data-missing')).toBe('true');
      expect(text('missing-sweet-vermouth')).toContain('Missing');
      expect(ingredient('gin')?.getAttribute('data-missing')).toBe('false');
      expect(q('missing-gin')).toBeNull();
      expect(q('missing-campari')).toBeNull();
    });

    it('highlights nothing when the user has all the ingredients', async () => {
      await select('gin', 'campari', 'sweet-vermouth');

      expect(root().querySelectorAll('[data-missing="true"]').length).toBe(0);
    });

    it('updates the highlighting when an ingredient is selected', async () => {
      await select('gin');
      expect(q('missing-campari')).not.toBeNull();

      await select('campari');

      expect(q('missing-campari')).toBeNull();
      expect(q('missing-sweet-vermouth')).not.toBeNull();
    });

    it('never marks a staple as missing', () => {
      expect(q('missing-ice')).toBeNull();
      expect(ingredient('ice')?.getAttribute('data-missing')).toBe('false');
    });

    it('labels an optional ingredient as optional and never as missing', () => {
      expect(text('optional-orange')).toContain('optional');
      expect(q('optional-gin')).toBeNull();
      expect(q('missing-orange')).toBeNull();
    });
  });

  describe('favourite toggle (feature 6.1)', () => {
    it('shows that the cocktail is not a favourite and marks it when tapped', async () => {
      open('negroni');
      const button = q('favourite') as HTMLElement;
      expect(button.getAttribute('aria-pressed')).toBe('false');

      button.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(userState.favouriteCocktailIds()).toEqual(['negroni']);
      expect(q('favourite')?.getAttribute('aria-pressed')).toBe('true');
    });

    it('unmarks a favourite when tapped again', async () => {
      open('negroni');
      await userState.toggleFavourite('negroni');
      fixture.detectChanges();
      expect(q('favourite')?.getAttribute('aria-pressed')).toBe('true');

      (q('favourite') as HTMLElement).click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(userState.favouriteCocktailIds()).toEqual([]);
      expect(q('favourite')?.getAttribute('aria-pressed')).toBe('false');
    });

    it('shows a stored favourite as marked after a restart', async () => {
      await Preferences.set({ key: 'favouriteCocktailIds', value: JSON.stringify(['negroni']) });
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
      await TestBed.inject(UserStateService).ready;
      fixture = TestBed.createComponent(CocktailDetailPage);
      open('negroni');

      expect(q('favourite')?.getAttribute('aria-pressed')).toBe('true');
    });
  });

  describe('preparation timer (features 5.1, 5.2)', () => {
    let timer: PreparationTimerService;
    // The real web implementation of Haptics calls navigator.vibrate, so that is what the tests watch.
    let vibrate: Mock;

    const tick = async (ms: number): Promise<void> => {
      await vi.advanceTimersByTimeAsync(ms);
      fixture.detectChanges();
    };
    const click = (testId: string): void => {
      (q(testId) as HTMLElement).click();
      fixture.detectChanges();
    };

    beforeEach(async () => {
      vibrate = vi.fn();
      Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true, writable: true });
      // The plugin loads its web implementation lazily, so load it before the clock is faked.
      await Haptics.vibrate();
      vibrate.mockClear();
      vi.useFakeTimers();
      timer = TestBed.inject(PreparationTimerService);
    });

    afterEach(() => {
      timer.cancel();
      vi.useRealTimers();
      Reflect.deleteProperty(navigator, 'vibrate');
    });

    it('offers a timer with its duration for a stirred cocktail', () => {
      open('negroni');

      expect(q('timer')).not.toBeNull();
      expect(text('timer-duration')).toContain('0:30');
      expect(q('timer-start')).not.toBeNull();
      expect(q('timer-remaining')).toBeNull();
      expect(q('timer-finished')).toBeNull();
    });

    it('offers a timer with the default duration for a shaken cocktail', () => {
      open('daiquiri');

      expect(text('timer-duration')).toContain('0:15');
    });

    it('offers no timer for a built cocktail without a duration', () => {
      open('mojito');

      expect(q('timer')).toBeNull();
    });

    it('offers no timer for an unknown cocktail', () => {
      open('no-such-cocktail');

      expect(q('timer')).toBeNull();
    });

    it('shows the remaining time after the start, and counts down', async () => {
      open('negroni');

      click('timer-start');
      expect(text('timer-remaining')).toBe('0:30');
      expect(q('timer-start')).toBeNull();

      await tick(5000);
      expect(text('timer-remaining')).toBe('0:25');
    });

    it('cancels the timer and offers the start again', async () => {
      open('negroni');
      click('timer-start');
      await tick(5000);

      click('timer-cancel');

      expect(q('timer-remaining')).toBeNull();
      expect(q('timer-start')).not.toBeNull();
      expect(timer.remainingSeconds()).toBeUndefined();

      await tick(60_000);
      expect(vibrate).not.toHaveBeenCalled();
      expect(q('timer-finished')).toBeNull();
    });

    it('shows a clear end with text when the time is up, and vibrates', async () => {
      open('daiquiri');
      click('timer-start');

      await tick(15_000);

      expect(text('timer-finished')).toContain("Time's up");
      expect(q('timer-finished')?.getAttribute('role')).toBe('alert');
      expect(q('timer-remaining')).toBeNull();
      expect(vibrate).toHaveBeenCalledTimes(1);
    });

    it('still shows the end when haptics are not available', async () => {
      Reflect.deleteProperty(navigator, 'vibrate');
      open('daiquiri');
      click('timer-start');

      await tick(15_000);

      expect(text('timer-finished')).toContain("Time's up");
    });

    it('restarts from the end state, and can dismiss it', async () => {
      open('daiquiri');
      click('timer-start');
      await tick(15_000);

      click('timer-restart');
      expect(q('timer-finished')).toBeNull();
      expect(text('timer-remaining')).toBe('0:15');

      await tick(15_000);
      click('timer-dismiss');
      expect(q('timer-finished')).toBeNull();
      expect(q('timer-start')).not.toBeNull();
    });

    it('stops the timer when the user leaves the page', async () => {
      open('daiquiri');
      click('timer-start');
      await tick(3000);

      fixture.destroy();
      await vi.advanceTimersByTimeAsync(60_000);

      expect(timer.remainingSeconds()).toBeUndefined();
      expect(vibrate).not.toHaveBeenCalled();
    });

    it('stops the timer when Ionic navigates away but keeps the page', async () => {
      open('daiquiri');
      click('timer-start');
      await tick(3000);

      fixture.componentInstance.ionViewWillLeave();
      await tick(60_000);

      expect(timer.remainingSeconds()).toBeUndefined();
      expect(vibrate).not.toHaveBeenCalled();
    });

    it('stops the timer when another cocktail is opened', async () => {
      open('daiquiri');
      click('timer-start');
      await tick(3000);

      open('negroni');

      expect(timer.remainingSeconds()).toBeUndefined();
      expect(q('timer-remaining')).toBeNull();
      expect(q('timer-start')).not.toBeNull();
      await tick(60_000);
      expect(vibrate).not.toHaveBeenCalled();
    });

    it('does not show the running timer of another cocktail', () => {
      const daiquiri = TestBed.inject(CocktailService).getById('daiquiri');
      if (!daiquiri) {
        throw new Error('daiquiri missing');
      }
      timer.start(daiquiri);
      open('negroni');

      expect(q('timer-remaining')).toBeNull();
      expect(q('timer-start')).not.toBeNull();
    });
  });

  describe('photo (features 7.1, 7.2)', () => {
    let camera: CameraService;
    let takePhoto: ReturnType<typeof vi.spyOn>;
    let getPhotoUrl: ReturnType<typeof vi.spyOn>;

    const PHOTO_URL = 'data:image/jpeg;base64,AAAA';
    const photo = (): HTMLImageElement | null => q('photo') as HTMLImageElement | null;
    const flush = async (): Promise<void> => {
      await fixture.whenStable();
      fixture.detectChanges();
    };
    const tapPhotoButton = async (): Promise<void> => {
      (q('photo-button') as HTMLElement).click();
      await flush();
    };

    beforeEach(() => {
      // The camera and the file storage are covered in the CameraService spec. Here the page is tested against it.
      camera = TestBed.inject(CameraService);
      takePhoto = vi.spyOn(camera, 'takePhoto').mockResolvedValue(undefined);
      getPhotoUrl = vi.spyOn(camera, 'getPhotoUrl').mockResolvedValue(PHOTO_URL);
    });

    it('offers to take a photo and shows no photo when there is none', async () => {
      open('negroni');
      await flush();

      expect(photo()).toBeNull();
      expect(text('photo-button')).toContain('Take photo');
      expect(getPhotoUrl).not.toHaveBeenCalled();
    });

    it('shows the stored photo and offers to replace it', async () => {
      await userState.setPhoto('negroni', 'negroni-1.jpeg');
      open('negroni');
      await flush();

      expect(getPhotoUrl).toHaveBeenCalledWith('negroni-1.jpeg');
      expect(photo()?.getAttribute('src')).toBe(PHOTO_URL);
      expect(photo()?.getAttribute('alt')).toContain('Negroni');
      expect(text('photo-button')).toContain('Replace photo');
    });

    it('shows no photo, and no photo button, before the stored state is loaded', async () => {
      await Preferences.clear();
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
      const early = TestBed.createComponent(CocktailDetailPage);
      early.componentRef.setInput('id', 'negroni');
      early.detectChanges();
      const element = early.nativeElement as HTMLElement;

      expect(element.querySelector('[data-testid="photo-button"]')).toBeNull();
      expect(element.querySelector('[data-testid="photo"]')).toBeNull();

      await TestBed.inject(UserStateService).ready;
      early.detectChanges();

      expect(element.querySelector('[data-testid="photo-button"]')).not.toBeNull();
    });

    it('stores and shows the new photo after a capture', async () => {
      takePhoto.mockResolvedValue('negroni-2.jpeg');
      open('negroni');
      await flush();

      await tapPhotoButton();
      await flush();

      expect(takePhoto).toHaveBeenCalledWith('negroni');
      expect(userState.cocktailPhotos()).toEqual({ negroni: 'negroni-2.jpeg' });
      expect(getPhotoUrl).toHaveBeenCalledWith('negroni-2.jpeg');
      expect(photo()?.getAttribute('src')).toBe(PHOTO_URL);
      expect(text('photo-button')).toContain('Replace photo');
      expect(q('photo-message')).toBeNull();
    });

    it('shows the new photo instead of the previous one', async () => {
      await userState.setPhoto('negroni', 'negroni-1.jpeg');
      getPhotoUrl.mockImplementation(async (name: string) => `data:image/jpeg;base64,${name}`);
      takePhoto.mockResolvedValue('negroni-2.jpeg');
      open('negroni');
      await flush();
      expect(photo()?.getAttribute('src')).toContain('negroni-1.jpeg');

      await tapPhotoButton();
      await flush();

      expect(userState.cocktailPhotos()).toEqual({ negroni: 'negroni-2.jpeg' });
      expect(photo()?.getAttribute('src')).toContain('negroni-2.jpeg');
    });

    it('changes nothing and shows no message when the capture is cancelled', async () => {
      await userState.setPhoto('negroni', 'negroni-1.jpeg');
      open('negroni');
      await flush();

      await tapPhotoButton();

      expect(takePhoto).toHaveBeenCalledTimes(1);
      expect(userState.cocktailPhotos()).toEqual({ negroni: 'negroni-1.jpeg' });
      expect(photo()?.getAttribute('src')).toBe(PHOTO_URL);
      expect(q('photo-message')).toBeNull();
    });

    it('shows a message only when takePhoto rejects with the permission error, and keeps working', async () => {
      takePhoto.mockRejectedValue(new CameraPermissionDeniedError('User denied access to camera'));
      open('negroni');
      await flush();

      await tapPhotoButton();

      expect(text('photo-message')).toContain('camera is not allowed');
      expect(q('photo-message')?.getAttribute('role')).toBe('alert');
      expect(userState.cocktailPhotos()).toEqual({});
      expect((q('photo-button') as HTMLButtonElement | null)?.hasAttribute('disabled')).toBe(false);
      expect(q('favourite')).not.toBeNull();
      expect(q('ingredients')).not.toBeNull();
    });

    it('can take a photo again after the permission was denied, and the message goes away', async () => {
      takePhoto.mockRejectedValueOnce(new CameraPermissionDeniedError('denied')).mockResolvedValue('negroni-2.jpeg');
      open('negroni');
      await flush();
      await tapPhotoButton();
      expect(q('photo-message')).not.toBeNull();

      await tapPhotoButton();
      await flush();

      expect(takePhoto).toHaveBeenCalledTimes(2);
      expect(q('photo-message')).toBeNull();
      expect(userState.cocktailPhotos()).toEqual({ negroni: 'negroni-2.jpeg' });
    });

    it('does not show the permission message for another error', async () => {
      takePhoto.mockRejectedValue(new Error('No space left'));
      open('negroni');
      await flush();

      await tapPhotoButton();

      expect(text('photo-message')).not.toContain('not allowed');
    });

    it('shows a short generic message when the photo cannot be saved, and keeps the old photo', async () => {
      await userState.setPhoto('negroni', 'negroni-1.jpeg');
      takePhoto.mockRejectedValue(new Error('No space left'));
      open('negroni');
      await flush();

      await tapPhotoButton();

      expect(text('photo-message')).toContain('could not be saved');
      expect(userState.cocktailPhotos()).toEqual({ negroni: 'negroni-1.jpeg' });
      expect(photo()?.getAttribute('src')).toBe(PHOTO_URL);
      expect((q('photo-button') as HTMLButtonElement | null)?.hasAttribute('disabled')).toBe(false);
    });

    it('can take a photo again after any error (the busy state is reset)', async () => {
      takePhoto.mockRejectedValueOnce(new Error('No space left')).mockRejectedValueOnce(new CameraPermissionDeniedError('denied'));
      open('negroni');
      await flush();

      await tapPhotoButton();
      await tapPhotoButton();
      await tapPhotoButton();

      expect(takePhoto).toHaveBeenCalledTimes(3);
    });

    it('shows no photo and removes the reference when the photo file was deleted outside the app', async () => {
      await userState.setPhoto('negroni', 'negroni-1.jpeg');
      getPhotoUrl.mockResolvedValue(undefined);
      open('negroni');
      await flush();
      await flush();

      expect(photo()).toBeNull();
      expect(userState.cocktailPhotos()).toEqual({});
      expect(text('photo-button')).toContain('Take photo');
      expect(await Preferences.get({ key: 'cocktailPhotos' })).toEqual({ value: '{}' });
    });

    it('keeps the photos of other cocktails when one reference is removed', async () => {
      await userState.setPhoto('negroni', 'negroni-1.jpeg');
      await userState.setPhoto('daiquiri', 'daiquiri-1.jpeg');
      getPhotoUrl.mockImplementation(async (name: string) => (name.startsWith('negroni') ? undefined : PHOTO_URL));
      open('negroni');
      await flush();
      await flush();

      expect(userState.cocktailPhotos()).toEqual({ daiquiri: 'daiquiri-1.jpeg' });
    });

    it('shows only the photo of the cocktail on screen', async () => {
      await userState.setPhoto('negroni', 'negroni-1.jpeg');
      open('negroni');
      await flush();
      expect(photo()).not.toBeNull();

      open('daiquiri');
      await flush();

      expect(photo()).toBeNull();
      expect(text('photo-button')).toContain('Take photo');
    });

    it('does not start a second capture while one is open', async () => {
      let finish: (name: string | undefined) => void = () => undefined;
      takePhoto.mockImplementation(() => new Promise<string | undefined>((resolve) => (finish = resolve)));
      open('negroni');
      await flush();

      (q('photo-button') as HTMLElement).click();
      fixture.detectChanges();
      (q('photo-button') as HTMLElement).click();
      fixture.detectChanges();

      expect(takePhoto).toHaveBeenCalledTimes(1);
      finish(undefined);
      await flush();
      await tapPhotoButton();
      expect(takePhoto).toHaveBeenCalledTimes(2);
    });

    it('offers no photo for an unknown cocktail', async () => {
      open('no-such-cocktail');
      await flush();

      expect(q('photo-button')).toBeNull();
    });
  });

  describe('before the stored state is loaded', () => {
    it('shows the recipe but neither the user state parts nor an empty state', async () => {
      await Preferences.clear();
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
      const early = TestBed.createComponent(CocktailDetailPage);
      early.componentRef.setInput('id', 'negroni');
      early.detectChanges();
      const element = early.nativeElement as HTMLElement;

      expect(element.querySelector('[data-testid="name"]')?.textContent?.trim()).toBe('Negroni');
      expect(element.querySelector('[data-testid="favourite"]')).toBeNull();
      expect(element.querySelector('[data-testid="ingredients"]')).toBeNull();
      expect(element.querySelector('[data-testid="not-found"]')).toBeNull();

      await TestBed.inject(UserStateService).ready;
      early.detectChanges();

      expect(element.querySelector('[data-testid="favourite"]')).not.toBeNull();
      expect(element.querySelector('[data-testid="ingredients"]')).not.toBeNull();
    });
  });

  describe('unknown cocktail', () => {
    it('shows a message and a way back instead of crashing', () => {
      open('no-such-cocktail');

      expect(text('not-found')).toContain('not found');
      expect(q('name')).toBeNull();
      expect(q('favourite')).toBeNull();
      expect(q('not-found')?.querySelector('ion-button')).not.toBeNull();
    });

    it('opens Discover from the message', async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideRouter([{ path: 'tabs/discover', children: [] }])] });
      await TestBed.inject(UserStateService).ready;
      fixture = TestBed.createComponent(CocktailDetailPage);
      open('no-such-cocktail');

      (q('not-found')?.querySelector('ion-button') as HTMLElement).click();
      await fixture.whenStable();

      expect(TestBed.inject(Router).url).toBe('/tabs/discover');
    });

    it('shows the not-found message when there is no id at all', () => {
      fixture.detectChanges();

      expect(q('not-found')).not.toBeNull();
    });
  });
});

describe('cocktail detail route', () => {
  it('is a lazy route outside the tab bar', async () => {
    const route = routes.find((candidate) => candidate.path === 'cocktail/:id');

    expect(route).toBeDefined();
    const component = await route?.loadComponent?.();
    expect(component).toBe(CocktailDetailPage);
  });
});
