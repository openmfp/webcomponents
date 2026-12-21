import { Dashboard } from '../dashboard/dashboard/dashboard.component';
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

/** Mounts the dashboard during a UI5 language change held open for `delay` ms (#474). */
@Component({
  selector: 'mfp-story-language-change-mount',
  imports: [Button, Dashboard],
  template: `
    <div style="padding: 0.5rem 1rem">
      <ui5-button (click)="remount()">
        Remount during language change
      </ui5-button>
    </div>
    @if (mounted()) {
      <mfp-dashboard
        [availableCards]="availableCards()"
        [cards]="shownCards()"
        [config]="config()"
      />
    }
  `,
})
export class StoryLanguageChangeMount implements OnDestroy {
  readonly config = input<DashboardConfig>({});
  readonly cards = input<CardConfig[]>([]);
  readonly availableCards = input<CardConfig[]>([]);
  readonly delay = input(2000);

  protected readonly mounted = signal(false);
  // Empty until the language change ends, like a dashboard still loading.
  protected readonly shownCards = signal<CardConfig[]>([]);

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
    this.shownCards.set([]);
    // Toggle so every remount is a real language change.
    void setLanguage(getLanguage() === 'en-US' ? 'en' : 'en-US').then(() => {
      this.shownCards.set(this.cards());
    });
    setTimeout(() => {
      this.mounted.set(true);
    });
  }
}
