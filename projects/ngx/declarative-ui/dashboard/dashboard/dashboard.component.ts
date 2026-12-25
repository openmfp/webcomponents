import type {
  AfterCardRequest,
  BeforeCardRequest,
} from '../../../services/data-fetch.model';
import { ButtonSettings } from '../../models';
import { DashboardCard } from '../card/dashboard-card.component';
import { addComponentToRegistry } from '../card/utils';
import {
  CELL_HEIGHT,
  COMPACT_BREAKPOINT,
  DASHBOARD_CARD_DRAG_ORIGIN_SELECTOR,
} from '../constants';
import { DiscardChangesDialog } from '../discard-changes-dialog/discard-changes-dialog.component';
import { EditCardsDialog } from '../edit-cards-dialog/edit-cards-dialog.component';
import {
  DASHBOARD_I18N_KEYS,
  DashboardI18nService,
  DashboardTranslations,
  EN_DEFAULTS,
} from '../i18n';
import {
  CardConfig,
  CardPlacement,
  CardSize,
  DashboardCardActionDetail,
  DashboardConfig,
  DashboardLayout,
  SectionConfig,
} from '../models';
import { DashboardSection } from '../section/dashboard-section.component';
import { UnsavedChangesDialog } from '../unsaved-changes-dialog/unsaved-changes-dialog.component';
import { ENGINE_PROFILES, EngineProfile } from './engines/contants/engines';
import { parseCardKeyCommand } from './engines/keyboard/keyboard.helpers';
import { CARD_ARIA_KEYSHORTCUTS } from './engines/keyboard/keyboard.types';
import {
  getZFlowCardSpan,
  getZFlowPageSizeConfig,
} from './engines/zflow/card-size.helpers';
import { ZflowGridStackEngine } from './engines/zflow/z-flow-engine';
import { ZFlowGridStackNode } from './engines/zflow/z-flow.helpers';
import {
  Component,
  ElementRef,
  Injector,
  OnDestroy,
  OnInit,
  SecurityContext,
  Type,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  isDevMode,
  linkedSignal,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { BusyIndicator } from '@fundamental-ngx/ui5-webcomponents/busy-indicator';
import { Button } from '@fundamental-ngx/ui5-webcomponents/button';
import { Icon } from '@fundamental-ngx/ui5-webcomponents/icon';
import { Menu } from '@fundamental-ngx/ui5-webcomponents/menu';
import { MenuItem } from '@fundamental-ngx/ui5-webcomponents/menu-item';
import { MenuSeparator } from '@fundamental-ngx/ui5-webcomponents/menu-separator';
import { Title } from '@fundamental-ngx/ui5-webcomponents/title';
import '@ui5/webcomponents-icons/dist/action-settings.js';
import '@ui5/webcomponents-icons/dist/overflow.js';
import '@ui5/webcomponents-icons/dist/user-edit.js';
import {
  GridItemHTMLElement,
  GridStackNode,
  GridStackOptions,
  GridStackPosition,
} from 'gridstack';
import {
  GridstackComponent,
  GridstackItemComponent,
} from 'gridstack/dist/angular';
import { Utils } from 'gridstack/dist/utils';

document.body.classList.add('ui5-content-density-compact');

type LooseCardConfig = Omit<CardConfig, 'h'> & { h?: number };

@Component({
  selector: 'mfp-dashboard',
  imports: [
    GridstackComponent,
    GridstackItemComponent,
    DiscardChangesDialog,
    EditCardsDialog,
    UnsavedChangesDialog,
    DashboardSection,
    DashboardCard,
    BusyIndicator,
    Button,
    Icon,
    Menu,
    MenuItem,
    MenuSeparator,
    Title,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  providers: [DashboardI18nService],
  encapsulation: ViewEncapsulation.None,
  host: {
    '[style.background-image]':
      'config().backgroundImageUrl ? "url(" + config().backgroundImageUrl + ")" : "var(--mfp-dashboard-background, none)"',
    '[style.background-size]':
      'backgroundImageHeight() ? "100% " + backgroundImageHeight() + "px" : "100% auto"',
  },
})
export class Dashboard implements OnInit, OnDestroy {
  static {
    // GridStack exposes no resize scroll option; this internal method is omitted from its types.
    const utils = Utils as typeof Utils & {
      updateScrollResize?(
        event: MouseEvent,
        element: HTMLElement,
        distance: number,
      ): void;
    };
    const updateScrollResize = utils.updateScrollResize;
    if (typeof updateScrollResize === 'function') {
      utils.updateScrollResize = (event, element, distance): void => {
        const engine = (element as GridItemHTMLElement).gridstackNode?.grid
          ?.engine;
        if (engine instanceof ZflowGridStackEngine) return;
        updateScrollResize(event, element, distance);
      };
    } else {
      console.warn(
        'GridStack.Utils.updateScrollResize is unavailable. The zFlow resize scroll patch could not be applied.',
      );
    }
  }

  static registerAngularComponents(componentTypes: Type<unknown>[]): void {
    addComponentToRegistry(componentTypes);
  }
  private readonly hostEl = inject(ElementRef<HTMLElement>);
  private readonly injector = inject(Injector);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly i18nService = inject(DashboardI18nService);

  config = input<DashboardConfig>({});
  sections = input<SectionConfig[]>([]);
  cardCatalog = input<CardConfig[]>([]);
  savedLayout = input<DashboardLayout | null>(null);
  beforeCardRequest = input<BeforeCardRequest>();
  afterCardRequest = input<AfterCardRequest>();
  customActions = input<ButtonSettings[]>([]);
  i18n = input<DashboardTranslations | null | undefined>(EN_DEFAULTS);
  loading = input(false, { transform: booleanAttribute });
  loadingDelay = input(1000, { transform: numberAttribute });

  readonly saved = output<DashboardLayout>();
  readonly actionButtonClick = output<{
    event: MouseEvent;
    action: ButtonSettings;
  }>();
  readonly unsavedChangesChange = output<boolean>();
  readonly cardAction = output<DashboardCardActionDetail>();

  protected readonly i18nKeys = DASHBOARD_I18N_KEYS;

  /** True once the user has dragged/resized any grid item while in edit mode. */
  private gridDirty = signal(false);
  private readonly layout = linkedSignal(() => this.savedLayout());
  private zFlowColumns = signal<number | undefined>(undefined);
  private viewportWidth = signal(window.innerWidth);

  editMode = signal(false);
  compactToolbar = signal(false);
  toolbarMenuOpen = signal(false);
  cardDialogOpen = signal(false);
  discardDialogOpen = signal(false);
  unsavedNavDialogOpen = signal(false);
  backgroundImageHeight = signal<number | null>(null);
  dragOriginStyle = signal<{
    top: string;
    left: string;
    width: string;
    height: string;
  } | null>(null);
  dragOriginVisible = signal(false);

  protected readonly busyVisible = signal(false);

  protected hasUnsavedChanges = computed(() => {
    if (!this.editMode()) return false;
    if (this.gridDirty()) return true;
    return JSON.stringify(this.layout()) !== this.layoutSnapshotJson;
  });

  protected safeTitle = computed((): SafeHtml => {
    const clean =
      this.sanitizer.sanitize(
        SecurityContext.HTML,
        this.config().title ??
          this.i18nService.getTranslation(DASHBOARD_I18N_KEYS.TITLE),
      ) ?? '';
    return this.sanitizer.bypassSecurityTrustHtml(clean);
  });
  protected safeDescription = computed((): SafeHtml | null => {
    const desc =
      this.config().description ??
      this.i18nService.getTranslation(DASHBOARD_I18N_KEYS.DESCRIPTION);
    if (!desc) return null;

    const clean = this.sanitizer.sanitize(SecurityContext.HTML, desc) ?? '';
    return this.sanitizer.bypassSecurityTrustHtml(clean);
  });

  protected engineProfile = computed((): EngineProfile =>
    this.config().zFlow ? ENGINE_PROFILES.zFlow : ENGINE_PROFILES.default,
  );
  protected isZFlow = computed(() => !!this.config().zFlow);
  protected pageSize = computed(() => {
    const columns = this.zFlowColumns();
    if (!this.isZFlow() || columns === undefined) return null;
    return (
      getZFlowPageSizeConfig(columns, this.viewportWidth())?.pageSize ?? null
    );
  });
  protected pageColumns = computed(() =>
    this.pageSize() ? this.zFlowColumns() : null,
  );
  protected keyboardNavigationActive = computed(
    () => this.editMode() && this.isZFlow(),
  );
  protected readonly cardAriaKeyshortcuts = CARD_ARIA_KEYSHORTCUTS;

  protected hasToolbarMenuContent = computed(
    () => !!this.config().editable || this.customActions().length > 0,
  );

  protected gridStackEngine = computed(() => this.engineProfile().engineClass);

  protected gridBreakpoints = computed(() => [
    ...this.engineProfile().breakpoints,
  ]);

  protected columnVars = computed(() => {
    const [sm, md, lg, xl] = this.engineProfile().sectionColumns;
    return {
      '--dashboard-cols-sm': sm,
      '--dashboard-cols-md': md,
      '--dashboard-cols-lg': lg,
      '--dashboard-cols-xl': xl,
    };
  });

  protected editViewButton = computed(() => ({
    icon: 'action-settings',
    design: 'Transparent' as const,
    tooltip: this.i18nService.getTranslation(
      DASHBOARD_I18N_KEYS.EDIT_HOME_BUTTON,
    ),
    ...this.config().buttonsSettings?.editViewButton,
    text: this.i18nService.getTranslation(DASHBOARD_I18N_KEYS.EDIT_HOME_BUTTON),
  }));
  protected editCardsButton = computed(() => ({
    icon: '',
    design: 'Default' as const,
    tooltip: '',
    ...this.config().buttonsSettings?.editCardsButton,
    text: this.i18nService.getTranslation(
      DASHBOARD_I18N_KEYS.EDIT_CARDS_BUTTON,
    ),
  }));

  private readonly catalogById = computed(() => {
    const byId = new Map<string, CardConfig>();
    for (const card of this.cardCatalog()) {
      if (!byId.has(card.id)) byId.set(card.id, card);
    }
    return byId;
  });
  protected readonly visibleSections = computed(() => {
    const removed = new Set(this.layout()?.removedSections ?? []);
    return this.sections().filter((section) => !removed.has(section.id));
  });
  private readonly placements = computed((): CardPlacement[] => {
    const layout = this.layout();
    const defaults = [...this.catalogById().values()].filter(
      (card) => card.shownByDefault,
    );
    if (!layout) return defaults.map((card) => ({ id: card.id }));
    const placedIds = new Set(layout.cards.map((placement) => placement.id));
    const removed = new Set(layout.removed);
    const removedSections = new Set(layout.removedSections);
    const newDefaults = defaults
      .filter(
        (card) =>
          !placedIds.has(card.id) &&
          !removed.has(card.id) &&
          !(card.sectionId && removedSections.has(card.sectionId)),
      )
      .map((card) => ({ id: card.id }));
    return [...layout.cards, ...newDefaults];
  });
  protected readonly resolvedCards = computed((): CardConfig[] => {
    const catalog = this.catalogById();
    const sectionIds = new Set(this.visibleSections().map((s) => s.id));
    const rendered = new Set<string>();
    return this.placements().flatMap((placement) => {
      const entry = catalog.get(placement.id);
      if (!entry || rendered.has(placement.id)) return [];
      if (entry.sectionId && !sectionIds.has(entry.sectionId)) return [];
      rendered.add(placement.id);
      return [entry.sectionId ? entry : this.withPlacement(entry, placement)];
    });
  });
  protected addedCardsIds = computed(
    () => new Set(this.resolvedCards().map((c) => c.id)),
  );
  protected editCardsCatalog = computed(() => {
    const sectionIds = new Set(this.visibleSections().map((s) => s.id));
    return [...this.catalogById().values()].filter(
      (card) => !card.sectionId || sectionIds.has(card.sectionId),
    );
  });
  protected sectionCards = computed(() => {
    const all = this.resolvedCards();
    return (sectionId: string) => all.filter((c) => c.sectionId === sectionId);
  });
  protected looseCards = linkedSignal((): LooseCardConfig[] => {
    const loose = this.resolvedCards()
      .filter((c) => !c.sectionId)
      .map((c) => this.withoutAutoHeight(c));
    const zFlow = this.config().zFlow;
    if (!this.engineProfile().fixedCardHeight || !zFlow) return loose;
    const columns = this.zFlowColumns();
    return loose.map((c) => this.toZFlowCard(c, zFlow, columns));
  });
  protected gridItemOptions = linkedSignal<
    LooseCardConfig[],
    Map<string, LooseCardConfig>
  >({
    source: this.looseCards,
    computation: (cards, previous) =>
      new Map(
        cards.map((card) => {
          const kept = previous?.value.get(card.id);
          return [
            card.id,
            kept && this.hasSameGeometry(kept, card) ? kept : card,
          ];
        }),
      ),
  });

  protected hasNoAddableCardShown = computed(
    () => !this.resolvedCards().some((card) => card.addable),
  );
  protected isDashboardEditable = computed(() => this.config().editable);

  private cellHeight = computed(() => {
    const zFlow = this.config().zFlow;
    return this.engineProfile().fixedCardHeight && zFlow
      ? zFlow.cardHeight * CELL_HEIGHT
      : CELL_HEIGHT;
  });

  protected gridOptions = computed((): GridStackOptions => ({
    cellHeight: this.cellHeight(),
    disableResize: !this.editMode(),
    disableDrag: !this.editMode(),
    marginTop: this.engineProfile().itemMarginTop,
    marginBottom: 0,
    marginLeft: 0,
    marginRight: 0,
    engineClass: this.gridStackEngine(),
    ...(this.engineProfile().mode ? { mode: this.engineProfile().mode } : {}),
    columnOpts: {
      // Source of truth: ../constants/breakpoints.ts — active profile's
      // breakpoints (paired with ../constants/_breakpoints.scss for the
      // section grid's media queries via --dashboard-cols-* CSS vars).
      breakpoints: this.gridBreakpoints(),
      breakpointForWindow: true,
      columnMax: this.engineProfile().columnMax,
    },
  }));

  /** JSON snapshot of the layout taken on entering edit mode, used to detect changes. */
  private layoutSnapshotJson = '';
  private layoutSnapshot: DashboardLayout | null = null;

  private gridStack = viewChild.required<GridstackComponent>('grid');
  private dragOriginPlaceholder = viewChild<ElementRef<HTMLElement>>(
    'dragOriginPlaceholder',
  );
  private addCardBtn = viewChild<Button>('editCardsBtn');
  private resizeObserver?: ResizeObserver;
  private cardsPosition = new Map<
    string,
    GridStackPosition & { size?: CardSize }
  >();
  private pendingFrontCardIds: string[] = [];
  private readonly geometryKeys = [
    'x',
    'y',
    'w',
    'h',
    'minW',
    'maxW',
    'minH',
    'maxH',
    'size',
  ] as const satisfies readonly (keyof LooseCardConfig)[];

  /** Callback that resumes the intercepted navigation once the user resolves the dialog. */
  private pendingNavigation: (() => void) | null = null;
  /** beforeunload handler kept on instance so add/removeEventListener pair up. */
  private readonly beforeUnloadHandler = (event: BeforeUnloadEvent): void => {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
      // Required by older browsers; the string itself is ignored — modern
      // browsers always render their own generic prompt.
      event.returnValue = '';
    }
  };

  constructor() {
    afterNextRender(() => {
      this.connectZFlowEngine();
    });
    effect(() => {
      this.unsavedChangesChange.emit(this.hasUnsavedChanges());
    });
    effect(() => {
      if (isDevMode()) this.warnAboutCatalogProblems(this.cardCatalog());
    });
    effect(() => {
      const supplied = this.i18n();
      const cfg = this.config();
      const fromConfig: Partial<DashboardTranslations> = {};
      if (cfg.title != null) fromConfig.title = cfg.title;
      if (cfg.description != null) fromConfig.description = cfg.description;

      const suppliedNonEmpty =
        supplied && Object.keys(supplied).length > 0 ? supplied : null;
      const resolved =
        suppliedNonEmpty || Object.keys(fromConfig).length > 0
          ? { ...fromConfig, ...suppliedNonEmpty }
          : EN_DEFAULTS;
      this.i18nService.overrides.set(resolved);
    });
    effect((onCleanup) => {
      if (!this.loading()) {
        this.busyVisible.set(false);
        return;
      }
      const delay = Math.max(0, this.loadingDelay());
      if (delay === 0) {
        this.busyVisible.set(true);
        return;
      }
      const timer = setTimeout(() => {
        this.busyVisible.set(true);
      }, delay);
      // Covers both the load finishing first and the component being destroyed
      // mid-flight, so a resolved request never leaves a spinner behind.
      onCleanup(() => {
        clearTimeout(timer);
      });
    });
    effect((onCleanup) => {
      const url = this.config().backgroundImageUrl;
      this.backgroundImageHeight.set(null);
      if (!url) return;
      const img = new Image();
      img.onload = () => {
        this.backgroundImageHeight.set(img.naturalHeight);
      };
      img.src = url;
      onCleanup(() => {
        img.onload = null;
      });
    });
  }

  ngOnInit(): void {
    this.resizeObserver = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      this.compactToolbar.set(width < COMPACT_BREAKPOINT);
      this.viewportWidth.set(window.innerWidth);
    });
    this.resizeObserver.observe(this.hostEl.nativeElement);
    window.addEventListener('beforeunload', this.beforeUnloadHandler);
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    window.removeEventListener('beforeunload', this.beforeUnloadHandler);
  }

  onMenuItemClick(actionId: string, event: Event): void {
    if (actionId === 'edit-view') {
      this.enterEditMode();
      return;
    }
    const action = this.customActions().find((a) => a.action === actionId);
    if (action) {
      this.actionButtonClick.emit({ event: event as MouseEvent, action });
    }
  }

  enterEditMode(): void {
    if (this.loading()) return;
    this.updateCardsPositions();
    this.getZFlowEngine()?.syncZFlowOrderFromLayout();
    const layout = this.materializeLayout();
    this.layoutSnapshot = layout;
    this.layoutSnapshotJson = JSON.stringify(layout);
    this.layout.set(layout);
    this.gridDirty.set(false);
    this.editMode.set(true);
    afterNextRender(
      () => {
        this.addCardBtn()?.element.focus();
      },
      { injector: this.injector },
    );
  }

  /**
   * Empty-state call to action: switch to edit mode and immediately surface the
   * Edit Cards dialog, so a user starting from an empty home lands directly on
   * the card picker instead of an empty grid.
   */
  enterEditModeAndEditCards(): void {
    if (this.loading()) return;
    this.enterEditMode();
    this.openCardPanel();
  }

  saveEdit(): void {
    if (this.loading()) return;
    this.updateCardsPositions();

    // Mirror the width/size round-trip: loose zFlow cards use internal h:1
    // (engine runs mode:'list'), but the frozen public cardHeight contract
    // requires emitting h === zFlow.cardHeight. toZFlowCard always overrides
    // h back to 1 on next load, so this mask is safe and self-correcting.
    const zFlow = this.config().zFlow;
    const fixedCardHeight = this.engineProfile().fixedCardHeight;

    const zFlowCardHeight =
      fixedCardHeight && zFlow ? zFlow.cardHeight : undefined;
    const current = this.layout();
    const savedLayout: DashboardLayout = {
      version: 1,
      cards: this.resolvedCards().map((card) =>
        card.sectionId
          ? { id: card.id }
          : this.toLoosePlacement(card, zFlowCardHeight),
      ),
      removed: [...(current?.removed ?? [])],
      removedSections: [...(current?.removedSections ?? [])],
    };
    this.gridDirty.set(false);
    this.editMode.set(false);

    this.layout.set(savedLayout);
    this.saved.emit(savedLayout);
  }

  cancelEdit(): void {
    if (this.hasUnsavedChanges()) {
      this.discardDialogOpen.set(true);
      return;
    }
    this.discardEdit();
  }

  confirmDiscard(): void {
    this.discardDialogOpen.set(false);
    this.discardEdit();
  }

  cancelDiscard(): void {
    this.discardDialogOpen.set(false);
  }

  /**
   * Public framework-agnostic navigation guard. Consumer apps (Angular Router
   * CanDeactivate guard, Luigi navigation listener, plain `<a>` click handler,
   * window history listener — anything) call this before performing their
   * navigation:
   *
   *   if (dashboard.requestNavigation(() => router.navigateByUrl(target))) {
   *     // already navigated synchronously — clean state
   *   } else {
   *     // dashboard popped the unsaved-changes dialog; the navigation will
   *     // resume from the user's choice (Save → proceed, Discard → proceed,
   *     // Cancel → drop the request entirely).
   *   }
   *
   * Returns `true` when navigation may proceed immediately (no unsaved
   * changes — `proceed` was invoked synchronously). Returns `false` when the
   * dialog has been opened and the caller must NOT navigate; the dashboard
   * will run the callback later if the user picks Save or Discard.
   *
   * If a previous navigation is already pending, that one is dropped in
   * favour of the new request — Cancel always means "stay here", so losing
   * the older queued navigation is the correct outcome.
   */
  requestNavigation(proceed: () => void): boolean {
    if (!this.hasUnsavedChanges()) {
      proceed();
      return true;
    }
    this.pendingNavigation = proceed;
    this.unsavedNavDialogOpen.set(true);
    return false;
  }

  /** Save → persist changes, close the dialog, then resume navigation. */
  onUnsavedNavSave(): void {
    if (this.loading()) return;
    this.unsavedNavDialogOpen.set(false);
    this.saveEdit();
    this.runPendingNavigation();
  }

  /** Discard → revert to snapshot, close the dialog, then resume navigation. */
  onUnsavedNavDiscard(): void {
    this.unsavedNavDialogOpen.set(false);
    this.discardEdit();
    this.runPendingNavigation();
  }

  /** Cancel → drop the queued navigation and stay in edit mode. */
  onUnsavedNavCancel(): void {
    this.unsavedNavDialogOpen.set(false);
    this.pendingNavigation = null;
  }

  private runPendingNavigation(): void {
    const pending = this.pendingNavigation;
    this.pendingNavigation = null;
    pending?.();
  }

  private discardEdit(): void {
    this.pendingFrontCardIds = [];
    if (this.layoutSnapshot) {
      this.layout.set(this.withRecordedPositions(this.layoutSnapshot));
    }
    this.cardDialogOpen.set(false);
    this.gridDirty.set(false);
    this.editMode.set(false);
    afterNextRender(
      () => {
        this.restoreGridLayoutFromCards();
        const engine = this.getZFlowEngine();
        engine?.syncZFlowOrderFromLayout();
        engine?.commitZFlowLayout();
      },
      { injector: this.injector },
    );
  }

  private restoreGridLayoutFromCards(): void {
    const grid = this.gridStack().grid;
    if (!grid) return;

    grid.load(this.createGridLayoutFromCards(grid.engine.nodes), false);
  }

  private createGridLayoutFromCards(nodes: GridStackNode[]): GridStackNode[] {
    const cardsById = new Map(this.looseCards().map((card) => [card.id, card]));

    return nodes.map((node) => {
      const position = node.id ? cardsById.get(node.id) : undefined;
      return {
        id: node.id,
        x: position?.x ?? node.x,
        y: position?.y ?? node.y,
        w: position?.w ?? node.w,
        h: position?.h ?? node.h,
      };
    });
  }

  onCardKeydown(event: KeyboardEvent, cardId: string): void {
    const zFlowEngine = this.getZFlowEngine();
    if (
      !this.keyboardNavigationActive() ||
      !zFlowEngine ||
      event.target !== event.currentTarget
    ) {
      return;
    }

    const command = parseCardKeyCommand(event);
    if (!command) return;

    event.preventDefault();
    event.stopPropagation();

    const gridItemHost = event.currentTarget as GridItemHTMLElement;
    const node = gridItemHost.gridstackNode;
    if (!node || node.id !== cardId) {
      this.restoreCardFocus(gridItemHost);
      return;
    }

    const changed = zFlowEngine.applyKeyboardCommand(cardId, command);

    if (changed) {
      this.onGridChange();
    }

    this.restoreCardFocus(gridItemHost);
  }

  private restoreCardFocus(host: HTMLElement): void {
    queueMicrotask(() => {
      if (host.isConnected && this.editMode())
        host.focus({ preventScroll: true });
    });
  }

  removeSection(id: string): void {
    const catalog = this.catalogById();
    this.updateLayout((layout) => ({
      ...layout,
      cards: layout.cards.filter(
        (placement) => catalog.get(placement.id)?.sectionId !== id,
      ),
      removedSections: this.withId(layout.removedSections, id),
    }));
  }

  removeCard(id: string): void {
    const wasLooseCard = this.looseCards().some((c) => c.id === id);
    const shownByDefault = !!this.catalogById().get(id)?.shownByDefault;
    this.updateLayout((layout) => ({
      ...layout,
      cards: layout.cards.filter((placement) => placement.id !== id),
      removed: shownByDefault
        ? this.withId(layout.removed, id)
        : layout.removed,
    }));

    if (wasLooseCard) {
      afterNextRender(
        () => {
          this.gridStack().grid?.compact('compact', false);
        },
        { injector: this.injector },
      );
    }
  }

  openCardPanel(): void {
    this.cardDialogOpen.set(true);
  }

  closeCardPanel(): void {
    this.cardDialogOpen.set(false);
  }

  onCardsEdited(event: { added: CardConfig[]; removed: string[] }): void {
    const looseCardIds = new Set(this.looseCards().map((c) => c.id));

    const hasLooseCardChanges =
      event.added.some((card) => !card.sectionId) ||
      event.removed.some((id) => looseCardIds.has(id));
    if (hasLooseCardChanges) {
      this.getZFlowEngine()?.syncZFlowOrderFromLayout();
    }

    this.pendingFrontCardIds = event.added
      .filter((card) => !card.sectionId)
      .map((card) => card.id);

    const addedIds = new Set(event.added.map((card) => card.id));
    const removedIds = new Set(event.removed);
    const catalog = this.catalogById();
    const removedDefaults = event.removed.filter(
      (id) => catalog.get(id)?.shownByDefault,
    );
    this.updateLayout((layout) => ({
      ...layout,
      cards: [
        ...[...addedIds].map((id) => ({ id })),
        ...layout.cards.filter(
          (placement) =>
            !addedIds.has(placement.id) && !removedIds.has(placement.id),
        ),
      ],
      removed: removedDefaults.reduce(
        (removed, id) => this.withId(removed, id),
        layout.removed.filter((id) => !addedIds.has(id)),
      ),
    }));
    this.closeCardPanel();
  }

  onDragStart(event: { el: Element }): void {
    this.getZFlowEngine()?.syncZFlowOrderFromLayout();
    this.dragOriginVisible.set(false);

    if (!this.engineProfile().renderOriginPosition) {
      return;
    }

    this.renderDragOriginPlaceholder(event.el);
  }

  onDrag(): void {
    this.dragOriginVisible.set(false);
  }

  onDragStop(): void {
    const engine = this.getZFlowEngine();
    engine?.syncZFlowOrderFromLayout();
    engine?.commitZFlowLayout();
    this.dragOriginVisible.set(false);
    this.dragOriginStyle.set(null);
  }

  onGridChange(): void {
    this.moveAddedCardsToFront();
    this.getZFlowEngine()?.commitZFlowLayout();
    this.syncCardSizesFromGrid();
    if (this.editMode()) {
      this.gridDirty.set(true);
    }
  }

  private moveAddedCardsToFront(): void {
    const ids = this.pendingFrontCardIds;
    const grid = this.gridStack().grid;
    if (!ids.length || !grid) return;

    const nodes = grid.engine.nodes;
    if (!ids.every((id) => nodes.some((node) => node.id === id))) return;
    this.pendingFrontCardIds = [];

    const zFlowEngine = this.getZFlowEngine();
    if (zFlowEngine) {
      zFlowEngine.moveNodesToFront(ids);
      return;
    }

    grid.batchUpdate();
    [...ids].reverse().forEach((id) => {
      const el = nodes.find((node) => node.id === id)?.el;
      if (el) grid.update(el, { x: 0, y: 0 });
    });
    grid.batchUpdate(false);
  }

  private saveCardsPosition(items: ZFlowGridStackNode[]): void {
    items.forEach((node) => {
      if (node.id) {
        this.cardsPosition.set(node.id, {
          x: node.x,
          y: node.y,
          w: node.w,
          h: node.h,
          size: node.size,
        });
      }
    });
  }

  private updateCardsPositions(): void {
    const gridStackNodes = this.gridStack()
      .gridstackItems?.toArray()
      .map((node) => node.options);

    if (gridStackNodes) {
      this.saveCardsPosition(gridStackNodes);
    }
  }

  private getZFlowEngine(): ZflowGridStackEngine | null {
    const engine = this.gridStack().grid?.engine;
    return engine instanceof ZflowGridStackEngine ? engine : null;
  }

  private connectZFlowEngine(): void {
    const engine = this.getZFlowEngine();
    if (!engine) return;

    engine.columnChangeListener = (column) => {
      this.zFlowColumns.set(column);
    };
    this.zFlowColumns.set(engine.column);
  }

  private withPlacement(
    entry: CardConfig,
    placement: CardPlacement,
  ): CardConfig {
    const merged: CardConfig = { ...entry };
    if (placement.x !== undefined) merged.x = placement.x;
    if (placement.y !== undefined) merged.y = placement.y;
    if (placement.w !== undefined) merged.w = placement.w;
    if (placement.h !== undefined) merged.h = placement.h;
    if (placement.size !== undefined) merged.size = placement.size;
    return merged;
  }

  private toLoosePlacement(
    card: CardConfig,
    zFlowCardHeight: number | undefined,
  ): CardPlacement {
    const position = this.cardsPosition.get(card.id);
    const placement: CardPlacement = { id: card.id };
    const w = position?.w ?? card.w;
    const h =
      zFlowCardHeight ??
      position?.h ??
      (typeof card.h === 'number' ? card.h : undefined);
    const size = position?.size ?? card.size;
    if (position?.x !== undefined) placement.x = position.x;
    if (position?.y !== undefined) placement.y = position.y;
    if (w !== undefined) placement.w = w;
    if (h !== undefined) placement.h = h;
    if (size !== undefined) placement.size = size;
    return placement;
  }

  private materializeLayout(): DashboardLayout {
    const layout = this.layout();
    return {
      version: 1,
      cards: this.placements(),
      removed: layout?.removed ?? [],
      removedSections: layout?.removedSections ?? [],
    };
  }

  private updateLayout(
    update: (layout: DashboardLayout) => DashboardLayout,
  ): void {
    this.layout.set(update(this.materializeLayout()));
  }

  private withRecordedPositions(layout: DashboardLayout): DashboardLayout {
    const catalog = this.catalogById();
    return {
      ...layout,
      cards: layout.cards.map((placement) => {
        const position = this.cardsPosition.get(placement.id);
        if (!position || catalog.get(placement.id)?.sectionId) return placement;
        const restored: CardPlacement = { ...placement };
        if (position.x !== undefined) restored.x = position.x;
        if (position.y !== undefined) restored.y = position.y;
        return restored;
      }),
    };
  }

  private hasSameGeometry(a: LooseCardConfig, b: LooseCardConfig): boolean {
    return this.geometryKeys.every((key) => a[key] === b[key]);
  }

  private withId(ids: string[], id: string): string[] {
    return ids.includes(id) ? ids : [...ids, id];
  }

  private warnAboutCatalogProblems(catalog: CardConfig[]): void {
    const seen = new Set<string>();
    for (const card of catalog) {
      if (seen.has(card.id)) {
        console.warn(
          `[mfp-dashboard] cardCatalog has more than one entry with id "${card.id}". Only the first one is used.`,
        );
      }
      seen.add(card.id);
      if (!card.shownByDefault && !card.addable) {
        console.warn(
          `[mfp-dashboard] Card "${card.id}" in cardCatalog has shownByDefault: false and addable: false, so only users whose saved layout already contains it see it.`,
        );
      }
    }
  }

  private withoutAutoHeight(card: CardConfig): LooseCardConfig {
    const { h, ...looseCard } = card;
    return typeof h === 'number' ? { ...looseCard, h } : looseCard;
  }

  private toZFlowCard(
    card: LooseCardConfig,
    zFlow: NonNullable<DashboardConfig['zFlow']>,
    columns: number | undefined,
  ): LooseCardConfig {
    const { w, minW, maxW, ...rest } = card;
    const size = card.size ?? zFlow.defaultCardSize;
    const span =
      columns === undefined ? undefined : getZFlowCardSpan(size, columns);

    return {
      ...rest,
      size,
      ...(span === undefined ? {} : { w: span }),
      h: 1,
      maxH: 1,
      minH: 1,
    };
  }

  private syncCardSizesFromGrid(): void {
    const zFlow = this.config().zFlow;
    const engine = this.getZFlowEngine();
    if (!zFlow || !engine) return;

    const nodeSizes = new Map(
      (engine.nodes as ZFlowGridStackNode[]).map((node) => [
        node.id,
        node.size,
      ]),
    );
    const looseCards = new Map(
      this.resolvedCards()
        .filter((card) => !card.sectionId)
        .map((card) => [card.id, card]),
    );
    const layout = this.materializeLayout();
    const synced = layout.cards.map((placement) => {
      const card = looseCards.get(placement.id);
      const size = nodeSizes.get(placement.id);
      return card && size && size !== (card.size ?? zFlow.defaultCardSize)
        ? { ...placement, size }
        : placement;
    });
    if (synced.some((placement, index) => placement !== layout.cards[index])) {
      this.layout.set({ ...layout, cards: synced });
    }
  }

  private createDragOriginClone(gridItem: Element): HTMLElement | null {
    const source = gridItem.querySelector<HTMLElement>(
      DASHBOARD_CARD_DRAG_ORIGIN_SELECTOR,
    );
    if (!source) return null;

    const clone = source.cloneNode(true) as HTMLElement;
    clone.classList.add('mfp-dashboard__drag-origin-content');
    clone.setAttribute('aria-hidden', 'true');
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach((element) => {
      element.removeAttribute('id');
    });
    return clone;
  }

  private renderDragOriginPlaceholder(gridItem: Element): void {
    const gridEl = this.gridStack().el as HTMLElement;
    const gridRect = gridEl.getBoundingClientRect();
    const itemRect = gridItem.getBoundingClientRect();
    const clone = this.createDragOriginClone(gridItem);

    this.dragOriginStyle.set({
      top: `${itemRect.top - gridRect.top}px`,
      left: `${itemRect.left - gridRect.left}px`,
      width: `${itemRect.width}px`,
      height: `${itemRect.height}px`,
    });
    this.dragOriginVisible.set(true);

    if (!clone) return;

    afterNextRender(
      () => {
        if (!this.dragOriginVisible()) return;
        this.dragOriginPlaceholder()?.nativeElement.replaceChildren(clone);
      },
      { injector: this.injector },
    );
  }
}
