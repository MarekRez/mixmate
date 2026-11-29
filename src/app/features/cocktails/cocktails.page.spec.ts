import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { CocktailService } from '../../core/services/cocktail.service';
import { UserStateService } from '../../core/services/user-state.service';
import { CocktailsPage } from './cocktails.page';

describe('CocktailsPage before the stored state is loaded', () => {
  it('shows no list and no empty message until loaded() is true, then shows the catalogue', async () => {
    await Preferences.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const userState = TestBed.inject(UserStateService);
    const fixture = TestBed.createComponent(CocktailsPage);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(userState.loaded()).toBe(false);
    expect(root.querySelectorAll('app-cocktail-card').length).toBe(0);
    expect(root.querySelector('[data-testid="no-results"]')).toBeNull();

    await userState.ready;
    fixture.detectChanges();

    expect(root.querySelectorAll('app-cocktail-card').length).toBeGreaterThan(0);
  });
});

describe('CocktailsPage', () => {
  let fixture: ComponentFixture<CocktailsPage>;
  let userState: UserStateService;
  let service: CocktailService;

  const root = (): HTMLElement => fixture.nativeElement;
  const cards = (): HTMLElement[] => Array.from(root().querySelectorAll<HTMLElement>('app-cocktail-card'));
  const textOf = (card: HTMLElement, testId: string): string =>
    card.querySelector(`[data-testid="${testId}"]`)?.textContent?.trim() ?? '';
  const names = (): string[] => cards().map((card) => textOf(card, 'name'));
  const cardFor = (name: string): HTMLElement => {
    const found = cards().find((card) => textOf(card, 'name') === name);
    if (!found) {
      throw new Error(`No card for ${name}`);
    }
    return found;
  };
  const refresh = async (): Promise<void> => {
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const type = async (value: string | null | undefined): Promise<void> => {
    const searchbar = root().querySelector('ion-searchbar') as HTMLElement;
    searchbar.dispatchEvent(new CustomEvent('ionInput', { detail: { value } }));
    await refresh();
  };
  const pick = async (value: string | null | undefined): Promise<void> => {
    const segment = root().querySelector('ion-segment') as HTMLElement;
    segment.dispatchEvent(new CustomEvent('ionChange', { detail: { value } }));
    await refresh();
  };

  beforeEach(async () => {
    await Preferences.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    userState = TestBed.inject(UserStateService);
    service = TestBed.inject(CocktailService);
    await userState.ready;
    fixture = TestBed.createComponent(CocktailsPage);
    fixture.detectChanges();
  });

  it('lists the whole catalogue, each cocktail linking to its detail', () => {
    expect(cards().length).toBe(service.cocktails().length);
    expect(cardFor('Negroni').querySelector('a')?.getAttribute('href')).toBe('/cocktail/negroni');
  });

  it('offers the four methods and a way to clear the filter', () => {
    // The Angular binding sets the property, not the attribute.
    const buttons = Array.from(root().querySelectorAll<HTMLElement & { value: string }>('ion-segment-button')).map(
      (button) => button.value,
    );

    expect(buttons).toEqual(['all', 'shake', 'stir', 'build', 'blend']);
  });

  describe('search', () => {
    it('filters by name while typing, ignoring case', async () => {
      await type('NEGRO');

      expect(names()).toEqual(service.search('negro').map((cocktail) => cocktail.name));
      expect(names()).toContain('Negroni');
      expect(names().length).toBeLessThan(service.cocktails().length);
    });

    it('shows a message when nothing matches', async () => {
      await type('zzzz');

      expect(cards().length).toBe(0);
      expect(root().querySelector('[data-testid="no-results"]')?.textContent).toContain('No cocktail');
    });

    it('treats a cleared search field (null) as an empty query', async () => {
      await type('negroni');
      await type(null);

      expect(cards().length).toBe(service.cocktails().length);
      expect(root().querySelector('[data-testid="no-results"]')).toBeNull();
    });
  });

  describe('method filter', () => {
    it('shows only cocktails made with the chosen method', async () => {
      await pick('stir');

      expect(cards().length).toBe(service.search('', 'stir').length);
      expect(cards().length).toBeGreaterThan(0);
      expect(cards().every((card) => textOf(card, 'method') === 'stir')).toBe(true);
      expect(names()).toContain('Negroni');
    });

    it('is combined with the search', async () => {
      await pick('stir');
      await type('negroni');

      expect(names()).toEqual(service.search('negroni', 'stir').map((cocktail) => cocktail.name));

      await pick('shake');

      expect(cards().length).toBe(service.search('negroni', 'shake').length);
      expect(root().querySelector('[data-testid="no-results"]')).not.toBeNull();
    });

    it('shows the whole catalogue again when the filter is cleared', async () => {
      await pick('blend');
      expect(cards().length).toBeLessThan(service.cocktails().length);

      await pick('all');

      expect(cards().length).toBe(service.cocktails().length);
    });

    it('treats a missing value as no filter', async () => {
      await pick('blend');
      await pick(undefined);

      expect(cards().length).toBe(service.cocktails().length);
    });
  });

  describe('availability', () => {
    const select = async (...ids: string[]): Promise<void> => {
      for (const id of ids) {
        await userState.toggleIngredient(id);
      }
      fixture.detectChanges();
    };
    const availability = (name: string): HTMLElement | null =>
      cardFor(name).querySelector('[data-testid="availability"]');

    it('shows on every item that nothing can be made yet when no ingredient is selected', () => {
      expect(cards().length).toBe(service.cocktails().length);
      expect(cards().every((card) => card.querySelector('[data-can-make="false"]') !== null)).toBe(true);
    });

    it('marks the cocktails that can be made now and only those', async () => {
      await select('gin', 'campari', 'sweet-vermouth');

      expect(availability('Negroni')?.getAttribute('data-can-make')).toBe('true');
      expect(availability('Negroni')?.textContent).toContain('Can make now');
      expect(availability('Mojito')?.getAttribute('data-can-make')).toBe('false');
    });

    it('marks a cocktail that misses one ingredient as not makeable', async () => {
      await select('gin', 'campari');

      expect(availability('Negroni')?.getAttribute('data-can-make')).toBe('false');
    });

    it('updates when an ingredient is unselected again', async () => {
      await select('gin', 'campari', 'sweet-vermouth');
      await select('campari');

      expect(availability('Negroni')?.getAttribute('data-can-make')).toBe('false');
    });
  });

  describe('filters, ingredient search and the count', () => {
    const chip = (id: string): HTMLElement => root().querySelector(`[data-testid="filter-${id}"]`) as HTMLElement;
    const count = (): string => root().querySelector('[data-testid="count"]')?.textContent?.trim() ?? '';
    const click = async (id: string): Promise<void> => {
      chip(id).click();
      await refresh();
    };
    const select = async (...ids: string[]): Promise<void> => {
      for (const id of ids) {
        await userState.toggleIngredient(id);
      }
      await refresh();
    };

    it('shows how many cocktails are listed', async () => {
      expect(count()).toBe(`${service.cocktails().length} cocktails`);

      await type('negroni');

      expect(count()).toBe(`${cards().length} ${cards().length === 1 ? 'cocktail' : 'cocktails'}`);
    });

    it('says "1 cocktail" in the singular', async () => {
      await type('negroni sbagliato');
      await type('virgin colada');

      expect(count()).toBe('1 cocktail');
    });

    it('finds cocktails by the name of an ingredient', async () => {
      await type('campari');

      expect(names()).toEqual(expect.arrayContaining(['Negroni', 'Americano', 'Boulevardier']));
    });

    it('finds a name without accents', async () => {
      await type('pina colada');

      expect(names()).toContain('Piña Colada');
    });

    it('has the three chips, none of them pressed at the start', () => {
      for (const id of ['can-make', 'favourites', 'no-alcohol']) {
        expect(chip(id).getAttribute('aria-pressed'), id).toBe('false');
      }
    });

    it('shows only what can be made with "Can make", and everything again when it is switched off', async () => {
      await select('gin', 'campari', 'sweet-vermouth');

      await click('can-make');
      expect(chip('can-make').getAttribute('aria-pressed')).toBe('true');
      expect(names()).toEqual(expect.arrayContaining(['Negroni']));
      expect(names()).not.toContain('Mojito');
      expect(cards().every((card) => card.querySelector('[data-can-make="true"]') !== null)).toBe(true);

      await click('can-make');
      expect(names()).toContain('Mojito');
    });

    it('shows only the favourites with "Favourites"', async () => {
      await userState.toggleFavourite('negroni');
      await userState.toggleFavourite('daiquiri');
      await refresh();

      await click('favourites');

      expect(names().sort()).toEqual(['Daiquiri', 'Negroni']);
    });

    it('hides every cocktail with alcohol with "No alcohol"', async () => {
      await click('no-alcohol');

      expect(names()).not.toContain('Negroni');
      expect(names()).not.toContain('Mojito');
    });

    it('combines the filters with the search and the method', async () => {
      await userState.toggleFavourite('negroni');
      await userState.toggleFavourite('daiquiri');
      await refresh();
      await click('favourites');

      await type('campari');
      expect(names()).toEqual(['Negroni']);

      await type('');
      await pick('shake');
      expect(names()).toEqual(['Daiquiri']);
    });

    it('says that nothing matches when the filters leave no cocktail', async () => {
      await click('favourites');

      expect(cards()).toHaveLength(0);
      expect(root().querySelector('[data-testid="no-results"]')).not.toBeNull();
    });
  });
});
