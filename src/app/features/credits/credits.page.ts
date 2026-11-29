import { Component } from '@angular/core';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import creditsJson from '../../../assets/data/credits.json';

interface Credit {
  cocktail: string;
  file: string;
  title: string;
  url: string;
  author: string;
  licence: string;
}

/**
 * The credits of the photos of the drinks. They come from Wikimedia Commons under Creative Commons
 * licences, which require the author to be named. The list is generated from `docs/DATA_SOURCES.md`
 * (`node scripts/build-credits.mjs`).
 */
@Component({
  selector: 'app-credits',
  templateUrl: 'credits.page.html',
  styleUrl: 'credits.page.scss',
  imports: [IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent],
})
export class CreditsPage {
  protected readonly credits = creditsJson as Credit[];
}
