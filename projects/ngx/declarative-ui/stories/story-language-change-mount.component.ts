import { Dashboard } from '../dashboard/dashboard/dashboard.component';
import { type DashboardTranslations, EN_DEFAULTS } from '../dashboard/i18n';
import type { CardConfig, DashboardConfig } from '../dashboard/models';
import { Component, OnDestroy, input, signal } from '@angular/core';
import { Button } from '@fundamental-ngx/ui5-webcomponents/button';
import {
  getLanguage,
  setLanguage,
} from '@ui5/webcomponents-base/dist/config/Language.js';
import {
  attachLanguageChange,
  detachLanguageChange,
} from '@ui5/webcomponents-base/dist/locale/languageChange.js';

const DE_TRANSLATIONS: DashboardTranslations = {
  title: 'Hallo!',
  description: 'Sie befinden sich im Dashboard',
  editHomeButton: 'Startseite bearbeiten',
  editCardsButton: 'Karten bearbeiten',
  unsavedChanges: 'Nicht gespeicherte Änderungen',
  editCards: 'Karten bearbeiten',
  actions: 'Aktionen',
  save: 'Speichern',
  cancel: 'Abbrechen',
  discard: 'Verwerfen',
  discardChanges: 'Änderungen verwerfen',
  discardConfirmBody:
    'Änderungen verwerfen? Diese Aktion kann nicht rückgängig gemacht werden.',
  unsavedNavBody:
    'Sie verlassen diese Seite. Speichern oder verwerfen Sie die Änderungen, um fortzufahren. Diese Aktion kann nicht rückgängig gemacht werden.',
  noCardsAvailable: 'Keine Karten verfügbar.',
  emptyStateTitle: 'Ihre Startseite ist leer',
  emptyStateDescription:
    'Fügen Sie Karten hinzu, um Ihre Startseite anzupassen.',
  emptyStateIllustration: 'Keine Anwendungen',
  removeSection: 'Abschnitt entfernen',
  removeCard: 'Karte entfernen',
  resizable: 'Größe änderbar',
};

const DE_LABELS: Record<string, string> = {
  'table-pods': 'Pods-Tabelle',
  'whats-new': 'Neuigkeiten',
  favorites: 'Favoriten',
  'service-status': 'Servicestatus',
};

/** Mounts the dashboard during a UI5 language change held open for `delay` ms. */
@Component({
  selector: 'mfp-story-language-change-mount',
  imports: [Button, Dashboard],
  template: `
    <div style="padding: 0.5rem 1rem; display: flex; gap: 0.5rem">
      <ui5-button (click)="remount()">
        Remount during language change
      </ui5-button>
      <ui5-button (click)="switchLanguage()">
        Switch language ({{ german() ? 'Deutsch' : 'English' }})
      </ui5-button>
    </div>
    @if (mounted()) {
      <mfp-dashboard
        [cardCatalog]="shownCatalog()"
        [config]="config()"
        [i18n]="german() ? deTranslations : enTranslations"
      />
    }
  `,
})
export class StoryLanguageChangeMount implements OnDestroy {
  readonly config = input<DashboardConfig>({});
  readonly cardCatalog = input<CardConfig[]>([]);
  readonly delay = input(2000);

  protected readonly mounted = signal(false);
  // Empty until the language change ends, like a dashboard still loading.
  protected readonly shownCatalog = signal<CardConfig[]>([]);
  protected readonly german = signal(false);
  protected readonly deTranslations = DE_TRANSLATIONS;
  protected readonly enTranslations = EN_DEFAULTS;

  private readonly holdLanguageChange = () =>
    new Promise<void>((resolve) => setTimeout(resolve, this.delay()));

  constructor() {
    attachLanguageChange(this.holdLanguageChange);
    this.remount();
  }

  ngOnDestroy(): void {
    detachLanguageChange(this.holdLanguageChange);
  }

  protected remount(): void {
    this.mounted.set(false);
    this.german.set(false);
    this.shownCatalog.set([]);
    // Toggle so every remount is a real language change.
    void setLanguage(getLanguage() === 'en-US' ? 'en' : 'en-US').then(() => {
      this.shownCatalog.set(this.cardCatalog());
    });
    setTimeout(() => {
      this.mounted.set(true);
    });
  }

  protected switchLanguage(): void {
    const german = !this.german();
    void setLanguage(german ? 'de' : 'en').then(() => {
      this.german.set(german);
      this.shownCatalog.set(
        german
          ? this.cardCatalog().map((card) => ({
              ...card,
              label: DE_LABELS[card.id] ?? card.label,
            }))
          : this.cardCatalog(),
      );
    });
  }
}
