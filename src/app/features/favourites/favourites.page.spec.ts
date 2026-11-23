import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { UserStateService } from '../../core/services/user-state.service';
import { FavouritesPage } from './favourites.page';

describe('FavouritesPage before the stored state is loaded', () => {
  it('shows neither the list nor the empty state until loaded() is true', async () => {
    await Preferences.clear();
    await Preferences.set({ key: 'favouriteCocktailIds', value: JSON.stringify(['negroni']) });
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const userState = TestBed.inject(UserStateService);
    const fixture = TestBed.createComponent(FavouritesPage);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(userState.loaded()).toBe(false);
    expect(root.querySelector('[data-testid="no-favourites"]')).toBeNull();
    expect(root.querySelectorAll('app-cocktail-card').length).toBe(0);

    await userState.ready;
    fixture.detectChanges();

    expect(root.querySelector('[data-testid="no-favourites"]')).toBeNull();
    expect(root.querySelectorAll('app-cocktail-card').length).toBe(1);
  });
});

describe('FavouritesPage', () => {
  let fixture: ComponentFixture<FavouritesPage>;
  let userState: UserStateService;

  const root = (): HTMLElement => fixture.nativeElement;
  const q = (testId: string): HTMLElement | null => root().querySelector(`[data-testid="${testId}"]`);
  const names = (): string[] =>
    Array.from(root().querySelectorAll('app-cocktail-card [data-testid="name"]')).map(
      (element) => element.textContent?.trim() ?? '',
    );

  beforeEach(async () => {
    await Preferences.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    userState = TestBed.inject(UserStateService);
    await userState.ready;
    fixture = TestBed.createComponent(FavouritesPage);
    fixture.detectChanges();
  });

  it('explains how to add a favourite when there are none', () => {
    expect(q('no-favourites')?.textContent).toContain('No favourites yet');
    expect(q('no-favourites')?.textContent).toContain('Add to favourites');
    expect(names()).toEqual([]);
  });

  it('lists the favourite cocktails, sorted by name, without the empty state', async () => {
    await userState.toggleFavourite('negroni');
    await userState.toggleFavourite('mojito');
    fixture.detectChanges();

    expect(names()).toEqual(['Mojito', 'Negroni']);
    expect(q('no-favourites')).toBeNull();
  });

  it('links each favourite to its detail', async () => {
    await userState.toggleFavourite('negroni');
    fixture.detectChanges();

    expect(root().querySelector('app-cocktail-card a')?.getAttribute('href')).toBe('/cocktail/negroni');
  });

  it('shows the empty state again when the last favourite is removed', async () => {
    await userState.toggleFavourite('negroni');
    fixture.detectChanges();
    await userState.toggleFavourite('negroni');
    fixture.detectChanges();

    expect(names()).toEqual([]);
    expect(q('no-favourites')).not.toBeNull();
  });

  it('ignores favourites that no longer exist in the dataset', async () => {
    await userState.toggleFavourite('no-such-cocktail');
    await userState.toggleFavourite('negroni');
    fixture.detectChanges();

    expect(names()).toEqual(['Negroni']);
  });
});
