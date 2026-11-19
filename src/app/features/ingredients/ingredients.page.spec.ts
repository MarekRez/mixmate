import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Preferences } from '@capacitor/preferences';
import { IngredientService } from '../../core/services/ingredient.service';
import { UserStateService } from '../../core/services/user-state.service';
import { IngredientsPage } from './ingredients.page';

describe('IngredientsPage before the stored state is loaded', () => {
  it('shows no list and no empty message until loaded() is true, then shows the list', async () => {
    await Preferences.clear();
    const userState = TestBed.inject(UserStateService);
    const fixture = TestBed.createComponent(IngredientsPage);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(userState.loaded()).toBe(false);
    expect(root.querySelectorAll('ion-toggle').length).toBe(0);
    expect(root.querySelector('[data-testid="no-results"]')).toBeNull();

    await userState.ready;
    fixture.detectChanges();

    expect(root.querySelectorAll('ion-toggle').length).toBeGreaterThan(0);
  });
});

describe('IngredientsPage', () => {
  let fixture: ComponentFixture<IngredientsPage>;
  let userState: UserStateService;

  const root = (): HTMLElement => fixture.nativeElement;
  const rowNames = (): string[] =>
    Array.from(root().querySelectorAll('ion-toggle')).map((toggle) => toggle.textContent?.trim() ?? '');
  const toggleFor = (name: string): HTMLElement => {
    const found = Array.from(root().querySelectorAll<HTMLElement>('ion-toggle')).find(
      (toggle) => toggle.textContent?.trim() === name,
    );
    if (!found) {
      throw new Error(`No toggle for ${name}`);
    }
    return found;
  };
  const type = async (value: string | null | undefined): Promise<void> => {
    const searchbar = root().querySelector('ion-searchbar') as HTMLElement;
    searchbar.dispatchEvent(new CustomEvent('ionInput', { detail: { value } }));
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await Preferences.clear();
    userState = TestBed.inject(UserStateService);
    await userState.ready;
    fixture = TestBed.createComponent(IngredientsPage);
    fixture.detectChanges();
  });

  it('lists all non-staple ingredients and no staples', () => {
    const service = TestBed.inject(IngredientService);
    const expected = service.ingredients().filter((ingredient) => !ingredient.staple);

    expect(rowNames().length).toBe(expected.length);
    expect(rowNames()).not.toContain('Ice');
    expect(rowNames()).not.toContain('Water');
  });

  it('groups the ingredients by category with a heading for each group', () => {
    const headings = Array.from(root().querySelectorAll('ion-list-header')).map((header) =>
      header.textContent?.trim(),
    );

    expect(headings[0]).toBe('Spirits');
    expect(headings).toContain('Fruit and herbs');
    expect(headings.at(-1)).toBe('Other');
  });

  it('shows an ingredient as unavailable until it is marked', () => {
    expect((toggleFor('Gin') as HTMLElement & { checked: boolean }).checked).toBe(false);
  });

  it('toggles an ingredient with one change and shows its state', async () => {
    toggleFor('Gin').dispatchEvent(new CustomEvent('ionChange', { detail: { checked: true } }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(userState.availableIngredientIds()).toEqual(['gin']);
    expect((toggleFor('Gin') as HTMLElement & { checked: boolean }).checked).toBe(true);

    toggleFor('Gin').dispatchEvent(new CustomEvent('ionChange', { detail: { checked: false } }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(userState.availableIngredientIds()).toEqual([]);
  });

  it('shows the stored selection as available', async () => {
    await userState.toggleIngredient('vodka');
    fixture.detectChanges();

    expect((toggleFor('Vodka') as HTMLElement & { checked: boolean }).checked).toBe(true);
    expect((toggleFor('Gin') as HTMLElement & { checked: boolean }).checked).toBe(false);
  });

  it('filters the list while typing, ignoring case', async () => {
    await type('GIN');

    expect(rowNames()).toContain('Gin');
    expect(rowNames()).not.toContain('Vodka');
    expect(root().querySelector('[data-testid="no-results"]')).toBeNull();
  });

  it('shows a message when no ingredient matches', async () => {
    await type('zzzz');

    expect(rowNames()).toEqual([]);
    expect(root().querySelector('[data-testid="no-results"]')?.textContent).toContain('No ingredient');
  });

  it('treats a cleared search field (null) as an empty query', async () => {
    await type('gin');
    await type(null);

    expect(rowNames().length).toBeGreaterThan(5);
    expect(root().querySelector('[data-testid="no-results"]')).toBeNull();
  });

  it('does not crash when saving fails', async () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    toggleFor('Gin').dispatchEvent(new CustomEvent('ionChange', { detail: { checked: true } }));
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));

    expect(userState.availableIngredientIds()).toEqual(['gin']);
    spy.mockRestore();
  });
});
