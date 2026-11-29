import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Preferences } from '@capacitor/preferences';
import { buildBackup, parseBackup } from './backup';
import { BackupService } from './backup.service';
import { DEFAULT_SETTINGS } from '../models/settings';
import { SettingsService, toSettings } from './settings.service';
import { DARK_CLASS, ThemeService, isDark } from './theme.service';
import { UserStateService } from './user-state.service';

describe('toSettings', () => {
  it('uses the defaults for nothing, bad data and unknown values', () => {
    expect(toSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(toSettings('x')).toEqual(DEFAULT_SETTINGS);
    expect(toSettings({ units: 'furlongs', theme: 'pink', keepAwake: 'yes' })).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps valid values and fills in the missing ones', () => {
    expect(toSettings({ units: 'oz', theme: 'dark', keepAwake: false })).toEqual({
      units: 'oz',
      theme: 'dark',
      keepAwake: false,
    });
    expect(toSettings({ units: 'ml' })).toEqual({ ...DEFAULT_SETTINGS, units: 'ml' });
  });
});

describe('SettingsService', () => {
  beforeEach(async () => {
    await Preferences.clear();
  });

  it('starts with the defaults', async () => {
    const service = TestBed.inject(SettingsService);
    await service.ready;

    expect(service.settings()).toEqual(DEFAULT_SETTINGS);
  });

  it('changes a setting, saves it, and loads it again after a restart', async () => {
    const service = TestBed.inject(SettingsService);
    await service.update({ units: 'oz', keepAwake: false });

    expect(service.settings()).toEqual({ units: 'oz', theme: 'system', keepAwake: false });
    expect(JSON.parse((await Preferences.get({ key: 'settings' })).value ?? '{}')).toEqual(service.settings());

    TestBed.resetTestingModule();
    const restarted = TestBed.inject(SettingsService);
    await restarted.ready;
    expect(restarted.settings()).toEqual({ units: 'oz', theme: 'system', keepAwake: false });
  });

  it('ignores an invalid value in a change', async () => {
    const service = TestBed.inject(SettingsService);

    await service.update({ units: 'cups' as never });

    expect(service.settings().units).toBe('both');
  });

  it('falls back to the defaults when the stored value is corrupted', async () => {
    await Preferences.set({ key: 'settings', value: '{broken' });
    const service = TestBed.inject(SettingsService);
    await service.ready;

    expect(service.settings()).toEqual(DEFAULT_SETTINGS);
  });
});

describe('backup file', () => {
  const data = {
    availableIngredientIds: ['gin'],
    favouriteCocktailIds: ['negroni'],
    shoppingListIds: [],
    cocktailNotes: {},
    cocktailMade: {},
  };

  it('is built as JSON with the app name, a version and the data', () => {
    const text = buildBackup(data, DEFAULT_SETTINGS, new Date('2026-11-29T10:00:00Z'));
    const file = JSON.parse(text);

    expect(file).toEqual({
      app: 'mixmate',
      version: 1,
      exportedAt: '2026-11-29T10:00:00.000Z',
      data: { ...data, settings: DEFAULT_SETTINGS },
    });
  });

  it('is read back', () => {
    const parsed = parseBackup(buildBackup(data, DEFAULT_SETTINGS));

    expect(parsed).toEqual({ ok: true, data: { ...data, settings: DEFAULT_SETTINGS } });
  });

  it('rejects text that is not a MixMate backup, with a message', () => {
    for (const text of ['', 'hello', '[]', 'null', '{"app":"other","version":1,"data":{}}']) {
      const parsed = parseBackup(text);
      expect(parsed.ok, text).toBe(false);
      expect(parsed.ok ? '' : parsed.error, text).not.toBe('');
    }
  });

  it('rejects a newer version and a missing data part', () => {
    expect(parseBackup('{"app":"mixmate","version":2,"data":{}}')).toMatchObject({ ok: false });
    expect(parseBackup('{"app":"mixmate","version":1}')).toMatchObject({ ok: false });
    expect(parseBackup('{"app":"mixmate","version":1,"data":[]}')).toMatchObject({ ok: false });
  });
});

describe('BackupService', () => {
  beforeEach(async () => {
    await Preferences.clear();
  });

  it('exports the data and settings and restores them after they were deleted', async () => {
    const userState = TestBed.inject(UserStateService);
    const settings = TestBed.inject(SettingsService);
    const backup = TestBed.inject(BackupService);
    await userState.toggleIngredient('gin');
    await userState.toggleShopping('campari');
    await settings.update({ units: 'ml' });

    const text = await backup.createBackup();
    await userState.resetAll();
    await settings.restore({});
    expect(userState.availableIngredientIds()).toEqual([]);

    const result = await backup.restoreBackup(text);

    expect(result).toEqual({ ok: true });
    expect(userState.availableIngredientIds()).toEqual(['gin']);
    expect(userState.shoppingListIds()).toEqual(['campari']);
    expect(settings.settings().units).toBe('ml');
  });

  it('changes nothing when the text is not a backup', async () => {
    const userState = TestBed.inject(UserStateService);
    const backup = TestBed.inject(BackupService);
    await userState.toggleIngredient('gin');

    const result = await backup.restoreBackup('not json');

    expect(result.ok).toBe(false);
    expect(userState.availableIngredientIds()).toEqual(['gin']);
  });
});

describe('theme', () => {
  it('uses the dark palette for dark, and for system only when the phone is dark', () => {
    expect(isDark('dark', false)).toBe(true);
    expect(isDark('light', true)).toBe(false);
    expect(isDark('system', true)).toBe(true);
    expect(isDark('system', false)).toBe(false);
  });

  it('puts the dark class on the page and takes it off again', async () => {
    await Preferences.clear();
    const root = TestBed.inject(DOCUMENT).documentElement;
    const settings = TestBed.inject(SettingsService);
    TestBed.inject(ThemeService);

    await settings.update({ theme: 'dark' });
    TestBed.tick();
    expect(root.classList.contains(DARK_CLASS)).toBe(true);

    await settings.update({ theme: 'light' });
    TestBed.tick();
    expect(root.classList.contains(DARK_CLASS)).toBe(false);
  });
});
