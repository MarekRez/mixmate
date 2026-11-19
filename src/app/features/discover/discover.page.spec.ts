import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { UserStateService } from '../../core/services/user-state.service';
import { DiscoverPage } from './discover.page';

@Component({ template: '' })
class IngredientsStubPage {}

describe('DiscoverPage', () => {
  let fixture: ComponentFixture<DiscoverPage>;
  let userState: UserStateService;

  const root = (): HTMLElement => fixture.nativeElement;
  const q = (testId: string): HTMLElement | null => root().querySelector(`[data-testid="${testId}"]`);
  const names = (testId: string): string[] =>
    Array.from(q(testId)?.querySelectorAll('[data-testid="name"]') ?? []).map(
      (element) => element.textContent?.trim() ?? '',
    );
  const select = async (...ids: string[]): Promise<void> => {
    for (const id of ids) {
      await userState.toggleIngredient(id);
    }
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await Preferences.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'tabs/ingredients', component: IngredientsStubPage }])],
    });
    userState = TestBed.inject(UserStateService);
    await userState.ready;
    fixture = TestBed.createComponent(DiscoverPage);
    fixture.detectChanges();
  });

  it('shows nothing until the stored state is loaded', async () => {
    TestBed.resetTestingModule();
    await Preferences.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const early = TestBed.createComponent(DiscoverPage);
    early.detectChanges();
    const element = early.nativeElement as HTMLElement;

    expect(element.querySelector('[data-testid="no-ingredients"]')).toBeNull();
    expect(element.querySelector('[data-testid="can-make"]')).toBeNull();
    expect(element.querySelector('[data-testid="missing-one"]')).toBeNull();

    await TestBed.inject(UserStateService).ready;
    early.detectChanges();

    expect(element.querySelector('[data-testid="no-ingredients"]')).not.toBeNull();
  });

  describe('with no ingredients selected', () => {
    it('shows a message and a button that opens the Ingredients screen', async () => {
      expect(q('no-ingredients')?.textContent).toContain('Select the ingredients');
      expect(q('can-make')).toBeNull();
      expect(q('missing-one')).toBeNull();

      const button = q('no-ingredients')?.querySelector('ion-button') as HTMLElement;
      button.click();
      await fixture.whenStable();

      expect(TestBed.inject(Router).url).toBe('/tabs/ingredients');
    });
  });

  describe('with ingredients selected', () => {
    it('shows the cocktails that can be made, sorted by name, without the empty state', async () => {
      await select('gin', 'campari', 'sweet-vermouth', 'vodka', 'lime', 'simple-syrup');

      expect(q('no-ingredients')).toBeNull();
      expect(q('no-can-make')).toBeNull();
      const list = names('can-make');
      expect(list).toContain('Negroni');
      expect(list).toEqual([...list].sort((a, b) => a.localeCompare(b)));
    });

    it('shows the cocktails missing one ingredient with the name of that ingredient', async () => {
      await select('gin', 'campari');

      const card = Array.from(q('missing-one')?.querySelectorAll('app-cocktail-card') ?? []).find(
        (element) => element.querySelector('[data-testid="name"]')?.textContent?.trim() === 'Negroni',
      );
      expect(card).toBeDefined();
      expect(card?.querySelector('[data-testid="missing"]')?.textContent).toContain('Sweet vermouth');
    });

    it('shows each card with image, name and method', async () => {
      await select('gin', 'campari', 'sweet-vermouth');

      const card = q('can-make')?.querySelector('app-cocktail-card') as HTMLElement;
      expect(card.querySelector('img')).not.toBeNull();
      expect(card.querySelector('[data-testid="name"]')?.textContent?.trim()).toBeTruthy();
      expect(card.querySelector('[data-testid="method"]')?.textContent?.trim()).toBeTruthy();
      expect(card.querySelector('[data-testid="missing"]')).toBeNull();
    });

    it('does not show cocktails that miss two or more ingredients', async () => {
      await select('gin');

      const shown = [...names('can-make'), ...names('missing-one')];
      expect(shown).not.toContain('Negroni');
    });

    it('says that nothing can be made and shows the missing-one section first', async () => {
      await select('gin', 'campari');

      expect(q('can-make')).toBeNull();
      expect(q('no-can-make')?.textContent).toContain('cannot make');
      expect(q('missing-one')).not.toBeNull();
      const order = q('no-can-make')?.compareDocumentPosition(q('missing-one') as HTMLElement);
      expect((order ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('puts the can-make section first when something can be made', async () => {
      await select('gin', 'campari', 'sweet-vermouth');

      const order = q('can-make')?.compareDocumentPosition(q('missing-one') as HTMLElement);
      expect((order ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('shows only the message when nothing can be made and nothing is missing one ingredient', async () => {
      await select('mint');

      expect(q('no-can-make')).not.toBeNull();
      expect(q('can-make')).toBeNull();
      expect(q('missing-one')).toBeNull();
    });

    it('updates when an ingredient is unselected again', async () => {
      await select('gin', 'campari', 'sweet-vermouth');
      expect(names('can-make')).toContain('Negroni');

      await select('sweet-vermouth');

      expect(q('can-make')).toBeNull();
      expect(names('missing-one')).toContain('Negroni');
    });
  });
});
