import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./features/tabs/tabs.routes').then((m) => m.routes),
  },
  // Outside the tab bar, so the recipe has the whole screen (DESIGN.md, section 4).
  {
    path: 'cocktail/:id',
    loadComponent: () => import('./features/cocktail-detail/cocktail-detail.page').then((m) => m.CocktailDetailPage),
  },
];
