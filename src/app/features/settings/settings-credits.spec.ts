import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { readFileSync } from 'node:fs';
import cocktailsJson from '../../../assets/data/cocktails.json';
import creditsJson from '../../../assets/data/credits.json';
import { Cocktail } from '../../core/models/cocktail';
import { BackupService } from '../../core/services/backup.service';
import { SettingsService } from '../../core/services/settings.service';
import { ShareService } from '../../core/services/share.service';
import { UserStateService } from '../../core/services/user-state.service';
import { routes } from '../../app.routes';
import { CreditsPage } from '../credits/credits.page';
import { SettingsPage } from './settings.page';

describe('SettingsPage', () => {
  let fixture: ComponentFixture<SettingsPage>;
  let settings: SettingsService;
  let userState: UserStateService;
  let copyText: ReturnType<typeof vi.fn>;
  let router: Router;

  const root = (): HTMLElement => fixture.nativeElement;
  const q = (testId: string): HTMLElement | null => root().querySelector(`[data-testid="${testId}"]`);
  const text = (testId: string): string => q(testId)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const refresh = async (): Promise<void> => {
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const choose = async (testId: string, value: string): Promise<void> => {
    q(testId)?.dispatchEvent(new CustomEvent('ionChange', { detail: { value } }));
    await refresh();
  };

  beforeEach(async () => {
    await Preferences.clear();
    copyText = vi.fn().mockResolvedValue('copied');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'credits', children: [] }]),
        { provide: ShareService, useValue: { copyText, shareText: vi.fn() } },
      ],
    });
    settings = TestBed.inject(SettingsService);
    userState = TestBed.inject(UserStateService);
    router = TestBed.inject(Router);
    await Promise.all([settings.ready, userState.ready]);
    fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
  });

  describe('preferences', () => {
    it('changes the units and saves them', async () => {
      await choose('units', 'oz');

      expect(settings.settings().units).toBe('oz');
      expect(JSON.parse((await Preferences.get({ key: 'settings' })).value ?? '{}').units).toBe('oz');
    });

    it('changes the theme', async () => {
      await choose('theme', 'dark');

      expect(settings.settings().theme).toBe('dark');
    });

    it('ignores a value that is not an option', async () => {
      await choose('units', 'cups');
      await choose('theme', 'pink');

      expect(settings.settings().units).toBe('both');
      expect(settings.settings().theme).toBe('system');
    });

    it('turns keeping the screen awake off and on', async () => {
      const toggle = q('keep-awake') as HTMLElement;

      toggle.dispatchEvent(new CustomEvent('ionChange', { detail: { checked: false } }));
      await refresh();
      expect(settings.settings().keepAwake).toBe(false);

      toggle.dispatchEvent(new CustomEvent('ionChange', { detail: { checked: true } }));
      await refresh();
      expect(settings.settings().keepAwake).toBe(true);
    });

    it('shows the current choices', async () => {
      await settings.update({ units: 'ml', theme: 'light' });
      await refresh();

      expect((q('units') as HTMLElement & { value?: string }).value).toBe('ml');
      expect((q('theme') as HTMLElement & { value?: string }).value).toBe('light');
    });
  });

  describe('backup', () => {
    it('saves a backup file with a dated name and the data', async () => {
      await userState.toggleIngredient('gin');
      const createObjectURL = vi.fn().mockReturnValue('blob:backup');
      const revokeObjectURL = vi.fn();
      Object.assign(URL, { createObjectURL, revokeObjectURL });
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

      q('download-backup')?.click();
      await refresh();

      expect(click).toHaveBeenCalledTimes(1);
      const blob = createObjectURL.mock.calls[0][0] as Blob;
      expect(JSON.parse(await blob.text()).data.availableIngredientIds).toEqual(['gin']);
      expect(text('message')).toContain('saved');
      click.mockRestore();
    });

    it('copies the backup as text', async () => {
      await userState.toggleIngredient('gin');

      q('copy-backup')?.click();
      await refresh();

      const copied = copyText.mock.calls[0][0] as string;
      expect(JSON.parse(copied).data.availableIngredientIds).toEqual(['gin']);
      expect(text('message')).toContain('copied');
    });

    it('says so when the backup could not be copied', async () => {
      copyText.mockResolvedValue('failed');

      q('copy-backup')?.click();
      await refresh();

      expect(text('message')).toContain('could not');
      expect(q('message')?.classList.contains('error')).toBe(true);
    });

    it('restores from pasted text, and only when there is text', async () => {
      const backup = await TestBed.inject(BackupService).createBackup();
      const restore = q('restore-text') as HTMLElement & { disabled?: boolean };
      expect(restore.disabled).toBe(true);

      const area = q('backup-text') as HTMLElement & { value?: string };
      area.value = backup.replace('"availableIngredientIds": []', '"availableIngredientIds": ["campari"]');
      area.dispatchEvent(new CustomEvent('ionInput'));
      await refresh();
      expect(restore.disabled).toBe(false);

      restore.click();
      await refresh();

      expect(userState.availableIngredientIds()).toEqual(['campari']);
      expect(text('message')).toBe('The backup was restored.');
    });

    it('restores from a file', async () => {
      const backup = await TestBed.inject(BackupService).createBackup();
      const file = new File([backup.replace('"availableIngredientIds": []', '"availableIngredientIds": ["lime"]')], 'b.json');
      const input = q('backup-file') as HTMLInputElement;
      Object.defineProperty(input, 'files', { value: [file], configurable: true });

      input.dispatchEvent(new Event('change'));
      await refresh();
      await refresh();

      expect(userState.availableIngredientIds()).toEqual(['lime']);
    });

    it('shows an error and changes nothing for text that is not a backup', async () => {
      await userState.toggleIngredient('gin');
      const area = q('backup-text') as HTMLElement & { value?: string };
      area.value = 'hello';
      area.dispatchEvent(new CustomEvent('ionInput'));
      await refresh();

      q('restore-text')?.click();
      await refresh();

      expect(userState.availableIngredientIds()).toEqual(['gin']);
      expect(text('message')).toContain('not a MixMate backup');
      expect(q('message')?.classList.contains('error')).toBe(true);
    });
  });

  describe('delete my data', () => {
    it('asks first and does nothing when cancelled', async () => {
      await userState.toggleIngredient('gin');

      q('reset')?.click();
      await refresh();
      expect(q('reset-confirm')).not.toBeNull();

      q('reset-cancel')?.click();
      await refresh();

      expect(q('reset')).not.toBeNull();
      expect(userState.availableIngredientIds()).toEqual(['gin']);
    });

    it('deletes the data after the confirmation, but keeps the settings', async () => {
      await userState.toggleIngredient('gin');
      await userState.toggleFavourite('negroni');
      await settings.update({ units: 'ml' });

      q('reset')?.click();
      await refresh();
      q('reset-confirm')?.click();
      await refresh();

      expect(userState.availableIngredientIds()).toEqual([]);
      expect(userState.favouriteCocktailIds()).toEqual([]);
      expect(settings.settings().units).toBe('ml');
      expect(q('reset')).not.toBeNull();
      expect(text('message')).toContain('deleted');
    });
  });

  describe('about', () => {
    it('names the number of cocktails and ingredients', () => {
      expect(text('about')).toMatch(/^\d+ cocktails and \d+ ingredients\./);
    });

    it('has a link to the photo credits', async () => {
      q('credits-link')?.click();
      await fixture.whenStable();

      expect(router.url).toBe('/credits');
    });
  });
});

