import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { SettingsService } from '../../core/services/settings.service';
import { ShareService } from '../../core/services/share.service';
import { UserStateService } from '../../core/services/user-state.service';
import { CocktailDetailPage } from './cocktail-detail.page';

describe('CocktailDetailPage extras (strength, servings, units, shopping list, made it, notes, share, similar)', () => {
  let fixture: ComponentFixture<CocktailDetailPage>;
  let userState: UserStateService;
  let settings: SettingsService;
  let shareText: ReturnType<typeof vi.fn>;

  const root = (): HTMLElement => fixture.nativeElement;
  const q = (testId: string): HTMLElement | null => root().querySelector(`[data-testid="${testId}"]`);
  const text = (testId: string): string => q(testId)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const refresh = async (): Promise<void> => {
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const open = async (id: string): Promise<void> => {
    fixture.componentRef.setInput('id', id);
    await refresh();
  };
  const click = async (testId: string): Promise<void> => {
    q(testId)?.click();
    await refresh();
  };

  beforeEach(async () => {
    await Preferences.clear();
    shareText = vi.fn().mockResolvedValue('copied');
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: ShareService, useValue: { shareText } }],
    });
    userState = TestBed.inject(UserStateService);
    settings = TestBed.inject(SettingsService);
    await Promise.all([userState.ready, settings.ready]);
    fixture = TestBed.createComponent(CocktailDetailPage);
    await open('negroni');
  });

  describe('strength', () => {
    it('shows an estimate with the alcohol and standard drinks', () => {
      expect(text('strength')).toMatch(/^About \d+% alcohol, [\d.]+ standard drinks? \(strong\)$/);
    });

    it('says that a drink has no alcohol', async () => {
      await open('virgin-mojito');

      expect(text('strength')).toBe('No alcohol');
    });
  });

  describe('number of drinks', () => {
    it('starts with one drink and the recipe amounts', () => {
      expect(text('servings')).toBe('1 drink');
      expect(text('amount-gin')).toBe('30 ml (1 oz)');
    });

    it('scales the amounts for more drinks', async () => {
      await click('servings-more');
      await click('servings-more');
      await click('servings-more');

      expect(text('servings')).toBe('4 drinks');
      expect(text('amount-gin')).toBe('120 ml (4.1 oz)');
      expect(text('amount-ice')).toBe('as needed');
    });

    it('cannot go below one or above twelve', async () => {
      expect((q('servings-less') as (HTMLElement & { disabled?: boolean }) | null)?.disabled).toBe(true);
      for (let i = 0; i < 20; i++) {
        q('servings-more')?.click();
        fixture.detectChanges();
      }
      await refresh();

      expect(text('servings')).toBe('12 drinks');
      expect((q('servings-more') as (HTMLElement & { disabled?: boolean }) | null)?.disabled).toBe(true);
    });

    it('goes back to one drink when another cocktail is opened', async () => {
      await click('servings-more');
      expect(text('servings')).toBe('2 drinks');

      await open('daiquiri');

      expect(text('servings')).toBe('1 drink');
    });
  });

  describe('units setting', () => {
    it('shows only ml or only ounces when the user chose so', async () => {
      await settings.update({ units: 'ml' });
      await refresh();
      expect(text('amount-gin')).toBe('30 ml');

      await settings.update({ units: 'oz' });
      await refresh();
      expect(text('amount-gin')).toBe('1 oz');
      expect(text('amount-orange')).toBe('1 slice');
    });
  });

  describe('shopping list', () => {
    it('offers to put the missing ingredients on the list, and only when something is missing', async () => {
      await userState.addAvailable(['gin', 'campari', 'sweet-vermouth']);
      await refresh();
      expect(q('add-missing')).toBeNull();

      await userState.toggleIngredient('sweet-vermouth');
      await refresh();
      expect(text('add-missing')).toBe('Add the missing ingredient to the shopping list');
    });

    it('adds them, and then says so', async () => {
      await userState.addAvailable(['gin']);
      await refresh();
      expect(text('add-missing')).toBe('Add 2 missing ingredients to the shopping list');

      await click('add-missing');

      expect(userState.shoppingListIds().sort()).toEqual(['campari', 'sweet-vermouth']);
      expect(text('add-missing')).toBe('Missing ingredients are on the shopping list');
      expect((q('add-missing') as (HTMLElement & { disabled?: boolean }) | null)?.disabled).toBe(true);
    });
  });

  describe('made it', () => {
    it('says nothing before the first time', () => {
      expect(q('made-text')).toBeNull();
    });

    it('counts how often the cocktail was made', async () => {
      await click('made-button');
      expect(text('made-text')).toMatch(/^Made once, last time on \d{4}-\d{2}-\d{2}\.$/);

      await click('made-button');
      expect(text('made-text')).toMatch(/^Made 2 times, last time on \d{4}-\d{2}-\d{2}\.$/);
      expect(userState.cocktailMade()['negroni']?.count).toBe(2);
    });
  });

  describe('notes', () => {
    const textarea = (): HTMLElement & { value?: string } => q('note') as HTMLElement & { value?: string };
    const leave = async (value: string): Promise<void> => {
      textarea().value = value;
      textarea().dispatchEvent(new CustomEvent('ionBlur'));
      await refresh();
    };

    it('saves the note when the user leaves the field', async () => {
      await leave('Less vermouth');

      expect(userState.cocktailNotes()).toEqual({ negroni: 'Less vermouth' });
    });

    it('shows a stored note and removes it when the field is emptied', async () => {
      await userState.setNote('negroni', 'Orange peel');
      await refresh();
      expect(textarea().value).toBe('Orange peel');

      await leave('');
      expect(userState.cocktailNotes()).toEqual({});
    });

    it('keeps the notes of other cocktails apart', async () => {
      await leave('Negroni note');
      await open('daiquiri');
      expect(textarea().value).toBe('');

      await leave('Daiquiri note');
      expect(userState.cocktailNotes()).toEqual({ negroni: 'Negroni note', daiquiri: 'Daiquiri note' });
    });
  });

  describe('share', () => {
    it('shares the recipe as text for the chosen number of drinks', async () => {
      await click('servings-more');

      await click('share-recipe');

      const [title, body] = shareText.mock.calls[0] as [string, string];
      expect(title).toBe('Negroni');
      expect(body).toContain('Negroni (2 drinks)');
      expect(body).toContain('- 60 ml (2 oz) Gin');
      expect(body).toContain('1. Pour the gin, Campari and sweet vermouth into a mixing glass filled with ice.');
      expect(text('share-message')).toContain('copied');
    });

    it('says nothing when the share sheet was used, and reports a failure', async () => {
      shareText.mockResolvedValue('shared');
      await click('share-recipe');
      expect(q('share-message')).toBeNull();

      shareText.mockResolvedValue('failed');
      await click('share-recipe');
      expect(text('share-message')).toContain('could not');
    });
  });

  describe('similar cocktails', () => {
    it('links to cocktails made from similar ingredients, not to the cocktail itself', () => {
      expect(q('similar')).not.toBeNull();
      expect(q('similar-boulevardier')?.getAttribute('href')).toBe('/cocktail/boulevardier');
      expect(q('similar-negroni')).toBeNull();
      expect(root().querySelectorAll('[data-testid^="similar-"]').length).toBeLessThanOrEqual(4);
    });
  });
});
