import {
  GenericResource,
  ResourceFieldButtonClickEvent,
  TableErrorConfig,
} from '../../models';
import { ResourceField } from '../../resource-field';
import {
  TableFieldDefinition,
  TableSortState,
  TableSortTexts,
} from '../models';
import {
  ProcessedTableFieldDefinition,
  processGroupFields,
} from '../utils/proccess-fields';
import { getResourceValueByJsonPath } from '../utils/resource-field-by-path';
import {
  Component,
  ViewEncapsulation,
  computed,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import {
  IllustratedMessage,
  SortItem,
  ViewSettingsDialog,
} from '@fundamental-ngx/ui5-webcomponents-fiori';
import { Button } from '@fundamental-ngx/ui5-webcomponents/button';
import { Menu } from '@fundamental-ngx/ui5-webcomponents/menu';
import { MenuItem } from '@fundamental-ngx/ui5-webcomponents/menu-item';
import { Option } from '@fundamental-ngx/ui5-webcomponents/option';
import { Select } from '@fundamental-ngx/ui5-webcomponents/select';
import { Table } from '@fundamental-ngx/ui5-webcomponents/table';
import { TableCell } from '@fundamental-ngx/ui5-webcomponents/table-cell';
import { TableGrowing } from '@fundamental-ngx/ui5-webcomponents/table-growing';
import { TableHeaderCell } from '@fundamental-ngx/ui5-webcomponents/table-header-cell';
import { TableHeaderRow } from '@fundamental-ngx/ui5-webcomponents/table-header-row';
import { TableRow } from '@fundamental-ngx/ui5-webcomponents/table-row';
import { Title } from '@fundamental-ngx/ui5-webcomponents/title';
import type { UI5CustomEvent } from '@ui5/webcomponents-base';
import type { default as Ui5ViewSettingsDialog } from '@ui5/webcomponents-fiori/dist/ViewSettingsDialog.js';
import '@ui5/webcomponents-fiori/dist/illustrations/NoData.js';
import '@ui5/webcomponents-fiori/dist/illustrations/UnableToLoad.js';
import '@ui5/webcomponents-fiori/dist/illustrations/tnt/UnsuccessfulAuth.js';
import '@ui5/webcomponents-icons/dist/close-command-field.js';
import '@ui5/webcomponents-icons/dist/navigation-left-arrow.js';
import '@ui5/webcomponents-icons/dist/navigation-right-arrow.js';
import '@ui5/webcomponents-icons/dist/open-command-field.js';
import '@ui5/webcomponents-icons/dist/sort-ascending.js';
import '@ui5/webcomponents-icons/dist/sort-descending.js';
import type { default as Ui5Menu } from '@ui5/webcomponents/dist/Menu.js';

const DEFAULT_SORT_TEXTS: TableSortTexts = {
  notSorted: 'Not Sorted',
  sortAscending: 'Sort Ascending',
  sortDescending: 'Sort Descending',
};

@Component({
  selector: 'mfp-declarative-table',
  imports: [
    IllustratedMessage,
    Button,
    Menu,
    MenuItem,
    SortItem,
    Table,
    TableCell,
    TableHeaderCell,
    TableHeaderRow,
    TableRow,
    ResourceField,
    Select,
    Option,
    TableGrowing,
    Title,
    ViewSettingsDialog,
  ],
  templateUrl: './declarative-table.component.html',
  styleUrl: './declarative-table.component.scss',
  encapsulation: ViewEncapsulation.ShadowDom,
})
export class DeclarativeTable<T extends GenericResource> {
  appearance = input<'default' | 'card'>('default');
  columns = input<TableFieldDefinition[]>([]);
  overflowMode = input<'Scroll' | 'Popin'>('Scroll');
  resources = input<T[]>([]);
  trackByPath = input<string>('id');
  permissions = input<Record<string, string[]>>();
  loading = input<boolean>(false);
  loadingDelay = input<number>(1000);
  error = input<TableErrorConfig | null>(null);

  totalItemsCount = input<number>();
  paginationLimit = input<number>(5);
  hasMore = input<boolean>(false);
  loadMode = input<'scroll' | 'button' | 'pager'>('button');
  loadMoreButtonText = input<string>('Load More');
  height = input<number>();
  currentPage = input<number>(1);
  itemsPerPageLabel = input<string>('Items per page:');
  totalItemsLabel = input<string>('Results');

  sortState = input<TableSortState | null>(null);
  readonly sortChange = output<TableSortState | null>();
  sortSettingsOpen = model<boolean>(false);
  sortTexts = input<Partial<TableSortTexts>>({});

  readonly buttonClick = output<ResourceFieldButtonClickEvent<T>>();
  readonly tableRowClicked = output<T>();
  readonly loadMoreResources = output<void>();
  readonly paginationLimitChanged = output<number>();
  readonly pageChange = output<number>();
  readonly retry = output<void>();

  protected readonly sortMenuOpener = signal<HTMLElement | null>(null);

  protected readonly resolvedSortTexts = computed<TableSortTexts>(() => ({
    ...DEFAULT_SORT_TEXTS,
    ...this.sortTexts(),
  }));

  protected readonly sortOptions = computed(() => {
    const seen = new Set<string>();
    return this.columns().flatMap((c) => {
      const p = c.property;
      if (
        typeof p !== 'string' ||
        p === '' ||
        c.columnSettings?.sortable !== true ||
        seen.has(p)
      )
        return [];
      seen.add(p);
      return [{ property: p, label: c.label || p }];
    });
  });

  protected readonly activeSortProperty = computed(() => {
    const p = this.sortState()?.property;
    return p !== undefined && this.sortOptions().some((o) => o.property === p)
      ? p
      : null;
  });

  // Sort state restricted to sortable columns; anything else is treated as "Not Sorted".
  protected readonly activeSort = computed(() =>
    this.activeSortProperty() === null ? null : this.sortState(),
  );

  // The sort settings dialog is re-created after every close, so each open starts from the applied sort.
  protected readonly dialogVersion = signal(0);

  /**
   * Opens the sort settings dialog. Angular Elements hosts should use this instead of
   * re-setting `sortSettingsOpen = true`, which is ignored when the host's last written value was already `true`.
   */
  openSortSettings(): void {
    this.sortSettingsOpen.set(true);
  }

  protected onSortSettingsClose(): void {
    this.sortSettingsOpen.set(false);
    this.dialogVersion.update((v) => v + 1);
  }

  errorIllustration = computed(() => {
    const error = this.error();
    switch (error?.status) {
      case 403: {
        return 'tnt/UnsuccessfulAuth';
      }
      default: {
        return 'UnableToLoad';
      }
    }
  });

  columnTrackBy = (column: TableFieldDefinition, index: number) =>
    column.property ?? column.value ?? index;
  rowTrackBy = (_index: number, item: T): unknown =>
    getResourceValueByJsonPath(item, { property: this.trackByPath() }) ??
    _index;
  viewColumns = computed(() => processGroupFields(this.columns()));
  protected readonly isCardAppearance = computed(
    () => this.appearance() === 'card',
  );

  protected sortIndicator(
    c: ProcessedTableFieldDefinition,
  ): 'Ascending' | 'Descending' | 'None' {
    if (c.group || c.property !== this.activeSortProperty()) return 'None';
    return this.activeSort()!.ascending ? 'Ascending' : 'Descending';
  }

  protected openSortMenu(event: Event): void {
    this.sortMenuOpener.set(event.currentTarget as HTMLElement);
  }

  protected onSortMenuItemClick(
    event: UI5CustomEvent<Ui5Menu, 'item-click'>,
  ): void {
    const property = this.activeSortProperty();
    if (!property) return;
    this.emitSort({
      property,
      ascending:
        event.detail.item.getAttribute('data-sort-direction') === 'ascending',
    });
  }

  protected onSortMenuClose(): void {
    this.sortMenuOpener.set(null);
  }

  protected onSortSettingsConfirm(
    event: UI5CustomEvent<Ui5ViewSettingsDialog, 'confirm'>,
  ): void {
    const property = event.detail.sortByItem?.getAttribute('data-property');
    this.emitSort(
      property ? { property, ascending: !event.detail.sortDescending } : null,
    );
  }

  private emitSort(next: TableSortState | null): void {
    const cur = this.activeSort();
    if (cur?.property === next?.property && cur?.ascending === next?.ascending)
      return;
    this.sortChange.emit(next);
  }

  onRowClick(item: T): void {
    if (!this.isCardAppearance() && item.isAvailable !== false) {
      this.tableRowClicked.emit(item);
    }
  }

  isPagerMode = computed(() => this.loadMode() === 'pager');
  knowsTotal = computed(() => this.totalItemsCount() !== undefined);
  hasResults = computed(() => (this.totalItemsCount() ?? 0) > 0);
  totalPages = computed(() =>
    Math.max(
      1,
      Math.ceil((this.totalItemsCount() ?? 0) / this.paginationLimit()),
    ),
  );
  canPrev = computed(() => this.currentPage() > 1);
  canNext = computed(() =>
    this.knowsTotal()
      ? this.hasResults() && this.currentPage() < this.totalPages()
      : this.hasMore(),
  );

  pageButtons = computed<(number | 'ellipsis')[]>(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    if (total <= 9) return Array.from({ length: total }, (_, i) => i + 1);

    // Always exactly 9 slots: [1] [leftSlot] [w1] [w2] [w3] [w4] [w5] [rightSlot] [N]
    // The middle window of 5 pages is centred on `current`, clamped so it
    // never overlaps page 1 or page N (window lives in [2 … N-1]).
    const windowStart = Math.min(Math.max(current - 2, 2), total - 5);
    const [w1, w2, w3, w4, w5] = [
      windowStart,
      windowStart + 1,
      windowStart + 2,
      windowStart + 3,
      windowStart + 4,
    ];

    if (w1 === 2) {
      // Near the start — window is adjacent to page 1: 1 2 3 4 5 6 7 … N
      const rightSlot: number | 'ellipsis' =
        w5 === total - 1 ? total - 1 : 'ellipsis';
      return [1, w1, w2, w3, w4, w5, w5 + 1, rightSlot, total];
    }
    if (w5 === total - 1) {
      // Near the end — window is adjacent to page N: 1 … N-6 N-5 N-4 N-3 N-2 N-1 N
      const leftSlot: number | 'ellipsis' = w1 - 1 === 2 ? 2 : 'ellipsis';
      return [1, leftSlot, w1 - 1, w1, w2, w3, w4, w5, total];
    }
    // Middle — gaps on both sides: 1 … w1 w2 w3 w4 w5 … N
    return [1, 'ellipsis', w1, w2, w3, w4, w5, 'ellipsis', total];
  });

  goToPage(page: number): void {
    const maxPage = this.knowsTotal() ? this.totalPages() : Infinity;
    const target = Math.min(Math.max(1, page), maxPage);
    if (target !== this.currentPage()) {
      this.pageChange.emit(target);
    }
  }

  prevPage() {
    this.goToPage(this.currentPage() - 1);
  }
  nextPage() {
    this.goToPage(this.currentPage() + 1);
  }
  firstPage() {
    this.goToPage(1);
  }
  lastPage() {
    this.goToPage(this.totalPages());
  }
}
