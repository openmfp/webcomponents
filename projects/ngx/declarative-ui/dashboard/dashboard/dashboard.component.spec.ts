import { DataFetchList } from '../../data-fetch-list';
import { DataFetchTable } from '../../data-fetch-table';
import {
  EmptyState,
  EmptyStateWithSections,
  MfpCardsShowcase,
} from '../../stories/dashboard.stories';
import subaccounts from '../../stories/data-fetch-list.fixture.json';
import { DeclarativeTableCard } from '../../table-card/declarative-table-card.component';
import { DashboardCard } from '../card/dashboard-card.component';
import { resetDashboardCardRegistry } from '../card/utils/dashboard-card-registry';
import { DASHBOARD_CARD_DRAG_ORIGIN_CLASS } from '../constants';
import { EN_DEFAULTS } from '../i18n';
import {
  CardConfig,
  CardSize,
  DashboardConfig,
  SectionConfig,
} from '../models';
import { Dashboard } from './dashboard.component';
import { CARD_ARIA_KEYSHORTCUTS } from './engines/keyboard/keyboard.types';
import { ZflowGridStackEngine } from './engines/zflow/z-flow-engine';
import type { ZFlowGridStackNode } from './engines/zflow/z-flow.helpers';
import { Component, EnvironmentInjector, createComponent } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BusyIndicator } from '@fundamental-ngx/ui5-webcomponents/busy-indicator';
import type {
  GridItemHTMLElement,
  GridStackMoveOpts,
  GridStackNode,
} from 'gridstack';
import type { GridStack } from 'gridstack/dist/gridstack';
import { axe } from 'vitest-axe';

vi.mock('gridstack', () => ({}));

vi.mock('gridstack/dist/angular', async () => {
  const { Component, input, output } = await import('@angular/core');

  @Component({
    selector: 'mfp-gridstack',
    standalone: true,
    template: '<ng-content />',
  })
  class GridstackComponent {
    readonly options = input<unknown>();
    readonly changeCB = output<unknown>();

    gridstackItems = {
      toArray: () => [],
    };
  }

  @Component({
    selector: 'mfp-gridstack-item',
    standalone: true,
    template: '<ng-content />',
  })
  class GridstackItemComponent {
    readonly options = input<unknown>();
  }

  return {
    GridstackComponent,
    GridstackItemComponent,
  };
});

type Fixture = ComponentFixture<Dashboard>;

@Component({
  selector: 'mfp-empty-state-story-host',
  standalone: true,
  template: '',
})
class EmptyStateStoryHost {}

function setup(): { fixture: Fixture; component: Dashboard } {
  const fixture = TestBed.createComponent(Dashboard);
  const component = fixture.componentInstance;
  return { fixture, component };
}

function setCardsWithCatalogue(fixture: Fixture, cards: CardConfig[]): void {
  fixture.componentRef.setInput(
    'availableCards',
    cards.filter((card) => !card.sectionId),
  );
  fixture.componentInstance.cards.set(cards);
}

function root(fixture: Fixture): ShadowRoot | HTMLElement {
  return fixture.nativeElement.shadowRoot ?? fixture.nativeElement;
}

function mockRect(
  element: Element,
  rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
): void {
  element.getBoundingClientRect = vi.fn(
    () =>
      ({
        ...rect,
        x: rect.left,
        y: rect.top,
        right: rect.left + rect.width,
        bottom: rect.top + rect.height,
        toJSON: () => rect,
      }) as DOMRect,
  );
}

