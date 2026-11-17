import { TestBed } from '@angular/core/testing';
import { Routes, provideRouter } from '@angular/router';
import { routes } from '../../app.routes';
import { TabsPage } from './tabs.page';

describe('TabsPage', () => {
  it('has four tabs in the order Discover, Ingredients, Cocktails, Favourites', async () => {
    await TestBed.configureTestingModule({ providers: [provideRouter([])] }).compileComponents();
    const fixture = TestBed.createComponent(TabsPage);
    fixture.detectChanges();

    const buttons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('ion-tab-button'),
    );

    expect(buttons.map((button) => button.getAttribute('tab'))).toEqual([
      'discover',
      'ingredients',
      'cocktails',
      'favourites',
    ]);
    expect(buttons.map((button) => button.textContent?.trim())).toEqual([
      'Discover',
      'Ingredients',
      'Cocktails',
      'Favourites',
    ]);
  });
});

describe('app routes', () => {
  it('opens Discover by default and has a lazy route for each tab', async () => {
    const tabsRoute = routes.find((route) => route.loadChildren);
    expect(tabsRoute).toBeDefined();

    const tabRoutes = (await tabsRoute?.loadChildren?.()) as Routes;
    const tabs = tabRoutes.find((route) => route.path === 'tabs');
    const paths = tabs?.children?.map((child) => child.path);

    expect(paths).toEqual(expect.arrayContaining(['discover', 'ingredients', 'cocktails', 'favourites']));
    expect(tabs?.children?.every((child) => child.loadComponent || child.redirectTo)).toBe(true);
    expect(tabRoutes.find((route) => route.path === '')?.redirectTo).toBe('/tabs/discover');
  });
});
