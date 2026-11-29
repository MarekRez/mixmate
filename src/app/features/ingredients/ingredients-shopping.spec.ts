import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Preferences } from '@capacitor/preferences';
import { ShareService } from '../../core/services/share.service';
import { UserStateService } from '../../core/services/user-state.service';
import { IngredientsPage } from './ingredients.page';

describe('IngredientsPage shopping list', () => {
  let fixture: ComponentFixture<IngredientsPage>;
  let userState: UserStateService;
  let shareText: ReturnType<typeof vi.fn>;

  const root = (): HTMLElement => fixture.nativeElement;
  const q = (testId: string): HTMLElement | null => root().querySelector(`[data-testid="${testId}"]`);
  const refresh = async (): Promise<void> => {
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const showView = async (value: string): Promise<void> => {
    root().querySelector('ion-segment')?.dispatchEvent(new CustomEvent('ionChange', { detail: { value } }));
    await refresh();
  };
  const shoppingNames = (): string[] =>
    Array.from(root().querySelectorAll('.shopping-name')).map((element) => element.textContent?.trim() ?? '');

  beforeEach(async () => {
    await Preferences.clear();
    shareText = vi.fn().mockResolvedValue('copied');
    TestBed.configureTestingModule({ providers: [{ provide: ShareService, useValue: { shareText } }] });
    userState = TestBed.inject(UserStateService);
    await userState.ready;
    fixture = TestBed.createComponent(IngredientsPage);
    fixture.detectChanges();
  });

  it('starts with the ingredients the user has, with a searchbar', () => {
    expect(root().querySelector('ion-searchbar')).not.toBeNull();
    expect(root().querySelectorAll('ion-toggle').length).toBeGreaterThan(10);
    expect(q('shopping-empty')).toBeNull();
  });

  it('offers a cart button only for ingredients the user does not have', async () => {
    expect(q('cart-campari')).not.toBeNull();

    await userState.toggleIngredient('campari');
    await refresh();

    expect(q('cart-campari')).toBeNull();
    expect(q('cart-gin')).not.toBeNull();
  });

  it('puts an ingredient on the shopping list with the cart button and takes it off again', async () => {
    q('cart-campari')?.click();
    await refresh();

    expect(userState.shoppingListIds()).toEqual(['campari']);
    expect(q('cart-campari')?.getAttribute('aria-pressed')).toBe('true');

    q('cart-campari')?.click();
    await refresh();

    expect(userState.shoppingListIds()).toEqual([]);
    expect(q('cart-campari')?.getAttribute('aria-pressed')).toBe('false');
  });

  it('shows how many ingredients are on the list in the tab', async () => {
    await userState.addToShopping(['campari', 'lime']);
    await refresh();

    expect(q('view-buy')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('To buy (2)');
  });

  describe('the "To buy" view', () => {
    it('says that the list is empty', async () => {
      await showView('buy');

      expect(q('shopping-empty')?.textContent).toContain('empty');
      expect(root().querySelector('ion-searchbar')).toBeNull();
      expect(root().querySelectorAll('ion-toggle')).toHaveLength(0);
    });

    it('lists the ingredients by name', async () => {
      await userState.addToShopping(['lime', 'campari', 'gin']);
      await showView('buy');

      expect(shoppingNames()).toEqual(['Campari', 'Gin', 'Lime (or lime juice)']);
      expect(q('shopping-empty')).toBeNull();
    });

    it('"Got it" makes the ingredient available and removes it from the list', async () => {
      await userState.addToShopping(['campari', 'lime']);
      await showView('buy');

      q('bought-campari')?.click();
      await refresh();

      expect(shoppingNames()).toEqual(['Lime (or lime juice)']);
      expect(userState.availableIngredientIds()).toEqual(['campari']);
    });

    it('"Remove" takes the ingredient off the list without making it available', async () => {
      await userState.addToShopping(['campari']);
      await showView('buy');

      q('remove-campari')?.click();
      await refresh();

      expect(shoppingNames()).toEqual([]);
      expect(userState.availableIngredientIds()).toEqual([]);
      expect(q('shopping-empty')).not.toBeNull();
    });

    it('shares the list as text and says when it was copied', async () => {
      await userState.addToShopping(['lime', 'campari']);
      await showView('buy');

      q('share-list')?.click();
      await refresh();

      expect(shareText).toHaveBeenCalledWith('Shopping list', 'Shopping list (MixMate)\n- Campari\n- Lime (or lime juice)');
      expect(q('share-message')?.textContent).toContain('copied');
    });

    it('says nothing when the share sheet was used or closed, and reports a failure', async () => {
      await userState.addToShopping(['campari']);
      await showView('buy');

      shareText.mockResolvedValue('shared');
      q('share-list')?.click();
      await refresh();
      expect(q('share-message')).toBeNull();

      shareText.mockResolvedValue('failed');
      q('share-list')?.click();
      await refresh();
      expect(q('share-message')?.textContent).toContain('could not');
    });

    it('goes back to the ingredients with the "I have" tab', async () => {
      await showView('buy');
      await showView('have');

      expect(root().querySelectorAll('ion-toggle').length).toBeGreaterThan(10);
      expect(root().querySelector('ion-searchbar')).not.toBeNull();
    });
  });
});