describe('Dashboard', () => {
  beforeEach(async () => {
    resetDashboardCardRegistry();
    await TestBed.configureTestingModule({
      imports: [Dashboard, EmptyStateStoryHost],
    }).compileComponents();
  });

  it('creates and applies the configured background image.', () => {
    const { fixture, component } = setup();

    fixture.componentRef.setInput('config', {
      title: 'Operations',
      backgroundImageUrl: 'https://example.com/bg.png',
    });
    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(fixture.nativeElement.style.backgroundImage).toContain(
      'https://example.com/bg.png',
    );
  });

  describe('resize auto-scroll', () => {
    const scrollElement = document.documentElement;
    const scrollBy = vi.fn();
    let originalScrollBy = scrollElement.scrollBy;
    const fixtures: Fixture[] = [];
    const grids: GridStack[] = [];

    beforeEach(() => {
      originalScrollBy = scrollElement.scrollBy;
      scrollBy.mockClear();
      scrollElement.scrollBy = scrollBy;
    });

    afterEach(() => {
      for (const grid of grids) grid.destroy(false);
      grids.length = 0;
      for (const fixture of fixtures) fixture.destroy();
      fixtures.length = 0;
      scrollElement.scrollBy = originalScrollBy;
    });

    async function resizeDashboard(config: DashboardConfig): Promise<number> {
      const { GridStack } = await vi.importActual<
        typeof import('gridstack/dist/gridstack')
      >('gridstack/dist/gridstack');
      const { fixture, component } = setup();
      fixtures.push(fixture);
      fixture.componentRef.setInput('config', config);
      fixture.detectChanges();
      const host = fixture.debugElement.query(
        By.css('[data-testid="dashboard-grid"]'),
      ).nativeElement as HTMLElement;
      const options = component['gridOptions']();
      const cellHeight = Number(options.cellHeight);
      const grid = GridStack.init(options, host);
      if (!grid) throw new Error('GridStack initialization failed');
      grids.push(grid);
      const element = grid.addWidget({
        x: 0,
        y: 0,
        w: 1,
        h: 1,
        ...(config.zFlow ? { minH: 1, maxH: 1 } : {}),
      });
      const node = grid.engine.nodes[0];
      grid.engine.beginUpdate(node);
      const event = new MouseEvent('resize', { clientY: -10 });
      Object.defineProperties(event, {
        target: { value: element },
        resizeDir: { value: 'se' },
      });
      const height = config.zFlow ? 1 : 2;

      (
        grid as unknown as {
          _dragOrResize: (...args: unknown[]) => void;
        }
      )._dragOrResize(
        element,
        event,
        {
          position: { left: 0, top: 0 },
          size: { width: 160, height: height * cellHeight },
        },
        node,
        80,
        cellHeight,
      );
      grid.engine.endUpdate();
      expect(node.w).toBe(2);
      expect(node.h).toBe(height);
      return cellHeight;
    }

    it('suppresses auto-scroll for the fixed-height zFlow resize path', async () => {
      expect(
        await resizeDashboard({
          zFlow: { cardHeight: 40, defaultCardSize: 'm' },
        }),
      ).toBe(400);
      expect(scrollBy).not.toHaveBeenCalled();
    });

    it('preserves auto-scroll for the default engine resize path', async () => {
      expect(await resizeDashboard({})).toBe(10);
      expect(scrollBy).toHaveBeenCalledExactlyOnceWith({
        behavior: 'smooth',
        top: -20,
      });
    });
  });

  it('renders dashboard metadata, sections and loose cards from the provided inputs', () => {
    const { fixture, component } = setup();
    const beforeCardRequest = vi.fn();
    const afterCardRequest = vi.fn();

    fixture.componentRef.setInput('config', {});
    fixture.componentRef.setInput('beforeCardRequest', beforeCardRequest);
    fixture.componentRef.setInput('afterCardRequest', afterCardRequest);
    fixture.componentRef.setInput('i18n', {
      ...EN_DEFAULTS,
      title: 'Operations',
      description: 'Platform status',
    });
    component.sections.set([{ id: 'alpha', title: 'Alpha' }]);
    setCardsWithCatalogue(fixture, [
      { id: 'card-1', component: 'mfp-a', sectionId: 'alpha' },
      { id: 'card-2', component: 'mfp-b' },
    ]);
    fixture.detectChanges();

    expect(root(fixture).textContent).toContain('Operations');
    expect(root(fixture).textContent).toContain('Platform status');
    expect(
      root(fixture).querySelectorAll('mfp-dashboard-section'),
    ).toHaveLength(1);
    expect(root(fixture).querySelectorAll('gridstack-item')).toHaveLength(1);
    const cardHooks = fixture.debugElement
      .queryAll(By.directive(DashboardCard))
      .map((element) => {
        const card: DashboardCard = element.componentInstance;
        return [
          card.card().id,
          card.beforeCardRequest(),
          card.afterCardRequest(),
        ];
      });
    expect(cardHooks).toHaveLength(2);
    expect(cardHooks).toEqual(
      expect.arrayContaining([
        ['card-1', beforeCardRequest, afterCardRequest],
        ['card-2', beforeCardRequest, afterCardRequest],
      ]),
    );
    expect(
      root(fixture).querySelector('.mfp-dashboard__toolbar ui5-button'),
    ).toBeNull();
  });

  it('renders metadata for the dashboard showcase table and list', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(Response.json(subaccounts));
    vi.stubGlobal('fetch', fetch);

    try {
      const { fixture } = setup();
      Dashboard.registerAngularComponents([
        DataFetchList,
        DataFetchTable,
        DeclarativeTableCard,
      ]);
      for (const [input, value] of Object.entries(
        MfpCardsShowcase.args ?? {},
      )) {
        fixture.componentRef.setInput(input, value);
      }
      fixture.detectChanges();

      const metadata = (selector: string, testId: 'last-updated' | 'status') =>
        root(fixture)
          .querySelector(selector)
          ?.shadowRoot?.querySelector(
            `[data-testid="data-fetch-metadata-${testId}"]`,
          )
          ?.textContent?.trim();
      await vi.waitFor(() => {
        expect(metadata('mfp-data-fetch-table-card', 'status')).toBe(
          '9 Destinations',
        );
        expect(metadata('mfp-data-fetch-list-card', 'status')).toBe(
          '3 Subaccounts',
        );
      });
      expect(metadata('mfp-data-fetch-table-card', 'last-updated')).toBe(
        'Last updated: 30 minutes ago',
      );
      expect(metadata('mfp-data-fetch-list-card', 'last-updated')).toBe(
        'Last updated: 30 minutes ago',
      );
      expect(fetch).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('switches the template into edit mode and opens the add-card dialog from the toolbar', () => {
    const { fixture, component } = setup();

    fixture.componentRef.setInput('config', {
      title: 'Operations',
      editable: true,
    });
    component.cards.set([{ id: 'card-1', component: 'mfp-a' }]);
    fixture.detectChanges();

    const editButton = root(fixture).querySelector(
      '.mfp-dashboard__toolbar ui5-button',
    );

    editButton?.dispatchEvent(new Event('click'));
    fixture.detectChanges();

    const editCardsButton = root(fixture).querySelector('#edit-cards-btn');

    expect(component.editMode()).toBe(true);
    expect(editCardsButton).not.toBeNull();
    expect(
      root(fixture).querySelectorAll('.mfp-dashboard__edit-bar ui5-button'),
    ).toHaveLength(2);

    editCardsButton?.dispatchEvent(new Event('click'));
    fixture.detectChanges();

    expect(component.cardDialogOpen()).toBe(true);
  });

  it('computes added components, section cards, loose cards and drag options from state', () => {
    const { fixture, component } = setup();
    const cards: CardConfig[] = [
      { id: 'card-1', component: 'mfp-a', sectionId: 'alpha' },
      { id: 'card-2', component: 'mfp-b' },
      { id: 'card-3', component: 'mfp-c' },
    ];
    const gridOptions = (
      component as unknown as {
        gridOptions: () => { disableDrag: boolean; sizeToContent?: boolean };
      }
    ).gridOptions;

    fixture.componentRef.setInput('config', { title: 'T' });
    setCardsWithCatalogue(fixture, cards);

    expect(component['addedCardsIds']()).toEqual(
      new Set(['card-1', 'card-2', 'card-3']),
    );
    expect(component['sectionCards']()('alpha')).toEqual([cards[0]]);
    expect(component['looseCards']()).toEqual([cards[1], cards[2]]);
    expect(gridOptions().disableDrag).toBe(true);
    expect(gridOptions().sizeToContent).toBeUndefined();

    component.editMode.set(true);

    expect(gridOptions().disableDrag).toBe(false);
  });

  it('captures snapshots and grid positions when entering edit mode', () => {
    const { component } = setup();
    const sections: SectionConfig[] = [{ id: 'alpha', title: 'Alpha' }];
    const cards: CardConfig[] = [
      { id: 'card-1', component: 'mfp-a', x: 0, y: 0 },
      { id: 'card-2', component: 'mfp-b', sectionId: 'alpha', x: 1, y: 1 },
    ];

    component.sections.set(sections);
    component.cards.set(cards);
    (component as unknown as { gridStack: () => unknown }).gridStack = () => ({
      gridstackItems: {
        toArray: () => [
          { options: { id: 'card-1', x: 4, y: 2, w: 6, h: 20 } },
          { options: { id: 'card-2', x: 1, y: 3, w: 4, h: 10 } },
        ],
      },
    });

    component.enterEditMode();

    expect(component.editMode()).toBe(true);
    expect(
      (component as unknown as { sectionsSnapshot: SectionConfig[] })
        .sectionsSnapshot,
    ).toEqual(sections);
    expect(
      (component as unknown as { cardsSnapshot: CardConfig[] }).cardsSnapshot,
    ).toEqual(cards);
    expect(component['cardsPosition'].get('card-1')).toEqual({
      x: 4,
      y: 2,
      w: 6,
      h: 20,
    });
    expect(component['cardsPosition'].get('card-2')).toEqual({
      x: 1,
      y: 3,
      w: 4,
      h: 10,
    });
  });

  it('emits the saved payload and persists the latest order on save', () => {
    const { fixture, component } = setup();
    const sections: SectionConfig[] = [{ id: 'alpha', title: 'Alpha' }];
    const cards: CardConfig[] = [{ id: 'card-1', component: 'mfp-a' }];
    const emitted: { sections: SectionConfig[]; cards: CardConfig[] }[] = [];

    component.sections.set(sections);
    setCardsWithCatalogue(fixture, cards);
    (component as unknown as { gridStack: () => unknown }).gridStack = () => ({
      gridstackItems: {
        toArray: () => [{ options: { id: 'card-1', x: 7, y: 5, w: 8, h: 30 } }],
      },
    });
    component.editMode.set(true);
    component.saved.subscribe((value) => emitted.push(value));
    component.onGridChange();

    component.saveEdit();

    expect(emitted).toEqual([
      {
        sections,
        cards: [{ id: 'card-1', component: 'mfp-a', x: 7, y: 5, w: 8, h: 30 }],
      },
    ]);
    expect(component['cardsPosition'].get('card-1')).toEqual({
      x: 7,
      y: 5,
      w: 8,
      h: 30,
    });
    expect(component.editMode()).toBe(false);
  });

  it('emits updated w and h in the saved payload when a card is resized', () => {
    const { fixture, component } = setup();
    const cards: CardConfig[] = [
      { id: 'card-1', component: 'mfp-a', w: 6, h: 20 },
    ];
    const emitted: { sections: SectionConfig[]; cards: CardConfig[] }[] = [];

    setCardsWithCatalogue(fixture, cards);
    (component as unknown as { gridStack: () => unknown }).gridStack = () => ({
      gridstackItems: {
        toArray: () => [{ options: { id: 'card-1', x: 0, y: 0, w: 3, h: 10 } }],
      },
    });
    component.editMode.set(true);
    component.saved.subscribe((value) => emitted.push(value));
    component.onGridChange();

    component.saveEdit();

    expect(emitted[0].cards[0]).toMatchObject({ id: 'card-1', w: 3, h: 10 });
    expect(component.editMode()).toBe(false);
  });

  it('preserves saved w/h after save-then-re-enter-then-cancel (regression)', () => {
    const { fixture, component } = setup();
    const cards: CardConfig[] = [
      { id: 'card-1', component: 'mfp-a', w: 6, h: 20 },
    ];

    setCardsWithCatalogue(fixture, cards);
    (component as unknown as { gridStack: () => unknown }).gridStack = () => ({
      gridstackItems: {
        toArray: () => [{ options: { id: 'card-1', x: 0, y: 0, w: 3, h: 10 } }],
      },
    });

    component.enterEditMode();
    component.onGridChange();

    const emitted: { sections: SectionConfig[]; cards: CardConfig[] }[] = [];
    component.saved.subscribe((value) => emitted.push(value));
    component.saveEdit();

    expect(emitted[0].cards[0]).toMatchObject({ id: 'card-1', w: 3, h: 10 });

    component.enterEditMode();

    component.cancelEdit();

    expect(component.discardDialogOpen()).toBe(false);
    expect(component.editMode()).toBe(false);
    expect(component.cards()[0]).toMatchObject({ id: 'card-1', w: 3, h: 10 });
  });

  it('saveEdit masks loose zFlow card h to cardHeight in the emitted payload while keeping internal h:1', () => {
    // Loose zFlow cards use h:1 internally (engine mode:'list'), but the frozen
    // public API must emit h === zFlow.cardHeight. Section cards are unaffected.
    const { fixture, component } = setup();

    fixture.componentRef.setInput('config', {
      title: 'T',
      zFlow: { cardHeight: 40, defaultCardSize: 'm' },
    });

    // One loose card (no sectionId) and one section card – both start with the
    // internal h:1 that toZFlowCard assigns.
    setCardsWithCatalogue(fixture, [
      { id: 'loose-1', component: 'mfp-a', h: 1 },
      { id: 'section-1', component: 'mfp-b', sectionId: 'alpha', h: 20 },
    ]);
    (component as unknown as { gridStack: () => unknown }).gridStack = () => ({
      gridstackItems: {
        toArray: () => [
          { options: { id: 'loose-1', x: 0, y: 0, w: 4, h: 1 } },
          { options: { id: 'section-1', x: 0, y: 0, w: 4, h: 20 } },
        ],
      },
    });
    component.editMode.set(true);

    const emitted: { sections: SectionConfig[]; cards: CardConfig[] }[] = [];
    component.saved.subscribe((value) => emitted.push(value));
    component.onGridChange();

    component.saveEdit();

    const emittedCards = emitted[0].cards;
    const looseCard = emittedCards.find((c) => c.id === 'loose-1')!;
    const sectionCard = emittedCards.find((c) => c.id === 'section-1')!;

    // Public API: loose zFlow card must emit the configured cardHeight.
    expect(looseCard.h).toBe(40);
    // Section cards are not masked – their h comes from the grid position.
    expect(sectionCard.h).toBe(20);

    // Internal representation (what toZFlowCard will re-read on next load)
    // stays at h:1 for the loose card so the engine continues to work correctly.
    expect(component['looseCards']().find((c) => c.id === 'loose-1')?.h).toBe(
      1,
    );
  });

  it('restores snapshot data and saved positions when edit mode is cancelled', () => {
    const { component } = setup();
    const sections: SectionConfig[] = [{ id: 'alpha', title: 'Alpha' }];
    const cards: CardConfig[] = [
      { id: 'card-1', component: 'mfp-a', x: 0, y: 0 },
      { id: 'card-2', component: 'mfp-b', sectionId: 'alpha', x: 1, y: 1 },
    ];

    component.sections.set(sections);
    component.cards.set(cards);
    (component as unknown as { gridStack: () => unknown }).gridStack = () => ({
      gridstackItems: {
        toArray: () => [
          { options: { id: 'card-1', x: 3, y: 6 } },
          { options: { id: 'card-2', x: 8, y: 1 } },
        ],
      },
    });
    component.enterEditMode();
    component.sections.set([{ id: 'beta', title: 'Beta' }]);
    component.cards.set([{ id: 'temp', component: 'mfp-temp', x: 9, y: 9 }]);
    component.cardDialogOpen.set(true);

    component.cancelEdit();
    // Unsaved changes were present, so cancelEdit opens the discard popup
    // instead of reverting. Confirm the discard to actually revert.
    expect(component.discardDialogOpen()).toBe(true);
    component.confirmDiscard();

    expect(component.sections()).toEqual(sections);
    expect(component.cards()).toEqual([
      { id: 'card-1', component: 'mfp-a', x: 3, y: 6 },
      { id: 'card-2', component: 'mfp-b', sectionId: 'alpha', x: 8, y: 1 },
    ]);
    expect(component.cardDialogOpen()).toBe(false);
    expect(component.editMode()).toBe(false);
  });

  describe('discard-changes confirmation', () => {
    it('opens the discard popup instead of reverting when cancelEdit is called with unsaved changes', () => {
      const { component } = setup();
      component.sections.set([{ id: 'alpha', title: 'Alpha' }]);
      (component as unknown as { gridStack: () => unknown }).gridStack =
        () => ({ gridstackItems: { toArray: () => [] } });

      component.enterEditMode();
      component.sections.set([{ id: 'beta', title: 'Beta' }]);

      component.cancelEdit();

      expect(component.discardDialogOpen()).toBe(true);
      // No revert yet — user has not confirmed.
      expect(component.editMode()).toBe(true);
      expect(component.sections()).toEqual([{ id: 'beta', title: 'Beta' }]);
    });

    it('reverts immediately when cancelEdit is called without unsaved changes', () => {
      const { component } = setup();
      component.sections.set([{ id: 'alpha', title: 'Alpha' }]);
      (component as unknown as { gridStack: () => unknown }).gridStack =
        () => ({ gridstackItems: { toArray: () => [] } });

      component.enterEditMode();

      component.cancelEdit();

      expect(component.discardDialogOpen()).toBe(false);
      expect(component.editMode()).toBe(false);
    });

    it('confirmDiscard reverts the snapshot and closes the popup', () => {
      const { component } = setup();
      const sections: SectionConfig[] = [{ id: 'alpha', title: 'Alpha' }];
      component.sections.set(sections);
      (component as unknown as { gridStack: () => unknown }).gridStack =
        () => ({ gridstackItems: { toArray: () => [] } });

      component.enterEditMode();
      component.sections.set([{ id: 'beta', title: 'Beta' }]);
      component.cancelEdit();
      expect(component.discardDialogOpen()).toBe(true);

      component.confirmDiscard();

      expect(component.discardDialogOpen()).toBe(false);
      expect(component.sections()).toEqual(sections);
      expect(component.editMode()).toBe(false);
    });

    it('cancelDiscard closes the popup and keeps the user in edit mode with their changes', () => {
      const { component } = setup();
      component.sections.set([{ id: 'alpha', title: 'Alpha' }]);
      (component as unknown as { gridStack: () => unknown }).gridStack =
        () => ({ gridstackItems: { toArray: () => [] } });

      component.enterEditMode();
      component.sections.set([{ id: 'beta', title: 'Beta' }]);
      component.cancelEdit();
      expect(component.discardDialogOpen()).toBe(true);

      component.cancelDiscard();

      expect(component.discardDialogOpen()).toBe(false);
      expect(component.editMode()).toBe(true);
      expect(component.sections()).toEqual([{ id: 'beta', title: 'Beta' }]);
    });

    it('restores the GridStack layout from the card snapshot after discard', async () => {
      const { fixture, component } = setup();
      const nodes: GridStackNode[] = [
        { id: 'card-1', x: 0, y: 0, w: 2, h: 10 },
        { id: 'card-2', x: 2, y: 0, w: 2, h: 10 },
      ];
      const load = vi.fn();
      const grid = {
        engine: { nodes },
        load,
      };
      (component as unknown as { gridStack: () => unknown }).gridStack =
        () => ({
          grid,
          gridstackItems: {
            toArray: () => nodes.map((node) => ({ options: node })),
          },
        });
      setCardsWithCatalogue(fixture, [
        { id: 'card-1', component: 'mfp-a', x: 0, y: 0, w: 2, h: 10 },
        { id: 'card-2', component: 'mfp-b', x: 2, y: 0, w: 2, h: 10 },
      ]);

      component.enterEditMode();
      component.cards.set([
        { id: 'card-1', component: 'mfp-a', x: 2, y: 10, w: 2, h: 10 },
        { id: 'card-2', component: 'mfp-b', x: 0, y: 0, w: 2, h: 10 },
      ]);
      component.cancelEdit();
      component.confirmDiscard();
      await fixture.whenStable();

      expect(load).toHaveBeenCalledWith(
        [
          { id: 'card-1', x: 0, y: 0, w: 2, h: 10 },
          { id: 'card-2', x: 2, y: 0, w: 2, h: 10 },
        ],
        false,
      );
    });
  });

  it('removes sections together with their cards and removes loose cards by id', () => {
    const { fixture, component } = setup();

    fixture.componentRef.setInput('config', { title: 'T' });
    component.sections.set([
      { id: 'alpha', title: 'Alpha' },
      { id: 'beta', title: 'Beta' },
    ]);
    setCardsWithCatalogue(fixture, [
      { id: 'card-1', component: 'mfp-a', sectionId: 'alpha' },
      { id: 'card-2', component: 'mfp-b', sectionId: 'beta' },
      { id: 'card-3', component: 'mfp-c' },
    ]);

    component.removeSection('alpha');
    component.removeCard('card-3');

    expect(component.sections()).toEqual([{ id: 'beta', title: 'Beta' }]);
    expect(component.cards()).toEqual([
      { id: 'card-2', component: 'mfp-b', sectionId: 'beta' },
    ]);
  });

  it('opens and closes the add-card dialog', () => {
    const { component } = setup();

    component.openCardPanel();
    expect(component.cardDialogOpen()).toBe(true);

    component.closeCardPanel();
    expect(component.cardDialogOpen()).toBe(false);
  });

  it('adds new cards first and closes the panel', () => {
    const { fixture, component } = setup();

    fixture.componentRef.setInput('config', { title: 'T' });
    component.cards.set([{ id: 'card-1', component: 'mfp-a' }]);
    component.cardDialogOpen.set(true);

    component.onCardsEdited({
      added: [
        {
          id: 'template-card',
          component: 'mfp-b',
          label: 'Table',
          h: 20,
          componentInputs: { size: 'L' },
        },
      ],
      removed: [],
    });

    expect(component.cards()).toEqual([
      {
        id: 'template-card',
        component: 'mfp-b',
        label: 'Table',
        h: 20,
        componentInputs: { size: 'L' },
      },
      { id: 'card-1', component: 'mfp-a' },
    ]);
    expect(component.cardDialogOpen()).toBe(false);
  });

  it('preserves the configured height when a card is removed and added again', () => {
    const { component } = setup();
    const card: CardConfig = {
      id: 'card-1',
      component: 'mfp-a',
      w: 6,
      h: 28,
    };

    component.cards.set([card]);

    component.onCardsEdited({ added: [], removed: [card.id] });
    component.onCardsEdited({ added: [{ ...card }], removed: [] });

    expect(component.cards()).toEqual([card]);
  });

  it('moves added loose cards to the front of the z-flow once the grid has them', () => {
    const { fixture, component } = setup();
    const engine = new ZflowGridStackEngine({ column: 4, nodes: [] });
    const moveToFront = vi.spyOn(engine, 'moveNodesToFront');
    const commitLayout = vi.spyOn(engine, 'commitZFlowLayout');

    fixture.componentRef.setInput('config', {
      title: 'T',
      zFlow: { cardHeight: 40, defaultCardSize: 'm' },
    });
    component.cards.set([{ id: 'card-1', component: 'mfp-a' }]);
    (component as unknown as { gridStack: () => unknown }).gridStack = () => ({
      grid: { engine },
    });

    component.onCardsEdited({
      added: [
        { id: 'card-2', component: 'mfp-b' },
        { id: 'section-card', component: 'mfp-c', sectionId: 'section-1' },
      ],
      removed: [],
    });

    engine.nodes = [{ id: 'card-1' }];
    component.onGridChange();
    expect(moveToFront).not.toHaveBeenCalled();

    engine.nodes = [{ id: 'card-1' }, { id: 'card-2' }];
    component.onGridChange();
    component.onGridChange();

    expect(moveToFront).toHaveBeenCalledOnce();
    expect(moveToFront).toHaveBeenCalledWith(['card-2']);
    expect(moveToFront.mock.invocationCallOrder[0]).toBeLessThan(
      commitLayout.mock.invocationCallOrder[1],
    );
  });

  it('preserves and commits z-flow around edit-card dialog changes', () => {
    const { fixture, component } = setup();
    const engine = new ZflowGridStackEngine({ column: 4, nodes: [] });
    const syncOrder = vi.spyOn(engine, 'syncZFlowOrderFromLayout');
    const commitLayout = vi.spyOn(engine, 'commitZFlowLayout');

    fixture.componentRef.setInput('config', {
      title: 'T',
      zFlow: { cardHeight: 40, defaultCardSize: 'm' },
    });
    component.cards.set([{ id: 'card-1', component: 'mfp-a' }]);
    (component as unknown as { gridStack: () => unknown }).gridStack = () => ({
      grid: { engine },
    });

    component.onCardsEdited({
      added: [{ id: 'card-2', component: 'mfp-b' }],
      removed: [],
    });
    component.onGridChange();

    expect(syncOrder).toHaveBeenCalledOnce();
    expect(commitLayout).toHaveBeenCalledOnce();
  });

  it('positions the drag origin placeholder from the dragged grid item', () => {
    const { fixture, component } = setup();
    fixture.componentRef.setInput('config', {
      title: 'T',
      zFlow: { cardHeight: 40, defaultCardSize: 'm' },
    });
    const gridEl = document.createElement('div');
    const gridItemEl = document.createElement('div');

    mockRect(gridEl, { left: 50, top: 100, width: 400, height: 600 });
    mockRect(gridItemEl, { left: 70, top: 130, width: 220, height: 180 });
    (component as unknown as { gridStack: () => unknown }).gridStack = () => ({
      el: gridEl,
    });

    component.onDragStart({ el: gridItemEl });

    expect(
      (
        component as unknown as {
          dragOriginStyle: () => {
            top: string;
            left: string;
            width: string;
            height: string;
          } | null;
        }
      ).dragOriginStyle(),
    ).toEqual({
      top: '30px',
      left: '20px',
      width: '220px',
      height: '180px',
    });
  });

  it('syncs stale z-flow order from the current layout before a new drag starts', () => {
    const { fixture, component } = setup();
    fixture.componentRef.setInput('config', {
      title: 'T',
      zFlow: { cardHeight: 40, defaultCardSize: 'm' },
    });
    const gridEl = document.createElement('div');
    const gridItemEl = document.createElement('div');
    const dragOriginEl = document.createElement('div');
    const nodes: ZFlowGridStackNode[] = [
      { id: 'favorites', x: 0, y: 0, w: 1, h: 10, zFlowOrder: 0 },
      { id: 'recent', x: 1, y: 0, w: 1, h: 10, zFlowOrder: 1 },
      { id: 'resource', x: 2, y: 0, w: 1, h: 10, zFlowOrder: 2 },
      { id: 'cost', x: 3, y: 0, w: 1, h: 10, zFlowOrder: 4 },
      { id: 'team', x: 0, y: 10, w: 1, h: 10, zFlowOrder: 3 },
      { id: 'quick', x: 1, y: 10, w: 1, h: 10, zFlowOrder: 5 },
    ];
    const engine = new ZflowGridStackEngine({ column: 4, nodes });

    dragOriginEl.className = DASHBOARD_CARD_DRAG_ORIGIN_CLASS;
    gridItemEl.appendChild(dragOriginEl);
    mockRect(gridEl, { left: 0, top: 0, width: 400, height: 200 });
    mockRect(dragOriginEl, { left: 200, top: 0, width: 100, height: 100 });
    (component as unknown as { gridStack: () => unknown }).gridStack = () => ({
      el: gridEl,
      grid: { engine },
    });

    component.onDragStart({ el: gridItemEl });

    expect(nodes.map((node) => [node.id, node.zFlowOrder])).toEqual([
      ['favorites', 0],
      ['recent', 1],
      ['resource', 2],
      ['cost', 3],
      ['team', 4],
      ['quick', 5],
    ]);

    const source = nodes[2] as GridStackNode & { _moving: boolean };
    source._moving = true;

    const changed = engine.moveNodeCheck(source, {
      cellWidth: 100,
      cellHeight: 10,
      rect: { x: 200, y: 0, w: 100, h: 100 },
    } as GridStackMoveOpts);

    expect(changed).toBe(false);
    expect(engine.commitZFlowLayout()).toBe(false);
    expect(
      nodes.map((node) => ({ id: node.id, x: node.x, y: node.y })),
    ).toEqual([
      { id: 'favorites', x: 0, y: 0 },
      { id: 'recent', x: 1, y: 0 },
      { id: 'resource', x: 2, y: 0 },
      { id: 'cost', x: 3, y: 0 },
      { id: 'team', x: 0, y: 10 },
      { id: 'quick', x: 1, y: 10 },
    ]);
  });

  describe('drag origin placeholder visibility', () => {
    it('dragOriginVisible is false initially', () => {
      const { component } = setup();

      expect(component.dragOriginVisible()).toBe(false);
    });

    it('onDragStart sets dragOriginStyle and sets dragOriginVisible to true (when renderOriginPosition is on)', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', {
        zFlow: { cardHeight: 30, defaultCardSize: 'm' },
      });
      fixture.detectChanges();

      const gridEl = document.createElement('div');
      const gridItemEl = document.createElement('div');
      mockRect(gridEl, { left: 0, top: 0, width: 400, height: 200 });
      mockRect(gridItemEl, { left: 10, top: 20, width: 100, height: 50 });
      (component as unknown as { gridStack: () => unknown }).gridStack =
        () => ({
          el: gridEl,
        });

      component.onDragStart({ el: gridItemEl });

      expect(component.dragOriginVisible()).toBe(true);
      expect(component.dragOriginStyle()).not.toBeNull();
      expect(component.dragOriginStyle()).toEqual({
        top: '20px',
        left: '10px',
        width: '100px',
        height: '50px',
      });
    });

    it('onDragStart skips style and keeps dragOriginVisible false when renderOriginPosition is off', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'T' });
      fixture.detectChanges();

      const gridEl = document.createElement('div');
      const gridItemEl = document.createElement('div');
      (component as unknown as { gridStack: () => unknown }).gridStack =
        () => ({
          el: gridEl,
        });

      component.onDragStart({ el: gridItemEl });

      expect(component.dragOriginVisible()).toBe(false);
      expect(component.dragOriginStyle()).toBeNull();
    });

    it('onDrag resets dragOriginVisible to false', () => {
      const { component } = setup();
      component.dragOriginVisible.set(true);

      component.onDrag();

      expect(component.dragOriginVisible()).toBe(false);
    });

    it('onDragStop resets dragOriginVisible to false and clears dragOriginStyle', () => {
      const { component } = setup();
      component.dragOriginVisible.set(true);
      component.dragOriginStyle.set({
        top: '1px',
        left: '2px',
        width: '3px',
        height: '4px',
      });

      component.onDragStop();

      expect(component.dragOriginVisible()).toBe(false);
      expect(component.dragOriginStyle()).toBeNull();
    });
  });

  describe('createDragOriginClone', () => {
    it('returns null when the grid item has no drag-origin child', () => {
      const { component } = setup();

      const clone = (
        component as unknown as {
          createDragOriginClone: (el: Element) => HTMLElement | null;
        }
      ).createDragOriginClone(document.createElement('div'));

      expect(clone).toBeNull();
    });

    it('returns a clone with the mfp-dashboard__drag-origin-content class', () => {
      const { component } = setup();
      const gridItemEl = document.createElement('div');
      const source = document.createElement('div');
      source.classList.add(DASHBOARD_CARD_DRAG_ORIGIN_CLASS);
      gridItemEl.appendChild(source);

      const clone = (
        component as unknown as {
          createDragOriginClone: (el: Element) => HTMLElement | null;
        }
      ).createDragOriginClone(gridItemEl);

      expect(clone).not.toBeNull();
      expect(
        clone?.classList.contains('mfp-dashboard__drag-origin-content'),
      ).toBe(true);
    });

    it('clone has aria-hidden="true" and no id', () => {
      const { component } = setup();
      const gridItemEl = document.createElement('div');
      const source = document.createElement('div');
      source.classList.add(DASHBOARD_CARD_DRAG_ORIGIN_CLASS);
      source.id = 'source-id';
      gridItemEl.appendChild(source);

      const clone = (
        component as unknown as {
          createDragOriginClone: (el: Element) => HTMLElement | null;
        }
      ).createDragOriginClone(gridItemEl);

      expect(clone?.getAttribute('aria-hidden')).toBe('true');
      expect(clone?.hasAttribute('id')).toBe(false);
    });

    it('clone strips ids from all descendants', () => {
      const { component } = setup();
      const gridItemEl = document.createElement('div');
      const source = document.createElement('div');
      source.classList.add(DASHBOARD_CARD_DRAG_ORIGIN_CLASS);
      const nested = document.createElement('span');
      nested.id = 'nested-id';
      source.appendChild(nested);
      const grandChild = document.createElement('div');
      grandChild.id = 'grand-child-id';
      nested.appendChild(grandChild);
      gridItemEl.appendChild(source);

      const clone = (
        component as unknown as {
          createDragOriginClone: (el: Element) => HTMLElement | null;
        }
      ).createDragOriginClone(gridItemEl);

      expect(clone?.querySelectorAll('[id]')).toHaveLength(0);
    });
  });

  describe('drag origin placeholder template rendering', () => {
    it('placeholder div is absent when dragOriginStyle is null', () => {
      const { fixture } = setup();
      fixture.detectChanges();

      expect(
        root(fixture).querySelector('.mfp-dashboard__drag-origin-placeholder'),
      ).toBeNull();
    });

    it('placeholder div is absent when dragOriginStyle is set but dragOriginVisible is false', () => {
      const { fixture, component } = setup();
      component.dragOriginStyle.set({
        top: '1px',
        left: '2px',
        width: '3px',
        height: '4px',
      });
      fixture.detectChanges();

      expect(
        root(fixture).querySelector('.mfp-dashboard__drag-origin-placeholder'),
      ).toBeNull();
    });

    it('placeholder div is present when both dragOriginStyle and dragOriginVisible are true', () => {
      const { fixture, component } = setup();
      component.dragOriginStyle.set({
        top: '1px',
        left: '2px',
        width: '3px',
        height: '4px',
      });
      component.dragOriginVisible.set(true);
      fixture.detectChanges();

      expect(
        root(fixture).querySelector('.mfp-dashboard__drag-origin-placeholder'),
      ).not.toBeNull();
    });
  });

  it('preserves card constraint fields (maxH/maxW/minH/minW) through saveEdit', () => {
    const { fixture, component } = setup();
    const cards: CardConfig[] = [
      {
        id: 'card-1',
        component: 'mfp-a',
        x: 0,
        y: 0,
        maxH: 4,
        maxW: 6,
        minH: 1,
        minW: 2,
      },
    ];

    setCardsWithCatalogue(fixture, cards);
    (component as unknown as { gridStack: () => unknown }).gridStack = () => ({
      gridstackItems: {
        toArray: () => [{ options: { id: 'card-1', x: 1, y: 2 } }],
      },
    });
    component.editMode.set(true);
    component.saved.subscribe(() => false);
    component.onGridChange();

    component.saveEdit();

    expect(component.cards()[0]).toMatchObject({
      maxH: 4,
      maxW: 6,
      minH: 1,
      minW: 2,
    });
  });

  it('still closes the panel when no changes are made', () => {
    const { fixture, component } = setup();

    fixture.componentRef.setInput('config', { title: 'T' });
    component.cardDialogOpen.set(true);
    component.cards.set([{ id: 'card-1', component: 'mfp-a' }]);

    component.onCardsEdited({ added: [], removed: [] });

    expect(component.cards()).toEqual([{ id: 'card-1', component: 'mfp-a' }]);
    expect(component.cardDialogOpen()).toBe(false);
  });

  it('removes cards by id and closes the panel when onCardsEdited receives removed ids', () => {
    const { fixture, component } = setup();

    fixture.componentRef.setInput('config', { title: 'T' });
    component.cards.set([
      { id: 'card-1', component: 'mfp-a' },
      { id: 'card-2', component: 'mfp-b' },
    ]);
    component.cardDialogOpen.set(true);

    component.onCardsEdited({ added: [], removed: ['card-1'] });

    expect(component.cards()).toEqual([{ id: 'card-2', component: 'mfp-b' }]);
    expect(component.cardDialogOpen()).toBe(false);
  });

  describe('title and description rendering', () => {
    it('renders title inside a ui5-title with level H3', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', {});
      fixture.componentRef.setInput('i18n', {
        ...EN_DEFAULTS,
        title: 'My Dashboard',
      });
      fixture.detectChanges();

      const titleEl = root(fixture).querySelector('ui5-title[level="H3"]');
      expect(titleEl).not.toBeNull();
      expect(titleEl?.textContent?.trim()).toBe('My Dashboard');
    });

    it('renders description inside a ui5-title with level H5', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', {});
      fixture.componentRef.setInput('i18n', {
        ...EN_DEFAULTS,
        description: 'Platform status',
      });
      fixture.detectChanges();

      const descEl = root(fixture).querySelector('ui5-title[level="H5"]');
      expect(descEl).not.toBeNull();
      expect(descEl?.textContent?.trim()).toBe('Platform status');
    });

    it('renders safe HTML markup in the title', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', {});
      fixture.componentRef.setInput('i18n', {
        ...EN_DEFAULTS,
        title: 'Hello <b>World</b>',
      });
      fixture.detectChanges();

      const span = root(fixture).querySelector('ui5-title[level="H3"] span');
      expect(span?.querySelector('b')).not.toBeNull();
      expect(span?.querySelector('b')?.textContent).toBe('World');
    });

    it('renders safe HTML markup in the description', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', {});
      fixture.componentRef.setInput('i18n', {
        ...EN_DEFAULTS,
        description: 'Status in <b>real time</b>.',
      });
      fixture.detectChanges();

      const span = root(fixture).querySelector('ui5-title[level="H5"] span');
      expect(span?.querySelector('b')).not.toBeNull();
      expect(span?.querySelector('b')?.textContent).toBe('real time');
    });

    it('strips dangerous script tags from the title', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', {});
      fixture.componentRef.setInput('i18n', {
        ...EN_DEFAULTS,
        title: 'Safe<script>alert(1)</script>',
      });
      fixture.detectChanges();

      const span = root(fixture).querySelector('ui5-title[level="H3"] span');
      expect(span?.querySelector('script')).toBeNull();
      expect(span?.textContent).toContain('Safe');
    });

    it('strips dangerous script tags from the description', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', {});
      fixture.componentRef.setInput('i18n', {
        ...EN_DEFAULTS,
        description: 'Info<script>alert(1)</script>',
      });
      fixture.detectChanges();

      const span = root(fixture).querySelector('ui5-title[level="H5"] span');
      expect(span?.querySelector('script')).toBeNull();
      expect(span?.textContent).toContain('Info');
    });

    it('does not render the description block when description is empty', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', {});
      fixture.componentRef.setInput('i18n', {
        ...EN_DEFAULTS,
        description: '',
      });
      fixture.detectChanges();

      expect(root(fixture).querySelector('ui5-title[level="H5"]')).toBeNull();
    });
  });

  describe('editCardsButton', () => {
    it('takes design from buttonsSettings but text from i18n.editCardsButton', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        buttonsSettings: {
          editCardsButton: { text: 'ignored override', design: 'Emphasized' },
        },
      });
      fixture.componentRef.setInput('i18n', {
        ...EN_DEFAULTS,
        editCardsButton: 'Karte hinzufügen',
      });
      fixture.detectChanges();

      // i18n wins over buttonsSettings for the text; design is still overridable.
      expect(component['editCardsButton']().text).toBe('Karte hinzufügen');
      expect(component['editCardsButton']().design).toBe('Emphasized');
    });
  });

  describe('data-testid attributes', () => {
    it('root div has data-testid="dashboard"', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', { title: 'Operations' });
      fixture.detectChanges();

      const el = root(fixture).querySelector('[data-testid="dashboard"]');
      expect(el).not.toBeNull();
    });

    it('save button has data-testid="dashboard-save-btn" in edit mode', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'Operations',
        editable: true,
      });
      fixture.detectChanges();

      component.editMode.set(true);
      fixture.detectChanges();

      const btn = root(fixture).querySelector(
        '[data-testid="dashboard-save-btn"]',
      );
      expect(btn).not.toBeNull();
    });

    it('cancel button has data-testid="dashboard-cancel-btn" in edit mode', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'Operations',
        editable: true,
      });
      fixture.detectChanges();

      component.editMode.set(true);
      fixture.detectChanges();

      const btn = root(fixture).querySelector(
        '[data-testid="dashboard-cancel-btn"]',
      );
      expect(btn).not.toBeNull();
    });

    it('save and cancel buttons are absent when not in edit mode', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', { title: 'Operations' });
      fixture.detectChanges();

      expect(
        root(fixture).querySelector('[data-testid="dashboard-save-btn"]'),
      ).toBeNull();
      expect(
        root(fixture).querySelector('[data-testid="dashboard-cancel-btn"]'),
      ).toBeNull();
    });
  });

  describe('hasUnsavedChanges indicator', () => {
    function configureFor(component: Dashboard) {
      (component as unknown as { gridStack: () => unknown }).gridStack =
        () => ({
          gridstackItems: { toArray: () => [] },
        });
    }

    it('is false when not in edit mode', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'Operations' });
      configureFor(component);
      fixture.detectChanges();

      expect(component['hasUnsavedChanges']()).toBe(false);
    });

    it('is false right after entering edit mode without any modifications', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'Operations' });
      configureFor(component);
      fixture.detectChanges();

      component.enterEditMode();

      expect(component.editMode()).toBe(true);
      expect(component['hasUnsavedChanges']()).toBe(false);
    });

    it('flips to true when sections change while in edit mode', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'Operations' });
      component.sections.set([{ id: 'alpha', title: 'Alpha' }]);
      configureFor(component);
      fixture.detectChanges();

      component.enterEditMode();
      expect(component['hasUnsavedChanges']()).toBe(false);

      component.sections.set([{ id: 'beta', title: 'Beta' }]);
      expect(component['hasUnsavedChanges']()).toBe(true);
    });

    it('flips to true when cards change while in edit mode', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'Operations' });
      component.cards.set([{ id: 'c1', component: 'mfp-a' }]);
      configureFor(component);
      fixture.detectChanges();

      component.enterEditMode();
      expect(component['hasUnsavedChanges']()).toBe(false);

      component.removeCard('c1');
      expect(component['hasUnsavedChanges']()).toBe(true);
    });

    it('flips to true when the gridstack reports a change while in edit mode', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'Operations' });
      configureFor(component);
      fixture.detectChanges();

      component.enterEditMode();
      expect(component['hasUnsavedChanges']()).toBe(false);

      component.onGridChange();
      expect(component['hasUnsavedChanges']()).toBe(true);
    });

    it('ignores grid change events fired outside edit mode', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'Operations' });
      configureFor(component);
      fixture.detectChanges();

      component.onGridChange();

      expect(component['hasUnsavedChanges']()).toBe(false);
    });

    it('resets to false after saveEdit', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'Operations' });
      configureFor(component);
      fixture.detectChanges();

      component.enterEditMode();
      component.sections.set([{ id: 'new', title: 'New' }]);
      expect(component['hasUnsavedChanges']()).toBe(true);

      component.saveEdit();

      expect(component.editMode()).toBe(false);
      expect(component['hasUnsavedChanges']()).toBe(false);
    });

    it('resets to false after cancelEdit', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'Operations' });
      component.sections.set([{ id: 'alpha', title: 'Alpha' }]);
      configureFor(component);
      fixture.detectChanges();

      component.enterEditMode();
      component.sections.set([{ id: 'beta', title: 'Beta' }]);
      expect(component['hasUnsavedChanges']()).toBe(true);

      component.cancelEdit();
      // cancelEdit now defers the revert behind the discard popup when there
      // are unsaved changes; confirming finishes the cancel.
      component.confirmDiscard();

      expect(component.editMode()).toBe(false);
      expect(component['hasUnsavedChanges']()).toBe(false);
    });

    it('renders the indicator only when there are unsaved changes', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'Operations' });
      configureFor(component);
      fixture.detectChanges();

      expect(
        root(fixture).querySelector('.mfp-dashboard__unsaved-changes'),
      ).toBeNull();

      component.enterEditMode();
      component.sections.set([{ id: 'beta', title: 'Beta' }]);
      fixture.detectChanges();

      const indicator = root(fixture).querySelector(
        '.mfp-dashboard__unsaved-changes',
      ) as HTMLElement | null;
      expect(indicator).not.toBeNull();
      expect(indicator!.textContent).toContain('Unsaved Changes');
      expect(
        indicator!.querySelector('ui5-icon[name="user-edit"]'),
      ).not.toBeNull();
    });
  });

  describe('navigation guard (requestNavigation)', () => {
    function enterEditWithDirty(component: Dashboard): void {
      component.sections.set([{ id: 'alpha', title: 'Alpha' }]);
      (component as unknown as { gridStack: () => unknown }).gridStack =
        () => ({ gridstackItems: { toArray: () => [] } });
      component.enterEditMode();
      // Make the snapshot diverge so hasUnsavedChanges() flips to true.
      component.sections.set([{ id: 'beta', title: 'Beta' }]);
    }

    it('runs the proceed callback synchronously and returns true when there are no unsaved changes', () => {
      const { component } = setup();
      let ran = 0;

      const result = component.requestNavigation(() => ran++);

      expect(result).toBe(true);
      expect(ran).toBe(1);
      expect(component.unsavedNavDialogOpen()).toBe(false);
    });

    it('queues the navigation and opens the unsaved-changes dialog when there are unsaved changes', () => {
      const { component } = setup();
      enterEditWithDirty(component);
      let ran = 0;

      const result = component.requestNavigation(() => ran++);

      expect(result).toBe(false);
      expect(ran).toBe(0);
      expect(component.unsavedNavDialogOpen()).toBe(true);
    });

    it('Save persists the changes, closes the dialog, and runs the queued navigation', () => {
      const { component } = setup();
      enterEditWithDirty(component);
      let ran = 0;
      let savedPayload: unknown = null;
      component.saved.subscribe((p) => (savedPayload = p));

      component.requestNavigation(() => ran++);
      component.onUnsavedNavSave();

      expect(component.unsavedNavDialogOpen()).toBe(false);
      expect(component.editMode()).toBe(false);
      expect(savedPayload).not.toBeNull();
      expect(ran).toBe(1);
    });

    it('Discard reverts the snapshot, closes the dialog, and runs the queued navigation', () => {
      const { component } = setup();
      const original: SectionConfig[] = [{ id: 'alpha', title: 'Alpha' }];
      component.sections.set(original);
      (component as unknown as { gridStack: () => unknown }).gridStack =
        () => ({ gridstackItems: { toArray: () => [] } });
      component.enterEditMode();
      component.sections.set([{ id: 'beta', title: 'Beta' }]);
      let ran = 0;

      component.requestNavigation(() => ran++);
      component.onUnsavedNavDiscard();

      expect(component.unsavedNavDialogOpen()).toBe(false);
      expect(component.editMode()).toBe(false);
      expect(component.sections()).toEqual(original);
      expect(ran).toBe(1);
    });

    it('Cancel closes the dialog, drops the queued navigation, and keeps the user in edit mode', () => {
      const { component } = setup();
      enterEditWithDirty(component);
      let ran = 0;

      component.requestNavigation(() => ran++);
      component.onUnsavedNavCancel();

      expect(component.unsavedNavDialogOpen()).toBe(false);
      expect(component.editMode()).toBe(true);
      expect(ran).toBe(0);
    });

    it('a fresh requestNavigation replaces an already-pending one (the new callback wins on Save)', () => {
      const { component } = setup();
      enterEditWithDirty(component);
      let firstRan = 0;
      let secondRan = 0;

      component.requestNavigation(() => firstRan++);
      component.requestNavigation(() => secondRan++);
      component.onUnsavedNavSave();

      expect(firstRan).toBe(0);
      expect(secondRan).toBe(1);
    });
  });

  describe('beforeunload listener', () => {
    it('preventDefault is called when there are unsaved changes', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'Operations' });
      fixture.detectChanges();
      component.sections.set([{ id: 'alpha', title: 'Alpha' }]);
      (component as unknown as { gridStack: () => unknown }).gridStack =
        () => ({ gridstackItems: { toArray: () => [] } });
      component.enterEditMode();
      component.sections.set([{ id: 'beta', title: 'Beta' }]);

      const event = new Event('beforeunload', { cancelable: true });
      const preventSpy = vi.spyOn(event, 'preventDefault');

      window.dispatchEvent(event);

      expect(preventSpy).toHaveBeenCalled();
    });

    it('preventDefault is NOT called when there are no unsaved changes', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'Operations' });
      fixture.detectChanges();
      // Not in edit mode → hasUnsavedChanges() returns false unconditionally.
      void component;

      const event = new Event('beforeunload', { cancelable: true });
      const preventSpy = vi.spyOn(event, 'preventDefault');

      window.dispatchEvent(event);

      expect(preventSpy).not.toHaveBeenCalled();
    });

    it('removes the listener on destroy', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'Operations' });
      fixture.detectChanges();
      component.sections.set([{ id: 'alpha', title: 'Alpha' }]);
      (component as unknown as { gridStack: () => unknown }).gridStack =
        () => ({ gridstackItems: { toArray: () => [] } });
      component.enterEditMode();
      component.sections.set([{ id: 'beta', title: 'Beta' }]);

      fixture.destroy();

      const event = new Event('beforeunload', { cancelable: true });
      const preventSpy = vi.spyOn(event, 'preventDefault');
      window.dispatchEvent(event);

      expect(preventSpy).not.toHaveBeenCalled();
    });
  });

  describe('keyboard navigation gating', () => {
    it('keeps keyboard navigation disabled for the default engine', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', { editable: true });
      setCardsWithCatalogue(fixture, [{ id: 'card-1', component: 'mfp-a' }]);
      component.editMode.set(true);
      fixture.detectChanges();

      const item = root(fixture).querySelector('gridstack-item');

      expect(component['keyboardNavigationActive']()).toBe(false);
      expect(item?.getAttribute('tabindex')).toBeNull();
      expect(item?.getAttribute('role')).toBeNull();
      expect(item?.getAttribute('aria-keyshortcuts')).toBeNull();
    });

    it('exposes keyboard shortcuts on loose cards in zFlow edit mode', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        editable: true,
        zFlow: { cardHeight: 30, defaultCardSize: 'm' },
      });
      setCardsWithCatalogue(fixture, [
        { id: 'card-1', component: 'mfp-a', label: 'Operations' },
      ]);
      component.editMode.set(true);
      fixture.detectChanges();

      const item = root(fixture).querySelector('gridstack-item');

      expect(component['keyboardNavigationActive']()).toBe(true);
      expect(item?.getAttribute('tabindex')).toBe('0');
      expect(item?.getAttribute('role')).toBe('listitem');
      expect(item?.getAttribute('aria-label')).toBe('Operations');
      expect(item?.getAttribute('aria-keyshortcuts')).toBe(
        CARD_ARIA_KEYSHORTCUTS,
      );
      expect(
        root(fixture).querySelector('gridstack')?.getAttribute('role'),
      ).toBe('list');
    });

    it('applies a parsed keyboard command and restores focus to the grid item', async () => {
      const { fixture, component } = setup();
      const node: ZFlowGridStackNode = {
        id: 'card-1',
        x: 0,
        y: 0,
        w: 1,
        h: 10,
      };
      const engine = new ZflowGridStackEngine({
        column: 4,
        nodes: [node],
      });
      const focus = vi.fn();
      const host = {
        gridstackNode: node,
        isConnected: true,
        focus,
      } as unknown as GridItemHTMLElement;
      const event = new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        ctrlKey: true,
      });
      Object.defineProperties(event, {
        currentTarget: { value: host },
        target: { value: host },
      });
      const preventDefault = vi.spyOn(event, 'preventDefault');
      const stopPropagation = vi.spyOn(event, 'stopPropagation');

      fixture.componentRef.setInput('config', {
        zFlow: { cardHeight: 30, defaultCardSize: 'm' },
      });
      component.editMode.set(true);
      (
        component as unknown as {
          getZFlowEngine: () => ZflowGridStackEngine;
        }
      ).getZFlowEngine = () => engine;

      component.onCardKeydown(event, 'card-1');
      await new Promise<void>((resolve) => {
        queueMicrotask(resolve);
      });

      expect(preventDefault).toHaveBeenCalledOnce();
      expect(stopPropagation).toHaveBeenCalledOnce();
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    });
  });

  describe('engine profile gating', () => {
    it('resolves to the zFlow profile when config().zFlow is set', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'T',
        zFlow: { cardHeight: 30, defaultCardSize: 'm' },
      });
      fixture.detectChanges();

      const profile = component['engineProfile']();
      expect(profile.engineClass).toBe(ZflowGridStackEngine);
      expect(profile.fixedCardHeight).toBe(true);
      expect(profile.columnMax).toBe(20);
      expect(profile.sectionColumns).toEqual([1, 2, 3, 3]);
    });

    it('resolves to the default profile when config().zFlow is absent', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', { title: 'T' });
      fixture.detectChanges();

      const profile = component['engineProfile']();
      expect(profile.engineClass).toBeUndefined();
      expect(profile.fixedCardHeight).toBe(false);
      expect(profile.columnMax).toBeUndefined();
      expect(profile.sectionColumns).toEqual([1, 8, 12, 14]);
    });

    it('gridStackEngine() returns ZflowGridStackEngine under zFlow', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'T',
        zFlow: { cardHeight: 30, defaultCardSize: 'm' },
      });
      fixture.detectChanges();

      expect(component['gridStackEngine']()).toBe(ZflowGridStackEngine);
    });

    it('gridStackEngine() returns undefined by default', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', { title: 'T' });
      fixture.detectChanges();

      expect(component['gridStackEngine']()).toBeUndefined();
    });

    it('gridBreakpoints() are [20,16,12,12,8,4] widest first with a 20-column max under zFlow', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'T',
        zFlow: { cardHeight: 30, defaultCardSize: 'm' },
      });
      fixture.detectChanges();

      expect(component['gridBreakpoints']().map((bp) => [bp.w, bp.c])).toEqual([
        [1919, 20],
        [1679, 16],
        [1439, 12],
        [1279, 12],
        [1023, 8],
        [599, 4],
      ]);
      expect(component['gridOptions']().columnOpts?.columnMax).toBe(20);
      expect(component['gridOptions']().columnOpts?.breakpointForWindow).toBe(
        true,
      );
    });

    it('gridBreakpoints() column counts are [14,12,8,1] by default', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', { title: 'T' });
      fixture.detectChanges();

      expect(component['gridBreakpoints']().map((bp) => bp.c)).toEqual([
        14, 12, 8, 1,
      ]);
      expect(component['gridOptions']().columnOpts?.breakpointForWindow).toBe(
        true,
      );
    });

    it('columnVars() reflects the zFlow column layout', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'T',
        zFlow: { cardHeight: 30, defaultCardSize: 'm' },
      });
      fixture.detectChanges();

      expect(component['columnVars']()).toEqual({
        '--dashboard-cols-sm': 1,
        '--dashboard-cols-md': 2,
        '--dashboard-cols-lg': 3,
        '--dashboard-cols-xl': 3,
      });
    });

    it('columnVars() reflects 14-column layout by default', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', { title: 'T' });
      fixture.detectChanges();

      expect(component['columnVars']()).toEqual({
        '--dashboard-cols-sm': 1,
        '--dashboard-cols-md': 8,
        '--dashboard-cols-lg': 12,
        '--dashboard-cols-xl': 14,
      });
    });

    it('looseCards() overrides h/maxH/minH to 1 for loose cards under zFlow', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'T',
        zFlow: { cardHeight: 30, defaultCardSize: 'm' },
      });
      setCardsWithCatalogue(fixture, [
        { id: 'loose-1', component: 'mfp-a', h: 50, maxH: 55 },
        { id: 'loose-2', component: 'mfp-b', h: 20 },
      ]);
      fixture.detectChanges();

      const loose = component['looseCards']();
      expect(loose).toHaveLength(2);
      expect(loose[0]).toMatchObject({ id: 'loose-1', h: 1, maxH: 1, minH: 1 });
      expect(loose[1]).toMatchObject({ id: 'loose-2', h: 1, maxH: 1, minH: 1 });
    });

    it('gridOptions() cellHeight equals cardHeight * CELL_HEIGHT under zFlow', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'T',
        zFlow: { cardHeight: 30, defaultCardSize: 'm' },
      });
      fixture.detectChanges();

      expect(component['gridOptions']().cellHeight).toBe(300);
    });

    it('marks the grid as a z-flow grid and drops the GridStack item top margin under zFlow', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'T',
        zFlow: { cardHeight: 30, defaultCardSize: 'm' },
      });
      fixture.detectChanges();

      expect(component['gridOptions']().marginTop).toBe(0);
      expect(
        root(fixture)
          .querySelector('gridstack')
          ?.classList.contains('mfp-dashboard__grid--zflow'),
      ).toBe(true);
    });

    it('keeps the GridStack item top margin and the plain grid by default', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', { title: 'T' });
      fixture.detectChanges();

      expect(component['gridOptions']().marginTop).toBeUndefined();
      expect(
        root(fixture)
          .querySelector('gridstack')
          ?.classList.contains('mfp-dashboard__grid--zflow'),
      ).toBe(false);
    });

    it('looseCards() passes loose cards through unchanged by default', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', { title: 'T' });
      setCardsWithCatalogue(fixture, [
        { id: 'loose-1', component: 'mfp-a', h: 50, maxH: 55 },
      ]);
      fixture.detectChanges();

      const loose = component['looseCards']();
      expect(loose[0]).toMatchObject({ id: 'loose-1', h: 50, maxH: 55 });
    });

    it('looseCards() drops h auto so a loose card takes the default height', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', { title: 'T' });
      setCardsWithCatalogue(fixture, [
        { id: 'loose-1', component: 'mfp-a', h: 'auto', maxH: 55 },
      ]);
      fixture.detectChanges();

      const [card] = component['looseCards']();
      expect(card).toMatchObject({ id: 'loose-1', maxH: 55 });
      expect(card).not.toHaveProperty('h');
    });

    it('looseCards() does NOT height-override section cards under zFlow', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'T',
        zFlow: { cardHeight: 30, defaultCardSize: 'm' },
      });
      setCardsWithCatalogue(fixture, [
        {
          id: 'section-card',
          component: 'mfp-a',
          sectionId: 'alpha',
          h: 20,
          maxH: 25,
        },
        { id: 'loose-card', component: 'mfp-b', h: 20 },
      ]);
      fixture.detectChanges();

      // looseCards() only contains cards without a sectionId
      const loose = component['looseCards']();
      expect(loose.map((c) => c.id)).not.toContain('section-card');
      expect(loose.find((c) => c.id === 'loose-card')).toMatchObject({
        h: 1,
        maxH: 1,
      });
    });

    it('looseCards() resolves size from defaultCardSize and derives w from the page columns under zFlow', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'T',
        zFlow: { cardHeight: 30, defaultCardSize: 'm' },
      });
      setCardsWithCatalogue(fixture, [
        { id: 'default', component: 'mfp-a', w: 2, minW: 1, maxW: 3 },
        { id: 'small', component: 'mfp-b', size: 's' },
        { id: 'wide', component: 'mfp-c', size: 'xl' },
      ]);
      component['zFlowColumns'].set(16);
      fixture.detectChanges();

      const loose = component['looseCards']();
      expect(loose.map(({ id, size, w }) => ({ id, size, w }))).toEqual([
        { id: 'default', size: 'm', w: 6 },
        { id: 'small', size: 's', w: 4 },
        { id: 'wide', size: 'xl', w: 12 },
      ]);
      expect(loose[0]).not.toHaveProperty('minW');
      expect(loose[0]).not.toHaveProperty('maxW');
    });

    it('looseCards() omits w until the engine reports its columns', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'T',
        zFlow: { cardHeight: 30, defaultCardSize: 's' },
      });
      setCardsWithCatalogue(fixture, [{ id: 'c1', component: 'mfp-a', w: 2 }]);
      fixture.detectChanges();

      const [card] = component['looseCards']();
      expect(card).toMatchObject({ id: 'c1', size: 's' });
      expect(card).not.toHaveProperty('w');
    });

    it('looseCards() recomputes w when the page columns change', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'T',
        zFlow: { cardHeight: 30, defaultCardSize: 'm' },
      });
      setCardsWithCatalogue(fixture, [{ id: 'c1', component: 'mfp-a' }]);
      component['zFlowColumns'].set(12);
      fixture.detectChanges();
      expect(component['looseCards']()[0].w).toBe(8);

      component['zFlowColumns'].set(8);
      expect(component['looseCards']()[0].w).toBe(6);
    });
  });

  describe('zFlow card sizes', () => {
    function zFlowSetup(defaultCardSize: CardSize = 'm') {
      const { fixture, component } = setup();
      const engine = new ZflowGridStackEngine({ column: 16, nodes: [] });
      fixture.componentRef.setInput('config', {
        title: 'T',
        zFlow: { cardHeight: 30, defaultCardSize },
      });
      (component as unknown as { gridStack: () => unknown }).gridStack =
        () => ({
          grid: { engine },
          gridstackItems: {
            toArray: () => engine.nodes.map((options) => ({ options })),
          },
        });
      return { fixture, component, engine };
    }

    it('tracks the engine column count and exposes the page size', () => {
      const { fixture, component, engine } = zFlowSetup();
      component['connectZFlowEngine']();
      fixture.detectChanges();

      expect(component['pageSize']()).toBe('xl');
      expect(
        root(fixture)
          .querySelector('[data-testid="dashboard"]')
          ?.getAttribute('data-page-size'),
      ).toBe('xl');

      engine.column = 8;
      engine.columnChanged(16, 8);
      fixture.detectChanges();

      expect(component['pageSize']()).toBe('m');
      expect(
        root(fixture)
          .querySelector('[data-testid="dashboard"]')
          ?.getAttribute('data-page-size'),
      ).toBe('m');
      expect(
        root(fixture)
          .querySelector('[data-testid="dashboard"]')
          ?.getAttribute('data-page-columns'),
      ).toBe('8');
    });

    it.each([
      [12, 1100, 'ml'],
      [12, 1300, 'l'],
      [20, 1800, 'xxl'],
      [20, 2000, 'xxxl'],
    ])(
      'tells apart page sizes that share %i columns by the %i px viewport width',
      (columns, width, pageSize) => {
        const { fixture, component, engine } = zFlowSetup();
        component['connectZFlowEngine']();
        component['viewportWidth'].set(width);
        engine.column = columns;
        engine.columnChanged(16, columns);
        fixture.detectChanges();

        const dashboard = root(fixture).querySelector(
          '[data-testid="dashboard"]',
        );
        expect(dashboard?.getAttribute('data-page-size')).toBe(pageSize);
        expect(dashboard?.getAttribute('data-page-columns')).toBe(
          String(columns),
        );
      },
    );

    it('re-reads the viewport width when the dashboard is resized without a column change', () => {
      const observed: {
        target: Element;
        callback: ResizeObserverCallback;
      }[] = [];
      const original = globalThis.ResizeObserver;
      const noop = (): void => undefined;
      globalThis.ResizeObserver = class {
        constructor(private readonly callback: ResizeObserverCallback) {}
        observe = (target: Element): void => {
          observed.push({ target, callback: this.callback });
        };
        unobserve = noop;
        disconnect = noop;
      } as unknown as typeof ResizeObserver;
      const innerWidth = vi
        .spyOn(window, 'innerWidth', 'get')
        .mockReturnValue(1100);

      try {
        const { fixture, component, engine } = zFlowSetup();
        fixture.detectChanges();
        engine.column = 12;
        engine.columnChanged(16, 12);
        fixture.detectChanges();
        expect(component['pageSize']()).toBe('ml');

        innerWidth.mockReturnValue(1300);
        observed
          .filter(({ target }) => target === fixture.nativeElement)
          .forEach(({ callback }) => {
            callback([], {} as ResizeObserver);
          });
        fixture.detectChanges();

        expect(component['pageSize']()).toBe('l');
        expect(
          root(fixture)
            .querySelector('[data-testid="dashboard"]')
            ?.getAttribute('data-page-size'),
        ).toBe('l');
      } finally {
        innerWidth.mockRestore();
        globalThis.ResizeObserver = original;
      }
    });

    it('has no page size outside zFlow', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'T' });
      fixture.detectChanges();

      expect(component['pageSize']()).toBeNull();
      expect(
        root(fixture)
          .querySelector('[data-testid="dashboard"]')
          ?.hasAttribute('data-page-size'),
      ).toBe(false);
      expect(
        root(fixture)
          .querySelector('[data-testid="dashboard"]')
          ?.hasAttribute('data-page-columns'),
      ).toBe(false);
    });

    it('exposes the resolved card size on each loose grid item', () => {
      const { fixture } = zFlowSetup('s');
      setCardsWithCatalogue(fixture, [
        { id: 'c1', component: 'mfp-a' },
        { id: 'c2', component: 'mfp-b', size: 'xl' },
      ]);
      fixture.detectChanges();

      const sizes = Array.from(
        root(fixture).querySelectorAll('[data-card-size]'),
      ).map((el) => el.getAttribute('data-card-size'));
      expect(sizes).toEqual(['s', 'xl']);
    });

    it('exposes the column span of each loose grid item', () => {
      const { fixture, engine } = zFlowSetup('s');
      setCardsWithCatalogue(fixture, [
        { id: 'c1', component: 'mfp-a' },
        { id: 'c2', component: 'mfp-b', size: 'm' },
        { id: 'c3', component: 'mfp-c', size: 'l' },
        { id: 'c4', component: 'mfp-d', size: 'xl' },
        { id: 'c5', component: 'mfp-e', size: 'xxl' },
      ]);
      fixture.detectChanges();
      engine.column = 20;
      engine.columnChanged(16, 20);
      fixture.detectChanges();

      const spans = Array.from(
        root(fixture).querySelectorAll('[data-card-columns]'),
      ).map((el) => el.getAttribute('data-card-columns'));
      expect(spans).toEqual(['4', '6', '10', '12', '20']);
    });

    it('does not expose card sizes outside zFlow', () => {
      const { fixture } = setup();
      fixture.componentRef.setInput('config', { title: 'T' });
      setCardsWithCatalogue(fixture, [
        { id: 'c1', component: 'mfp-a', size: 'xl' },
      ]);
      fixture.detectChanges();

      expect(root(fixture).querySelector('[data-card-size]')).toBeNull();
      expect(root(fixture).querySelector('[data-card-columns]')).toBeNull();
    });

    it('gives added loose cards without a size the defaultCardSize', () => {
      const { component } = zFlowSetup('s');

      component.onCardsEdited({
        added: [
          { id: 'plain', component: 'mfp-a' },
          { id: 'sized', component: 'mfp-b', size: 'xl' },
          { id: 'in-section', component: 'mfp-c', sectionId: 'alpha' },
        ],
        removed: [],
      });

      expect(component.cards()).toEqual([
        { id: 'plain', component: 'mfp-a', size: 's' },
        { id: 'sized', component: 'mfp-b', size: 'xl' },
        { id: 'in-section', component: 'mfp-c', sectionId: 'alpha' },
      ]);
    });

    it('writes the size a card snapped to back into the card config', () => {
      const { component, engine } = zFlowSetup('m');
      component.cards.set([
        { id: 'c1', component: 'mfp-a' },
        { id: 'c2', component: 'mfp-b', size: 's' },
      ]);
      engine.nodes = [
        { id: 'c1', x: 0, y: 0, w: 12, h: 30, size: 'xl' },
        { id: 'c2', x: 12, y: 0, w: 4, h: 30, size: 's' },
      ] as ZFlowGridStackNode[];

      component.onGridChange();

      expect(component.cards()).toEqual([
        { id: 'c1', component: 'mfp-a', size: 'xl' },
        { id: 'c2', component: 'mfp-b', size: 's' },
      ]);
    });

    it('leaves the cards untouched when no card changed size', () => {
      const { component, engine } = zFlowSetup('m');
      const cards: CardConfig[] = [{ id: 'c1', component: 'mfp-a' }];
      component.cards.set(cards);
      engine.nodes = [
        { id: 'c1', x: 0, y: 0, w: 8, h: 30, size: 'm' },
      ] as ZFlowGridStackNode[];

      component.onGridChange();

      expect(component.cards()).toBe(cards);
    });

    it('saves the size of every loose card', () => {
      const { fixture, component, engine } = zFlowSetup('m');
      setCardsWithCatalogue(fixture, [{ id: 'c1', component: 'mfp-a' }]);
      fixture.detectChanges();
      component.enterEditMode();
      engine.nodes = [
        { id: 'c1', x: 0, y: 0, w: 8, h: 30, size: 'm' },
      ] as ZFlowGridStackNode[];
      const saved = vi.fn();
      component.saved.subscribe(saved);

      component.saveEdit();

      expect(saved).toHaveBeenCalledWith({
        sections: [],
        cards: [
          {
            id: 'c1',
            component: 'mfp-a',
            x: 0,
            y: 0,
            w: 8,
            h: 30,
            size: 'm',
          },
        ],
      });
    });
  });

  describe('localization (i18n)', () => {
    it('renders English chrome by default', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'Operations',
        editable: true,
      });
      fixture.detectChanges();

      component.enterEditMode();
      fixture.detectChanges();

      const buttons = Array.from(
        root(fixture).querySelectorAll('.mfp-dashboard__edit-bar ui5-button'),
      ) as HTMLElement[];
      const labels = buttons.map((b) => b.textContent?.trim());
      expect(labels).toContain('Save');
      expect(labels).toContain('Cancel');
    });

    it('renders client-supplied chrome translations from the i18n input', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'Operations',
        editable: true,
      });
      fixture.componentRef.setInput('i18n', {
        save: 'Speichern',
        cancel: 'Abbrechen',
      });
      fixture.detectChanges();

      component.enterEditMode();
      fixture.detectChanges();

      const buttons = Array.from(
        root(fixture).querySelectorAll('.mfp-dashboard__edit-bar ui5-button'),
      ) as HTMLElement[];
      const labels = buttons.map((b) => b.textContent?.trim());
      expect(labels).toContain('Speichern');
      expect(labels).toContain('Abbrechen');
    });

    it('falls back to English for keys omitted from the i18n input', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', {
        title: 'Operations',
        editable: true,
      });
      fixture.componentRef.setInput('i18n', {
        save: 'Speichern',
      });
      fixture.detectChanges();

      component.enterEditMode();
      fixture.detectChanges();

      const buttons = Array.from(
        root(fixture).querySelectorAll('.mfp-dashboard__edit-bar ui5-button'),
      ) as HTMLElement[];
      const labels = buttons.map((b) => b.textContent?.trim());
      expect(labels).toContain('Speichern');
      expect(labels).toContain('Cancel');
    });
  });

  describe('compact toolbar menu button', () => {
    const menuBtn = (fixture: Fixture) =>
      root(fixture).querySelector('[data-testid="dashboard-toolbar-menu-btn"]');

    it('does not render the menu button when compact with no editable and no custom actions', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'T' });
      fixture.detectChanges();

      component.compactToolbar.set(true);
      fixture.detectChanges();

      expect(menuBtn(fixture)).toBeNull();
    });

    it('renders the menu button when compact and the dashboard is editable', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'T', editable: true });
      fixture.detectChanges();

      component.compactToolbar.set(true);
      fixture.detectChanges();

      expect(menuBtn(fixture)).not.toBeNull();
    });

    it('renders the menu button when compact and custom actions are provided', () => {
      const { fixture, component } = setup();
      fixture.componentRef.setInput('config', { title: 'T' });
      fixture.componentRef.setInput('customActions', [
        { action: 'a', text: 'A' },
      ]);
      fixture.detectChanges();

      component.compactToolbar.set(true);
      fixture.detectChanges();

      expect(menuBtn(fixture)).not.toBeNull();
    });
  });

  describe('web-component first render (before inputs are assigned)', () => {
    it('renders without emitting NG0950 when config is not yet set', () => {
      const errorSpy = vi.spyOn(console, 'error');
      const { fixture, component } = setup();

      expect(() => {
        fixture.detectChanges();
      }).not.toThrow();

      const ng0950 = errorSpy.mock.calls
        .flat()
        .some((arg) => String(arg).includes('NG0950'));
      expect(ng0950).toBe(false);
      expect(component.config()).toEqual({});
    });

    it('recovers and reflects config once it is assigned', () => {
      const { fixture, component } = setup();
      fixture.detectChanges();

      fixture.componentRef.setInput('config', { editable: true });
      fixture.detectChanges();

      expect(component.config().editable).toBe(true);
    });
  });

  describe('initial loading', () => {
    // The dashboard's job is to bind `active` correctly; the rendering belongs
    // to `ui5-busy-indicator`. Read the wrapper component's input signal rather
    // than the upgraded custom element's properties, so these assertions pin
    // our binding and not UI5's forwarding effects.
    function busy(fixture: Fixture): BusyIndicator {
      return fixture.debugElement.query(By.directive(BusyIndicator))
        .componentInstance as BusyIndicator;
    }

    function busyElement(fixture: Fixture): HTMLElement | null {
      return root(fixture).querySelector<HTMLElement>(
        '[data-testid="dashboard-busy"]',
      );
    }

    function bodyIsReserved(fixture: Fixture): boolean {
      return !!root(fixture)
        .querySelector('.mfp-dashboard__busy-content')
        ?.classList.contains('mfp-dashboard__busy-content--busy');
    }

    function emptyState(fixture: Fixture): Element | null {
      return root(fixture).querySelector(
        '[data-testid="dashboard-empty-state"]',
      );
    }

    it('wraps the whole dashboard body in an inactive busy indicator by default', () => {
      const { fixture } = setup();
      fixture.detectChanges();

      expect(busy(fixture).active()).toBe(false);

      // Topbar, sections and the grid all sit inside the indicator, so the
      // overlay covers the whole page rather than just the card area.
      const el = busyElement(fixture);
      expect(el).not.toBeNull();
      expect(
        el?.querySelector('[data-testid="dashboard-title"]'),
      ).not.toBeNull();
      expect(
        el?.querySelector('[data-testid="dashboard-grid"]'),
      ).not.toBeNull();
    });

    it('slots the body as a single element, because UI5 lays the default slot out as a flex row', () => {
      const { fixture } = setup();
      fixture.detectChanges();

      // More than one slotted child would become more than one flex item and
      // lay the dashboard out side by side instead of stacked.
      expect(busyElement(fixture)?.children.length).toBe(1);
      expect(busyElement(fixture)?.firstElementChild?.className).toContain(
        'mfp-dashboard__busy-content',
      );
    });

    it('suppresses the empty state immediately, so a pending home never claims to be empty', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', { editable: true });
      fixture.componentRef.setInput('loading', true);
      fixture.detectChanges();

      // Immediately — not after `loadingDelay`. The wrong message must never
      // be on screen, however briefly.
      expect(emptyState(fixture)).toBeNull();

      fixture.componentRef.setInput('loading', false);
      fixture.detectChanges();
      expect(emptyState(fixture)).not.toBeNull();
    });

    it('keeps the empty state hidden when a finished load produced cards', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', { editable: true });
      fixture.componentRef.setInput('loading', true);
      fixture.detectChanges();

      setCardsWithCatalogue(fixture, [{ id: 'card-1', component: 'mfp-a' }]);
      fixture.componentRef.setInput('loading', false);
      fixture.detectChanges();

      expect(emptyState(fixture)).toBeNull();
      expect(busy(fixture).active()).toBe(false);
    });

    it('coerces the attribute forms web-component consumers can set', () => {
      const { fixture, component } = setup();

      // `<mfp-wc-dashboard loading loading-delay="500">` arrives as strings.
      fixture.componentRef.setInput('loading', '');
      fixture.componentRef.setInput('loadingDelay', '500');
      fixture.detectChanges();

      expect(component.loading()).toBe(true);
      expect(component.loadingDelay()).toBe(500);
    });

    describe('grace period', () => {
      beforeEach(() => {
        vi.useFakeTimers();
      });

      afterEach(() => {
        vi.useRealTimers();
      });

      it('holds the spinner back for the first second of a load', () => {
        const { fixture } = setup();

        fixture.componentRef.setInput('loading', true);
        fixture.detectChanges();

        vi.advanceTimersByTime(999);
        fixture.detectChanges();
        expect(busy(fixture).active()).toBe(false);
        // Nothing about the page has changed yet — not even reserved height.
        expect(bodyIsReserved(fixture)).toBe(false);

        vi.advanceTimersByTime(1);
        fixture.detectChanges();
        expect(busy(fixture).active()).toBe(true);
        expect(bodyIsReserved(fixture)).toBe(true);
      });

      it('never shows a spinner for a load that finishes inside the grace period', () => {
        const { fixture } = setup();

        fixture.componentRef.setInput('loading', true);
        fixture.detectChanges();

        vi.advanceTimersByTime(200);
        fixture.componentRef.setInput('loading', false);
        fixture.detectChanges();

        // The pending timer is cancelled, not merely ignored: running the clock
        // past the original deadline must not resurrect the spinner.
        vi.advanceTimersByTime(5000);
        fixture.detectChanges();
        expect(busy(fixture).active()).toBe(false);
      });

      it('keeps the spinner up for as long as the load runs — the delay is not a display time or a timeout', () => {
        const { fixture } = setup();

        fixture.componentRef.setInput('loading', true);
        fixture.detectChanges();

        vi.advanceTimersByTime(30_000);
        fixture.detectChanges();
        expect(busy(fixture).active()).toBe(true);

        // ...and it clears the moment the load does, with no minimum display
        // time holding it on screen.
        fixture.componentRef.setInput('loading', false);
        fixture.detectChanges();
        expect(busy(fixture).active()).toBe(false);
        expect(bodyIsReserved(fixture)).toBe(false);
      });

      it('honours a custom loadingDelay', () => {
        const { fixture } = setup();

        fixture.componentRef.setInput('loadingDelay', 250);
        fixture.componentRef.setInput('loading', true);
        fixture.detectChanges();

        vi.advanceTimersByTime(249);
        fixture.detectChanges();
        expect(busy(fixture).active()).toBe(false);

        vi.advanceTimersByTime(1);
        fixture.detectChanges();
        expect(busy(fixture).active()).toBe(true);
      });

      it('shows the spinner synchronously when the delay is zero or negative', () => {
        const { fixture } = setup();

        fixture.componentRef.setInput('loadingDelay', 0);
        fixture.componentRef.setInput('loading', true);
        fixture.detectChanges();
        expect(busy(fixture).active()).toBe(true);

        fixture.componentRef.setInput('loadingDelay', -1);
        fixture.componentRef.setInput('loading', false);
        fixture.detectChanges();
        fixture.componentRef.setInput('loading', true);
        fixture.detectChanges();
        expect(busy(fixture).active()).toBe(true);
      });

      it('cancels the pending grace period when the dashboard is destroyed mid-load', () => {
        const { fixture } = setup();

        fixture.componentRef.setInput('loading', true);
        fixture.detectChanges();
        const pending = vi.getTimerCount();

        fixture.destroy();

        // The effect's cleanup is tied to the component, so the queued deadline
        // is dropped rather than firing into a torn-down view.
        expect(vi.getTimerCount()).toBeLessThan(pending);
      });

      it('delegates no timing to UI5, so the two delays cannot compound', () => {
        const { fixture } = setup();

        fixture.componentRef.setInput('loading', true);
        fixture.detectChanges();

        // `ui5-busy-indicator` has a 1000 ms `delay` of its own. The dashboard
        // owns the grace period, so the indicator must be told not to add a
        // second one on top.
        expect(busy(fixture).delay()).toBe(0);
      });
    });

    it('has no automatically-detectable accessibility violations while loading', async () => {
      const { fixture } = setup();
      fixture.componentRef.setInput('config', { title: 'Operations' });
      fixture.componentRef.setInput('loadingDelay', 0);
      fixture.componentRef.setInput('loading', true);
      fixture.detectChanges();

      const results = await axe(fixture.nativeElement, {
        rules: { 'heading-order': { enabled: false } },
      });

      expect(results).toHaveNoViolations();
    });
  });

  describe('empty state', () => {
    it.each([
      {
        name: 'EmptyState',
        story: EmptyState,
        template: '<span>Story content</span>',
      },
      {
        name: 'EmptyStateWithSections',
        story: EmptyStateWithSections,
        template: undefined,
      },
    ])(
      '$name story wraps rendered or projected content',
      ({ story, template }) => {
        const decorator = Array.isArray(story.decorators)
          ? story.decorators[0]
          : story.decorators;
        if (!decorator)
          throw new Error('Empty-state story decorator is missing');
        const result = decorator(
          () => ({ template }),
          {} as Parameters<typeof decorator>[1],
        );
        TestBed.overrideComponent(EmptyStateStoryHost, {
          set: { template: result.template ?? '' },
        });
        const content = document.createElement('span');
        content.textContent = 'Story content';
        const component = createComponent(EmptyStateStoryHost, {
          environmentInjector: TestBed.inject(EnvironmentInjector),
          projectableNodes: [[content]],
        });

        try {
          component.changeDetectorRef.detectChanges();
          const wrapper: HTMLElement =
            component.location.nativeElement.firstElementChild;
          expect(wrapper.children).toHaveLength(1);
          expect(wrapper.firstElementChild?.textContent).toBe('Story content');
        } finally {
          component.destroy();
        }
      },
    );

    function emptyState(fixture: Fixture): Element | null {
      return root(fixture).querySelector(
        '[data-testid="dashboard-empty-state"]',
      );
    }

    function editButton(fixture: Fixture): Element | null {
      return root(fixture).querySelector(
        '[data-testid="dashboard-empty-state-edit-btn"]',
      );
    }

    it('renders the illustration, texts and Edit Home button when there are no sections and no cards', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', { editable: true });
      fixture.detectChanges();

      expect(emptyState(fixture)).not.toBeNull();
      expect(
        root(fixture).querySelector(
          '[data-testid="dashboard-empty-state-illustration"]',
        ),
      ).not.toBeNull();
      expect(emptyState(fixture)?.textContent).toContain(
        EN_DEFAULTS.emptyStateTitle,
      );
      expect(emptyState(fixture)?.textContent).toContain(
        EN_DEFAULTS.emptyStateDescription,
      );
      expect(editButton(fixture)?.textContent).toContain(
        EN_DEFAULTS.editHomeButton,
      );
    });

    it('exposes the illustration to assistive technology as a labelled image', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', { editable: true });
      fixture.detectChanges();

      const illustration = root(fixture).querySelector(
        '[data-testid="dashboard-empty-state-illustration"]',
      );
      expect(illustration?.getAttribute('role')).toBe('img');
      expect(illustration?.getAttribute('aria-label')).toBe(
        EN_DEFAULTS.emptyStateIllustration,
      );
    });

    it('hides the empty state as soon as a loose card exists', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', { editable: true });
      fixture.detectChanges();
      expect(emptyState(fixture)).not.toBeNull();

      setCardsWithCatalogue(fixture, [{ id: 'card-1', component: 'mfp-a' }]);
      fixture.detectChanges();
      expect(emptyState(fixture)).toBeNull();
    });

    it('shows the empty state only when no catalogue card is selected, including section cards', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', { editable: true });
      fixture.componentRef.setInput('availableCards', [
        { id: 'loose-1', component: 'mfp-c' },
      ]);
      component.sections.set([
        { id: 'recent', title: 'Recently accessed services' },
      ]);
      component.cards.set([
        { id: 'ras-1', component: 'mfp-a', sectionId: 'recent' },
        { id: 'ras-2', component: 'mfp-b', sectionId: 'recent' },
      ]);
      fixture.detectChanges();

      expect(
        root(fixture).querySelector('[data-testid="dashboard-section-recent"]'),
      ).not.toBeNull();
      expect(emptyState(fixture)).not.toBeNull();

      component.cards.update((cards) => [
        ...cards,
        { id: 'loose-1', component: 'mfp-c', sectionId: 'recent' },
      ]);
      fixture.detectChanges();
      expect(component['looseCards']()).toEqual([]);
      expect(emptyState(fixture)).toBeNull();

      component.onCardsEdited({ added: [], removed: ['loose-1'] });
      fixture.detectChanges();
      expect(emptyState(fixture)).not.toBeNull();
    });

    it('enters edit mode and opens the Edit Cards dialog from the Edit Home button', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', { editable: true });
      fixture.detectChanges();

      editButton(fixture)?.dispatchEvent(new MouseEvent('click'));
      fixture.detectChanges();

      expect(component.editMode()).toBe(true);
      expect(component.cardDialogOpen()).toBe(true);
    });

    it('keeps the empty state but drops its Edit Home button in edit mode', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('config', { editable: true });
      fixture.detectChanges();

      component.enterEditMode();
      fixture.detectChanges();

      expect(emptyState(fixture)).not.toBeNull();
      expect(editButton(fixture)).toBeNull();
    });

    it('hides the empty state entirely when the dashboard is not editable, because a read-only home offers nothing to add', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', { editable: false });
      fixture.detectChanges();

      expect(emptyState(fixture)).toBeNull();
      expect(editButton(fixture)).toBeNull();
    });

    it('keeps the empty state hidden on a populated, non-editable dashboard', () => {
      const { fixture } = setup();

      fixture.componentRef.setInput('config', { editable: false });
      setCardsWithCatalogue(fixture, [{ id: 'card-1', component: 'mfp-a' }]);
      fixture.detectChanges();

      expect(emptyState(fixture)).toBeNull();
      expect(editButton(fixture)).toBeNull();
    });
  });

  describe('merge with availableCards', () => {
    const catalogueEntry: CardConfig = {
      id: 'orders',
      label: 'Orders',
      component: 'mfp-orders',
      w: 4,
      h: 40,
      minW: 2,
      maxW: 6,
      componentInputs: { region: 'EU' },
      componentTemplate: { actions: [{ key: 'export', text: 'Export' }] },
    };

    it('takes x, y, w, h and size from the saved loose card and everything else from the catalogue entry with the same id', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('availableCards', [catalogueEntry]);
      component.cards.set([
        {
          id: 'orders',
          label: 'Bestellungen',
          component: 'mfp-old-orders',
          x: 1,
          y: 2,
          w: 3,
          h: 30,
          size: 'xl',
          componentInputs: { region: 'US' },
        },
      ]);

      expect(component['looseCards']()).toEqual([
        {
          ...catalogueEntry,
          x: 1,
          y: 2,
          w: 3,
          h: 30,
          size: 'xl',
        },
      ]);
    });

    it('falls back to the catalogue entry for layout fields the saved card omits', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('availableCards', [catalogueEntry]);
      component.cards.set([{ id: 'orders', component: 'mfp-orders' }]);

      expect(component['looseCards']()[0]).toMatchObject({ w: 4, h: 40 });
    });

    it('adds no layout keys that neither the card nor its catalogue entry sets', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('availableCards', [
        { id: 'orders', component: 'mfp-orders', sectionId: 'alpha' },
      ]);
      component.cards.set([{ id: 'orders', component: 'mfp-orders' }]);

      expect(Object.keys(component['looseCards']()[0]).sort()).toEqual([
        'component',
        'id',
      ]);
    });

    it('drops a loose card whose id is not in availableCards', () => {
      const { fixture, component } = setup();

      fixture.componentRef.setInput('availableCards', [catalogueEntry]);
      component.cards.set([
        { id: 'orders', component: 'mfp-orders' },
        { id: 'retired', component: 'mfp-retired' },
      ]);
      fixture.detectChanges();

      expect(component['looseCards']().map((card) => card.id)).toEqual([
        'orders',
      ]);
      expect(root(fixture).querySelectorAll('gridstack-item')).toHaveLength(1);
    });

    it('drops every loose card when availableCards is empty', () => {
      const { fixture, component } = setup();

      component.cards.set([{ id: 'orders', component: 'mfp-orders' }]);
      fixture.detectChanges();

      expect(component['looseCards']()).toEqual([]);
      expect(root(fixture).querySelector('gridstack-item')).toBeNull();
    });

    it('keeps section cards as passed, whether or not the catalogue has an entry with the same id', () => {
      const { fixture, component } = setup();
      const sectionCards: CardConfig[] = [
        {
          id: 'orders',
          label: 'Section orders',
          component: 'mfp-section-orders',
          sectionId: 'alpha',
        },
        { id: 'tile', component: 'mfp-tile', sectionId: 'alpha' },
      ];

      fixture.componentRef.setInput('availableCards', [catalogueEntry]);
      component.sections.set([{ id: 'alpha', title: 'Alpha' }]);
      component.cards.set(sectionCards);

      expect(component['sectionCards']()('alpha')).toEqual(sectionCards);
    });

    it('emits the merged cards without the dropped ones on save', () => {
      const { fixture, component } = setup();
      const emitted: { sections: SectionConfig[]; cards: CardConfig[] }[] = [];

      fixture.componentRef.setInput('availableCards', [catalogueEntry]);
      component.cards.set([
        { id: 'orders', label: 'Stale', component: 'mfp-orders' },
        { id: 'retired', component: 'mfp-retired' },
        { id: 'tile', component: 'mfp-tile', sectionId: 'alpha' },
      ]);
      component.saved.subscribe((value) => emitted.push(value));
      component.enterEditMode();

      component.saveEdit();

      expect(emitted[0]?.cards).toEqual([
        { ...catalogueEntry, x: undefined, y: undefined },
        { id: 'tile', component: 'mfp-tile', sectionId: 'alpha' },
      ]);
      expect(component.cards()).toEqual(emitted[0]?.cards);
    });
  });

  describe('cardAction', () => {
    it('emits the card id and action key when a loose card reports an action', () => {
      const { fixture, component } = setup();
      const emitted: { cardId: string; key: string }[] = [];

      setCardsWithCatalogue(fixture, [
        { id: 'orders', component: 'mfp-orders' },
      ]);
      component.cardAction.subscribe((value) => emitted.push(value));
      fixture.detectChanges();

      fixture.debugElement
        .query(By.directive(DashboardCard))
        .componentInstance.cardAction.emit('export');

      expect(emitted).toEqual([{ cardId: 'orders', key: 'export' }]);
    });

    it('emits the card id and action key when a section card reports an action', () => {
      const { fixture, component } = setup();
      const emitted: { cardId: string; key: string }[] = [];

      component.sections.set([{ id: 'alpha', title: 'Alpha' }]);
      component.cards.set([
        { id: 'tile', component: 'mfp-tile', sectionId: 'alpha' },
      ]);
      component.cardAction.subscribe((value) => emitted.push(value));
      fixture.detectChanges();

      fixture.debugElement
        .query(By.directive(DashboardCard))
        .componentInstance.cardAction.emit('open');

      expect(emitted).toEqual([{ cardId: 'tile', key: 'open' }]);
    });
  });

  it('has no automatically-detectable accessibility violations', async () => {
    const { fixture } = setup();
    fixture.componentRef.setInput('config', { title: 'Operations' });
    fixture.detectChanges();

    // `ui5-title` renders an `<h5>` inside its shadow DOM; axe evaluates those
    // vendored headings and reports `heading-order` for level jumps in UI5's
    // own markup, which this component does not control. Disable that rule; all
    // rules that apply to our authored markup remain enabled.
    const results = await axe(fixture.nativeElement, {
      rules: { 'heading-order': { enabled: false } },
    });

    expect(results).toHaveNoViolations();
  });
});
