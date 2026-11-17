import { Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

export const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      {
        path: 'discover',
        loadComponent: () => import('../discover/discover.page').then((m) => m.DiscoverPage),
      },
      {
        path: 'ingredients',
        loadComponent: () => import('../ingredients/ingredients.page').then((m) => m.IngredientsPage),
      },
      {
        path: 'cocktails',
        loadComponent: () => import('../cocktails/cocktails.page').then((m) => m.CocktailsPage),
      },
      {
        path: 'favourites',
        loadComponent: () => import('../favourites/favourites.page').then((m) => m.FavouritesPage),
      },
      {
        path: '',
        redirectTo: '/tabs/discover',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: '/tabs/discover',
    pathMatch: 'full',
  },
];
