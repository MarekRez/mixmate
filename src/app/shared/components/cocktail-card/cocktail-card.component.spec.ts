import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Cocktail } from '../../../core/models/cocktail';
import { CocktailService } from '../../../core/services/cocktail.service';
import { CocktailCardComponent } from './cocktail-card.component';

describe('CocktailCardComponent', () => {
  let fixture: ComponentFixture<CocktailCardComponent>;
  let cocktail: Cocktail;

  const root = (): HTMLElement => fixture.nativeElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const found = TestBed.inject(CocktailService).getById('negroni');
    if (!found) {
      throw new Error('Negroni is missing in the dataset');
    }
    cocktail = found;
    fixture = TestBed.createComponent(CocktailCardComponent);
    fixture.componentRef.setInput('cocktail', cocktail);
    fixture.detectChanges();
  });

  it('shows the name and the preparation method', () => {
    expect(root().querySelector('[data-testid="name"]')?.textContent?.trim()).toBe('Negroni');
    expect(root().querySelector('[data-testid="method"]')?.textContent?.trim()).toBe('stir');
  });

  it('shows the image of the cocktail with the name as alternative text', () => {
    const image = root().querySelector('img');

    expect(image?.getAttribute('src')).toContain(cocktail.image);
    expect(image?.getAttribute('alt')).toBe('Negroni');
  });

  it('shows no missing ingredient by default', () => {
    expect(root().querySelector('[data-testid="missing"]')).toBeNull();
  });

  it('links to the detail of the cocktail', () => {
    const link = root().querySelector('a');

    expect(link?.getAttribute('href')).toBe('/cocktail/negroni');
    expect(link?.querySelector('[data-testid="name"]')).not.toBeNull();
  });

  it('shows no availability by default', () => {
    expect(root().querySelector('[data-testid="availability"]')).toBeNull();
  });

  it('says that the cocktail can be made now', () => {
    fixture.componentRef.setInput('canMake', true);
    fixture.detectChanges();

    const availability = root().querySelector('[data-testid="availability"]');
    expect(availability?.textContent).toContain('Can make now');
    expect(availability?.getAttribute('data-can-make')).toBe('true');
  });

  it('says that the cocktail cannot be made yet', () => {
    fixture.componentRef.setInput('canMake', false);
    fixture.detectChanges();

    const availability = root().querySelector('[data-testid="availability"]');
    expect(availability?.textContent).toContain('Cannot make yet');
    expect(availability?.getAttribute('data-can-make')).toBe('false');
  });

  it('names the missing ingredient when one is given', () => {
    fixture.componentRef.setInput('missingIngredient', 'Sweet vermouth');
    fixture.detectChanges();

    expect(root().querySelector('[data-testid="missing"]')?.textContent).toContain('Sweet vermouth');
  });
});
