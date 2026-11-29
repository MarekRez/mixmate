import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonSegment,
  IonSegmentButton,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add, addCircleOutline, trashOutline } from 'ionicons/icons';
import { Cocktail, PreparationMethod } from '../../core/models/cocktail';
import { Ingredient, IngredientCategory } from '../../core/models/ingredient';
import {
  CATEGORIES,
  COUNTED_UNITS,
  CUSTOM_IMAGE,
  DraftLine,
  MAX_LINES,
  MAX_NAME_LENGTH,
  MAX_STEPS,
  MAX_STEP_LENGTH,
  METHODS,
  UNITS,
  checkIngredient,
  checkRecipe,
  newCustomId,
} from '../../core/services/custom-recipes';
import { CocktailService } from '../../core/services/cocktail.service';
import { CustomRecipesService } from '../../core/services/custom-recipes.service';
import { IngredientService } from '../../core/services/ingredient.service';
import { UserStateService } from '../../core/services/user-state.service';

export interface IngredientOption {
  category: IngredientCategory;
  label: string;
  ingredients: Ingredient[];
}

const CATEGORY_LABELS: Record<IngredientCategory, string> = {
  spirits: 'Spirits',
  liqueurs: 'Liqueurs',
  juices: 'Juices',
  syrups: 'Syrups',
  bitters: 'Bitters',
  'fruit-and-herbs': 'Fruit and herbs',
  mixers: 'Mixers',
  other: 'Other',
};

const EMPTY_LINE: DraftLine = { ingredientId: '', amount: '', unit: 'ml', optional: false };

/** Adds a recipe of the user, or edits one (DESIGN.md, section 17). The route parameter `id` is set when editing. */
@Component({
  selector: 'app-recipe-form',
  templateUrl: 'recipe-form.page.html',
  styleUrl: 'recipe-form.page.scss',
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonButton,
    IonIcon,
    IonInput,
    IonTextarea,
    IonSegment,
    IonSegmentButton,
  ],
})
export class RecipeFormPage {
  private readonly cocktailService = inject(CocktailService);
  private readonly ingredientService = inject(IngredientService);
  private readonly recipes = inject(CustomRecipesService);
  private readonly userState = inject(UserStateService);
  private readonly router = inject(Router);

  /** The id of the recipe to edit. Empty when a new recipe is written. */
  readonly id = input<string>();

  protected readonly methods = METHODS;
  protected readonly units = UNITS;
  protected readonly categories = CATEGORIES.map((category) => ({ id: category, label: CATEGORY_LABELS[category] }));
  protected readonly maxName = MAX_NAME_LENGTH;
  protected readonly maxLines = MAX_LINES;
  protected readonly maxSteps = MAX_STEPS;
  protected readonly maxStep = MAX_STEP_LENGTH;
  protected readonly loaded = this.userState.loaded;

  protected readonly name = signal('');
  protected readonly method = signal<PreparationMethod>('shake');
  protected readonly lines = signal<DraftLine[]>([{ ...EMPTY_LINE }, { ...EMPTY_LINE }]);
  protected readonly steps = signal<string[]>(['']);
  protected readonly errors = signal<string[]>([]);
  protected readonly saving = signal(false);

  /** Ingredients created in this form. They are stored only when the recipe is saved and uses them. */
  private readonly drafted = signal<Ingredient[]>([]);
  protected readonly showNewIngredient = signal(false);
  protected readonly newName = signal('');
  protected readonly newCategory = signal<IngredientCategory>('other');
  protected readonly newAbv = signal('');
  protected readonly newIngredientError = signal<string | undefined>(undefined);

  /** The recipe being edited, when it exists and is the user's own. */
  protected readonly editing = computed(() => {
    const id = this.id();
    const cocktail = id === undefined ? undefined : this.cocktailService.getById(id);
    return cocktail?.custom ? cocktail : undefined;
  });
  protected readonly notEditable = computed(() => this.id() !== undefined && this.loaded() && !this.editing());

  /** All ingredients to choose from, by category. */
  protected readonly options = computed<IngredientOption[]>(() => {
    const all = [...this.ingredientService.ingredients(), ...this.drafted()];
    return CATEGORIES.map((category) => ({
      category,
      label: CATEGORY_LABELS[category],
      ingredients: all.filter((ingredient) => ingredient.category === category),
    })).filter((group) => group.ingredients.length > 0);
  });

  private filled = false;

  constructor() {
    addIcons({ add, addCircleOutline, trashOutline });
    // When editing, the form is filled once, as soon as the stored recipes are loaded.
    effect(() => {
      const cocktail = this.editing();
      if (cocktail && !this.filled) {
        untracked(() => this.fill(cocktail));
      }
    });
  }

  /** The text or the selected value of the field an event came from. */
  protected readonly read = valueOf;

  protected needsAmount(unit: string): boolean {
    return COUNTED_UNITS.includes(unit);
  }