describe('CreditsPage', () => {
  const cocktails = cocktailsJson as Cocktail[];

  it('has the settings and the credits as routes outside the tab bar', async () => {
    for (const path of ['settings', 'credits']) {
      const route = routes.find((candidate) => candidate.path === path);
      expect(route, path).toBeDefined();
      expect(await route?.loadComponent?.()).toBeDefined();
    }
  });

  it('names the author and the licence of the photo of every cocktail, with a link', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(CreditsPage);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    for (const cocktail of cocktails) {
      const credit = root.querySelector(`[data-testid="credit-${cocktail.id}.jpg"]`);
      expect(credit, cocktail.id).not.toBeNull();
      expect(credit?.textContent, cocktail.id).toMatch(/Photo: .+, (CC|Public|PD)/);
      expect(credit?.querySelector('a')?.getAttribute('href'), cocktail.id).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
    }
  });

  it('is up to date with docs/DATA_SOURCES.md: every author and licence in the credits is in the table', () => {
    const table = readFileSync('docs/DATA_SOURCES.md', 'utf8');

    for (const credit of creditsJson as { cocktail: string; file: string; author: string; licence: string }[]) {
      const row = table.split(/\r?\n/).find((line) => line.includes(`\`${credit.file}\``) && line.includes('commons.wikimedia.org'));
      expect(row, credit.file).toBeDefined();
      expect(row, credit.file).toContain(credit.author);
      expect(row, credit.file).toContain(credit.licence);
    }
  });

  it('has no credit for a photo that is not used', () => {
    const files = new Set(cocktails.map((cocktail) => `${cocktail.id}.jpg`));

    for (const credit of creditsJson as { file: string }[]) {
      expect(files.has(credit.file), credit.file).toBe(true);
    }
  });
});