  protected setName(event: Event): void {
    this.name.set(valueOf(event));
  }

  protected setMethod(event: Event): void {
    const value = (event as CustomEvent<{ value?: unknown }>).detail.value;
    const method = METHODS.find((candidate) => candidate === value);
    if (method) {
      this.method.set(method);
    }
  }

  protected changeLine(index: number, change: Partial<DraftLine>): void {
    this.lines.update((lines) => lines.map((line, position) => (position === index ? { ...line, ...change } : line)));
  }

  protected addLine(): void {
    if (this.lines().length < MAX_LINES) {
      this.lines.update((lines) => [...lines, { ...EMPTY_LINE }]);
    }
  }

  protected removeLine(index: number): void {
    this.lines.update((lines) => lines.filter((_, position) => position !== index));
  }

  protected changeStep(index: number, value: string): void {
    this.steps.update((steps) => steps.map((step, position) => (position === index ? value : step)));
  }

  protected addStep(): void {
    if (this.steps().length < MAX_STEPS) {
      this.steps.update((steps) => [...steps, '']);
    }
  }

  protected removeStep(index: number): void {
    this.steps.update((steps) => (steps.length > 1 ? steps.filter((_, position) => position !== index) : ['']));
  }

  protected setNewName(event: Event): void {
    this.newName.set(valueOf(event));
  }

  protected setNewAbv(event: Event): void {
    this.newAbv.set(valueOf(event));
  }

  protected setNewCategory(value: string): void {
    const category = CATEGORIES.find((candidate) => candidate === value);
    if (category) {
      this.newCategory.set(category);
    }
  }

  /** Creates an ingredient of the user and puts it on the first empty line, or on a new line. */
  protected addNewIngredient(): void {
    const all = [...this.ingredientService.ingredients(), ...this.drafted()];
    const checked = checkIngredient(
      { name: this.newName(), category: this.newCategory(), abv: this.newAbv() },
      all.map((ingredient) => ingredient.name),
    );
    if (!checked.ok) {
      this.newIngredientError.set(checked.errors[0]);
      return;
    }
    const ingredient: Ingredient = {
      id: newCustomId(checked.value.name, new Set(all.map(({ id }) => id))),
      ...checked.value,
      custom: true,
    };
    this.drafted.update((list) => [...list, ingredient]);
    const empty = this.lines().findIndex((line) => line.ingredientId === '');
    if (empty >= 0) {
      this.changeLine(empty, { ingredientId: ingredient.id });
    } else if (this.lines().length < MAX_LINES) {
      this.lines.update((lines) => [...lines, { ...EMPTY_LINE, ingredientId: ingredient.id }]);
    }
    this.newName.set('');
    this.newAbv.set('');
    this.newIngredientError.set(undefined);
    this.showNewIngredient.set(false);
  }

  protected async save(): Promise<void> {
    if (this.saving()) {
      return;
    }
    const existing = this.editing();
    const getIngredient = (id: string): Ingredient | undefined =>
      this.ingredientService.getById(id) ?? this.drafted().find((ingredient) => ingredient.id === id);
    const takenNames = this.cocktailService
      .cocktails()
      .filter((cocktail) => cocktail.id !== existing?.id)
      .map((cocktail) => cocktail.name);
    const checked = checkRecipe(
      { name: this.name(), method: this.method(), lines: this.lines(), steps: this.steps() },
      getIngredient,
      takenNames,
    );
    if (!checked.ok) {
      this.errors.set(checked.errors);
      return;
    }
    this.errors.set([]);
    this.saving.set(true);
    try {
      const cocktail: Cocktail = {
        id: existing?.id ?? newCustomId(checked.value.name, new Set(this.cocktailService.cocktails().map(({ id }) => id))),
        name: checked.value.name,
        image: CUSTOM_IMAGE,
        method: this.method(),
        ingredients: checked.value.ingredients,
        instructions: checked.value.instructions,
        custom: true,
      };
      const used = new Set(cocktail.ingredients.map((item) => item.ingredientId));
      await this.recipes.save(cocktail, this.drafted().filter((ingredient) => used.has(ingredient.id)));
      await this.router.navigate(['/cocktail', cocktail.id], { replaceUrl: true });
    } catch {
      this.errors.set(['The recipe could not be saved. Please try again.']);
    } finally {
      this.saving.set(false);
    }
  }

  private fill(cocktail: Cocktail): void {
    this.filled = true;
    this.name.set(cocktail.name);
    this.method.set(cocktail.method);
    this.lines.set(
      cocktail.ingredients.map((item) => ({
        ingredientId: item.ingredientId,
        amount: item.amount === undefined ? '' : String(item.amount),
        unit: item.unit,
        optional: item.optional === true,
      })),
    );
    this.steps.set([...cocktail.instructions]);
  }
}

function valueOf(event: Event): string {
  return (event.target as { value?: string | null } | null)?.value ?? '';
}
