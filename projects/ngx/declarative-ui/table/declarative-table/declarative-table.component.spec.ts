import { TableErrorConfig } from '../../models';
import { ResourceField } from '../../resource-field/resource-field.component';
import {
  GenericResource,
  ResourceFieldButtonClickEvent,
  TableFieldDefinition,
  TableSortState,
  TableSortTexts,
} from '../models';
import { DeclarativeTable } from './declarative-table.component';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Table } from '@fundamental-ngx/ui5-webcomponents/table';
import type TableElement from '@ui5/webcomponents/dist/Table.js';
import type TableHeaderCellElement from '@ui5/webcomponents/dist/TableHeaderCell.js';
import type TableHeaderRowElement from '@ui5/webcomponents/dist/TableHeaderRow.js';
import type TableRowElement from '@ui5/webcomponents/dist/TableRow.js';
import { axe } from 'vitest-axe';

type Fixture = ComponentFixture<DeclarativeTable<GenericResource>>;
type Comp = DeclarativeTable<GenericResource>;

function setup(opts: {
  columns: TableFieldDefinition[];
  resources?: GenericResource[];
  trackByPath?: string;
  totalItemsCount?: number;
  paginationLimit?: number;
  hasMore?: boolean;
  loadMode?: 'scroll' | 'button' | 'pager' | undefined;
  loadMoreButtonText?: string;
  height?: number;
  currentPage?: number;
  permissions?: Record<string, string[]>;
  loading?: boolean;
  loadingDelay?: number;
  error?: TableErrorConfig | null;
  sortState?: TableSortState | null;
  sortSettingsOpen?: boolean;
  sortTexts?: Partial<TableSortTexts>;
}): { fixture: Fixture; component: Comp } {
  const fixture: Fixture = TestBed.createComponent(
    DeclarativeTable as unknown as typeof DeclarativeTable<GenericResource>,
  );
  const component = fixture.componentInstance;
  fixture.componentRef.setInput('columns', opts.columns);
  fixture.componentRef.setInput('resources', opts.resources ?? []);
  if (opts.trackByPath !== undefined)
    fixture.componentRef.setInput('trackByPath', opts.trackByPath);
  if (opts.totalItemsCount !== undefined)
    fixture.componentRef.setInput('totalItemsCount', opts.totalItemsCount);
  if (opts.paginationLimit !== undefined)
    fixture.componentRef.setInput('paginationLimit', opts.paginationLimit);
  if (opts.hasMore !== undefined)
    fixture.componentRef.setInput('hasMore', opts.hasMore);
  if (opts.loadMode !== undefined)
    fixture.componentRef.setInput('loadMode', opts.loadMode);
  if (opts.loadMoreButtonText !== undefined)
    fixture.componentRef.setInput(
      'loadMoreButtonText',
      opts.loadMoreButtonText,
    );
  if (opts.height !== undefined)
    fixture.componentRef.setInput('height', opts.height);
  if (opts.currentPage !== undefined)
    fixture.componentRef.setInput('currentPage', opts.currentPage);
  if (opts.permissions !== undefined)
    fixture.componentRef.setInput('permissions', opts.permissions);
  if (opts.loading !== undefined)
    fixture.componentRef.setInput('loading', opts.loading);
  if (opts.loadingDelay !== undefined)
    fixture.componentRef.setInput('loadingDelay', opts.loadingDelay);
  if (opts.error !== undefined)
    fixture.componentRef.setInput('error', opts.error);
  if (opts.sortState !== undefined)
    fixture.componentRef.setInput('sortState', opts.sortState);
  if (opts.sortSettingsOpen !== undefined)
    fixture.componentRef.setInput('sortSettingsOpen', opts.sortSettingsOpen);
  if (opts.sortTexts !== undefined)
    fixture.componentRef.setInput('sortTexts', opts.sortTexts);
  fixture.detectChanges();
  return { fixture, component };
}

function root(fixture: Fixture): ShadowRoot | HTMLElement {
  return fixture.nativeElement.shadowRoot ?? fixture.nativeElement;
}

function el(fixture: Fixture, testId: string): Element | null {
  return root(fixture).querySelector(`[data-testid="${testId}"]`);
}

describe('DeclarativeTable', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [
        DeclarativeTable as unknown as typeof DeclarativeTable<GenericResource>,
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('column headers', () => {
    it('keeps valid UI5 grid tracks for columns without responsive settings', () => {
      const { fixture } = setup({
        columns: [
          { property: 'name', label: 'Name' },
          {
            property: 'displayName',
            label: 'Display name',
            uiSettings: { columnWidth: '40%' },
          },
          { property: 'type', group: { name: 'details' } },
        ],
        resources: [{ id: 'a', name: 'a', displayName: 'b', type: 'account' }],
      });
      const table = el(fixture, 'generic-table') as TableElement;
      // jsdom does not distribute UI5 slots; connect the rendered elements
      // before exercising UI5's actual grid-track calculation.
      const headerRow = root(fixture).querySelector(
        'ui5-table-header-row',
      ) as TableHeaderRowElement;
      headerRow.cells.push(
        ...headerRow.querySelectorAll<TableHeaderCellElement>(
          'ui5-table-header-cell',
        ),
      );
      Object.defineProperty(table, 'headerRow', { value: [headerRow] });
      const configuredTracks = table._gridTemplateColumns;
      // Compare with native UI5's omitted-minWidth behavior. This also avoids
      // relying on jsdom's different validation of CSS auto column widths.
      headerRow.cells.forEach((header) => {
        header.minWidth = undefined;
      });
      expect(configuredTracks).toBe(table._gridTemplateColumns);
      expect(configuredTracks).not.toMatch(/(?:minmax|max)\(\s*,/);
    });

    it('defaults to scrolling and updates the overflow mode at runtime', () => {
      const { fixture } = setup({ columns: [] });
      const table = el(fixture, 'generic-table') as TableElement;
      expect(table.overflowMode).toBe('Scroll');
      fixture.componentRef.setInput('overflowMode', 'Popin');
      fixture.detectChanges();
      expect(table.overflowMode).toBe('Popin');
      fixture.componentRef.setInput('overflowMode', 'Scroll');
      fixture.detectChanges();
      expect(table.overflowMode).toBe('Scroll');
    });

    it('passes responsive settings to regular and grouped columns and clears removed settings', () => {
      const columnSettings = {
        minWidth: '12rem',
        importance: 10,
        popinText: 'Details',
        popinHidden: true,
      };
      const { fixture } = setup({
        columns: [
          { property: 'name', label: 'Name', columnSettings },
          {
            property: 'city',
            group: { name: 'location', label: 'Location' },
            columnSettings,
          },
          {
            property: 'country',
            group: { name: 'location' },
            columnSettings: { importance: 99 },
          },
        ],
      });
      for (const testId of [
        'generic-table-header-name',
        'generic-table-header-location',
      ]) {
        const header = el(fixture, testId) as TableHeaderCellElement;
        expect(header.minWidth).toBe('12rem');
        expect(header.importance).toBe(10);
        expect(header.popinText).toBe('Details');
        expect(header.popinHidden).toBe(true);
      }
      fixture.componentRef.setInput('columns', [
        { property: 'name', label: 'Name' },
        { property: 'city', group: { name: 'location', label: 'Location' } },
        { property: 'other', group: { name: 'fallback' } },
      ]);
      fixture.detectChanges();
      const header = el(
        fixture,
        'generic-table-header-name',
      ) as TableHeaderCellElement;
      expect(header.minWidth).toBe('3rem');
      expect(header.importance).toBe(0);
      expect(header.popinHidden).toBe(false);
      expect(header.popinText).toBe('Name');
      expect(
        (el(fixture, 'generic-table-header-location') as TableHeaderCellElement)
          .popinText,
      ).toBe('Location');
      expect(
        (el(fixture, 'generic-table-header-fallback') as TableHeaderCellElement)
          .popinText,
      ).toBe('fallback');
    });

    it('supports legacy columnWidth and gives columnSettings.width precedence', () => {
      const legacy = {
        columnWidth: '25%',
      };
      const { fixture } = setup({
        columns: [
          { property: 'name', label: 'Name', uiSettings: legacy },
          { property: 'city', group: { name: 'location' }, uiSettings: legacy },
        ],
      });
      const headers = [
        'generic-table-header-name',
        'generic-table-header-location',
      ].map((testId) => el(fixture, testId) as TableHeaderCellElement);
      for (const header of headers) {
        expect(header.width).toBe('25%');
        expect(header.minWidth).toBe('3rem');
        expect(header.popinHidden).toBe(false);
        expect(header.importance).toBe(0);
      }
      expect(headers[0].popinText).toBe('Name');
      expect(headers[1].popinText).toBe('location');
      const columnSettings = {
        width: '40%',
        minWidth: '16rem',
        importance: 0,
        popinText: '',
        popinHidden: false,
      };
      fixture.componentRef.setInput('columns', [
        { property: 'name', label: 'Name', uiSettings: legacy, columnSettings },
        {
          property: 'city',
          group: { name: 'location' },
          uiSettings: legacy,
          columnSettings,
        },
      ]);
      fixture.detectChanges();
      for (const header of headers) {
        expect(header.width).toBe('40%');
        expect(header.minWidth).toBe('16rem');
        expect(header.popinText).toBe('');
        expect(header.popinHidden).toBe(false);
        expect(header.importance).toBe(0);
      }
      fixture.componentRef.setInput('columns', [
        {
          property: 'name',
          label: 'Name',
          uiSettings: legacy,
          columnSettings: { importance: 5 },
        },
      ]);
      fixture.detectChanges();
      expect(headers[0].width).toBe('25%');
      expect(headers[0].minWidth).toBe('3rem');
      expect(headers[0].popinText).toBe('Name');
      expect(headers[0].popinHidden).toBe(false);
      expect(headers[0].importance).toBe(5);
    });

    it('renders a header cell for each column', () => {
      const { fixture } = setup({
        columns: [
          { property: 'name', label: 'Name' },
          { property: 'status', label: 'Status' },
        ],
      });
      expect(el(fixture, 'generic-table-header-name')).not.toBeNull();
      expect(el(fixture, 'generic-table-header-status')).not.toBeNull();
    });

    it('renders group header with group label and test-id from group name', () => {
      const { fixture } = setup({
        columns: [
          {
            property: 'city',
            label: 'City',
            group: { name: 'location', label: 'Location' },
          },
          {
            property: 'country',
            label: 'Country',
            group: { name: 'location', label: 'Location' },
          },
        ],
      });
      const header = el(fixture, 'generic-table-header-location');
      expect(header).not.toBeNull();
      expect(header?.textContent?.trim()).toBe('Location');
    });

    it('renders group header with group name when no label', () => {
      const { fixture } = setup({
        columns: [{ property: 'city', group: { name: 'location' } }],
      });
      const header = el(fixture, 'generic-table-header-location');
      expect(header?.textContent?.trim()).toBe('location');
    });

    it('renders column header with label text', () => {
      const { fixture } = setup({
        columns: [{ property: 'name', label: 'Full Name' }],
      });
      const header = el(fixture, 'generic-table-header-name');
      expect(header?.textContent?.trim()).toBe('Full Name');
    });
  });

  describe('no-data state', () => {
    it('renders no-data illustrated message when resources is empty', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        resources: [],
      });
      expect(el(fixture, 'generic-table-view-nodata')).not.toBeNull();
    });

    it('does not render no-data message when resources exist', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        resources: [{ id: '1', name: 'Alice' }],
      });
      expect(el(fixture, 'generic-table-view-nodata')).toBeNull();
    });
  });

  describe('loading and error states', () => {
    it('forwards loading and loadingDelay to the ui5 table', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        loading: true,
        loadingDelay: 250,
      });
      const table = fixture.debugElement.query(By.directive(Table))
        .componentInstance as Table;

      expect(table.loading()).toBe(true);
      expect(table.loadingDelay()).toBe(250);
      expect(el(fixture, 'generic-table-view-loading')).not.toBeNull();
      expect(el(fixture, 'generic-table-view-nodata')).toBeNull();
      expect(
        (root(fixture).querySelector('.pagination-footer') as HTMLElement)
          .hidden,
      ).toBe(true);
    });

    it('blocks load controls while a request is in progress', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        resources: [{ id: '1', name: 'Alice' }],
        hasMore: true,
        loading: true,
      });

      expect(el(fixture, 'generic-table-growing')).toBeNull();
      expect(
        fixture.debugElement
          .query(By.css('ui5-select'))
          .componentInstance.disabled(),
      ).toBe(true);
    });

    it('renders the error state instead of rows or no-data content', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        resources: [{ id: '1', name: 'Alice' }],
        error: {},
      });

      expect(el(fixture, 'generic-table-view-error')).not.toBeNull();
      expect(el(fixture, 'generic-table-row-0')).toBeNull();
      expect(el(fixture, 'generic-table-view-nodata')).toBeNull();
      expect(
        (root(fixture).querySelector('.pagination-footer') as HTMLElement)
          .hidden,
      ).toBe(true);
    });

    it('gives the error state precedence over loading', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        loading: true,
        error: {},
      });
      const table = fixture.debugElement.query(By.directive(Table))
        .componentInstance as Table;

      expect(table.loading()).toBe(false);
      expect(el(fixture, 'generic-table-view-error')).not.toBeNull();
    });

    it('emits retry when the retry button is clicked', () => {
      const { fixture, component } = setup({
        columns: [{ property: 'name' }],
        error: { withRetryButton: true },
      });
      const emitted: void[] = [];
      component.retry.subscribe(() => emitted.push(undefined));

      (el(fixture, 'generic-table-retry') as HTMLElement).click();

      expect(emitted).toHaveLength(1);
    });

    it('shows retry button only when withRetryButton is true', () => {
      const { fixture: withBtn } = setup({
        columns: [{ property: 'name' }],
        error: { withRetryButton: true },
      });
      expect(el(withBtn, 'generic-table-retry')).not.toBeNull();

      const { fixture: withoutBtn } = setup({
        columns: [{ property: 'name' }],
        error: {},
      });
      expect(el(withoutBtn, 'generic-table-retry')).toBeNull();
    });

    it('renders error title when error.title is set', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        error: { title: 'Something went wrong' },
      });
      const titleEl = el(fixture, 'generic-table-error-title');
      expect(titleEl).not.toBeNull();
      expect(titleEl?.textContent?.trim()).toBe('Something went wrong');
    });

    it('does not render error title when error.title is absent', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        error: {},
      });
      expect(el(fixture, 'generic-table-error-title')).toBeNull();
    });

    it('renders error message when error.message is set', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        error: { message: 'Failed to fetch data' },
      });
      const shadowRoot = root(fixture);
      expect(shadowRoot.textContent).toContain('Failed to fetch data');
    });

    it('uses tnt/UnsuccessfulAuth illustration for 403 errors', () => {
      const { component } = setup({
        columns: [{ property: 'name' }],
        error: { status: 403 },
      });
      expect(component.errorIllustration()).toBe('tnt/UnsuccessfulAuth');
    });

    it('uses UnableToLoad illustration for non-403 errors', () => {
      const { component } = setup({
        columns: [{ property: 'name' }],
        error: { status: 500 },
      });
      expect(component.errorIllustration()).toBe('UnableToLoad');
    });

    it('uses UnableToLoad illustration when error has no status', () => {
      const { component } = setup({
        columns: [{ property: 'name' }],
        error: {},
      });
      expect(component.errorIllustration()).toBe('UnableToLoad');
    });

    it('errorIllustration returns UnableToLoad when error is null', () => {
      const { component } = setup({
        columns: [{ property: 'name' }],
      });
      expect(component.errorIllustration()).toBe('UnableToLoad');
    });
  });

  describe('row rendering', () => {
    it('renders a row for each resource', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        resources: [
          { id: '1', name: 'Alice' },
          { id: '2', name: 'Bob' },
        ],
      });
      expect(el(fixture, 'generic-table-row-0')).not.toBeNull();
      expect(el(fixture, 'generic-table-row-1')).not.toBeNull();
    });

    it('renders cells with correct test-ids', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }, { property: 'status' }],
        resources: [{ id: '1', name: 'Alice', status: 'Active' }],
      });
      expect(el(fixture, 'generic-table-cell-0-name')).not.toBeNull();
      expect(el(fixture, 'generic-table-cell-0-status')).not.toBeNull();
    });

    it('marks row as disabled when isAvailable is false', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        resources: [{ id: '1', name: 'Alice', isAvailable: false }],
      });
      const row = el(fixture, 'generic-table-row-0');
      expect(row?.classList.contains('disabled')).toBe(true);
    });

    it('does not mark row as disabled when isAvailable is true', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        resources: [{ id: '1', name: 'Alice', isAvailable: true }],
      });
      const row = el(fixture, 'generic-table-row-0');
      expect(row?.classList.contains('disabled')).toBe(false);
    });
  });

  describe('group columns', () => {
    it('renders group cell with sub-field test-ids using group name', () => {
      // cell test-id: 'generic-table-cell-{i}-{column.group.name}-{field.property}'
      // => 'generic-table-cell-0-location-city' and 'generic-table-cell-0-location-country'
      const { fixture } = setup({
        columns: [
          { property: 'city', group: { name: 'location' } },
          { property: 'country', group: { name: 'location' } },
        ],
        resources: [{ id: '1', city: 'Berlin', country: 'Germany' }],
      });
      expect(el(fixture, 'generic-table-cell-0-location-city')).not.toBeNull();
      expect(
        el(fixture, 'generic-table-cell-0-location-country'),
      ).not.toBeNull();
    });

    it('renders field label inside group cell when label is set', () => {
      const { fixture } = setup({
        columns: [
          { property: 'city', label: 'City', group: { name: 'location' } },
        ],
        resources: [{ id: '1', city: 'Berlin' }],
      });
      const cell = el(fixture, 'generic-table-cell-0-location-city');
      expect(cell?.textContent).toContain('City:');
    });
  });

  describe('tableRowClicked output', () => {
    it('emits tableRowClicked with resource on row click', () => {
      const resource = { id: '1', name: 'Alice' };
      const { fixture, component } = setup({
        columns: [{ property: 'name' }],
        resources: [resource],
      });

      const emitted: unknown[] = [];
      component.tableRowClicked.subscribe((e) => emitted.push(e));

      const row = el(fixture, 'generic-table-row-0') as HTMLElement;
      row?.click();
      fixture.detectChanges();

      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toEqual(resource);
    });

    it('does not emit tableRowClicked for an unavailable resource', () => {
      const resource = {
        id: '1',
        name: 'Alice',
        isAvailable: false,
      };
      const { fixture, component } = setup({
        columns: [{ property: 'name' }],
        resources: [resource],
      });

      const emitted: unknown[] = [];
      component.tableRowClicked.subscribe((event) => emitted.push(event));

      const row = el(fixture, 'generic-table-row-0') as HTMLElement;
      row.click();

      expect(emitted).toHaveLength(0);
    });
  });

  it.each(['button', 'pager'] as const)(
    'shows all card rows without interaction or %s controls',
    (loadMode) => {
      const { fixture, component } = setup({
        columns: [{ property: 'name' }],
        resources: [
          { id: '1', name: 'Alice' },
          { id: '2', name: 'Bob' },
        ],
        totalItemsCount: 10,
        paginationLimit: 1,
        hasMore: true,
        loadMode,
      });
      fixture.componentRef.setInput('appearance', 'card');
      fixture.detectChanges();

      const onRowClick = vi.fn();
      component.tableRowClicked.subscribe(onRowClick);
      const firstRow = el(fixture, 'generic-table-row-0') as TableRowElement;
      expect(firstRow.interactive).toBe(false);
      firstRow.click();

      expect(onRowClick).not.toHaveBeenCalled();
      expect(el(fixture, 'generic-table-row-1')).not.toBeNull();
      expect(root(fixture).querySelector('.pagination-footer')).toBeNull();
      expect(el(fixture, 'generic-table-growing')).toBeNull();
    },
  );

  describe('buttonClick output', () => {
    it('bubbles buttonClick from resource-field', () => {
      const field: TableFieldDefinition = {
        property: 'action',
        uiSettings: {
          displayAs: 'button',
          buttonSettings: { text: 'Go', action: 'navigate' },
        },
      };
      const resource = { id: '1', action: 'go' };
      const { fixture, component } = setup({
        columns: [field],
        resources: [resource],
      });

      const emitted: ResourceFieldButtonClickEvent<GenericResource>[] = [];
      component.buttonClick.subscribe((e) => emitted.push(e));

      // The button lives inside resource-field's shadow root, unreachable via DOM
      // querySelector in jsdom. Get the ResourceField instance directly
      // and invoke its buttonClicked method to test the event chain.
      const resourceFieldDe = fixture.debugElement.query(
        By.directive(ResourceField),
      );
      const resourceFieldComp: ResourceField<
        GenericResource,
        TableFieldDefinition
      > = resourceFieldDe.componentInstance;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- accessing protected method for testing
      (resourceFieldComp as any).buttonClicked(new MouseEvent('click'));
      fixture.detectChanges();

      expect(emitted).toHaveLength(1);
      expect(emitted[0].field).toEqual(field);
      expect(emitted[0].resource).toEqual(resource);
    });
  });

  describe('hasMore / table-growing', () => {
    it('renders ui5-table-growing when hasMore is true', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        resources: [{ id: '1', name: 'Alice' }],
        hasMore: true,
      });
      expect(root(fixture).querySelector('ui5-table-growing')).not.toBeNull();
    });

    it('does not render ui5-table-growing when hasMore is false', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        resources: [{ id: '1', name: 'Alice' }],
        hasMore: false,
      });
      expect(root(fixture).querySelector('ui5-table-growing')).toBeNull();
    });

    it('exposes loadMoreResources as output', () => {
      const { component } = setup({
        columns: [{ property: 'name' }],
        resources: [],
        hasMore: true,
      });
      expect(typeof component.loadMoreResources.emit).toBe('function');
      expect(typeof component.loadMoreResources.subscribe).toBe('function');
    });
  });

  describe('pagination footer', () => {
    it('displays loaded count vs total', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        resources: [
          { id: '1', name: 'Alice' },
          { id: '2', name: 'Bob' },
        ],
        totalItemsCount: 10,
      });
      const text = root(fixture).textContent;
      expect(text).toContain('2 / 10');
    });

    it('emits paginationLimitChanged when select fires change event with value 50', () => {
      const { fixture, component } = setup({
        columns: [{ property: 'name' }],
        resources: [],
        paginationLimit: 5,
      });

      const emitted: number[] = [];
      component.paginationLimitChanged.subscribe((v) => emitted.push(v));

      const select = root(fixture).querySelector(
        'ui5-select',
      ) as HTMLElement & { value: string };
      if (select) {
        Object.defineProperty(select, 'value', {
          value: '50',
          configurable: true,
        });
        select.dispatchEvent(new Event('change'));
        fixture.detectChanges();
      }

      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toBe(50);
    });
  });

  describe('viewColumns computed', () => {
    it('collapses grouped fields into single column entry', () => {
      const { component } = setup({
        columns: [
          { property: 'city', group: { name: 'location' } },
          { property: 'country', group: { name: 'location' } },
          { property: 'name' },
        ],
      });
      const cols = component.viewColumns();
      expect(cols).toHaveLength(2);
      expect(cols[0].group?.fields).toHaveLength(2);
      expect(cols[1].property).toBe('name');
    });
  });

  describe('rowTrackBy', () => {
    it('returns id field value by default', () => {
      const { component } = setup({
        columns: [{ property: 'name' }],
        resources: [{ id: 'abc', name: 'Alice' }],
      });
      const result = component.rowTrackBy(0, { id: 'abc', name: 'Alice' });
      expect(result).toBe('abc');
    });

    it('returns value from custom trackByPath', () => {
      const { component } = setup({
        columns: [{ property: 'name' }],
        resources: [{ id: '1', metadata: { name: 'pod-1' } }],
        trackByPath: 'metadata.name',
      });
      const result = component.rowTrackBy(0, {
        id: '1',
        metadata: { name: 'pod-1' },
      });
      expect(result).toBe('pod-1');
    });

    it('falls back to index when trackByPath resolves to undefined', () => {
      const { component } = setup({
        columns: [{ property: 'name' }],
        resources: [{ name: 'Alice' }],
        trackByPath: 'nonexistent',
      });
      const result = component.rowTrackBy(3, { name: 'Alice' });
      expect(result).toBe(3);
    });

    it('works for resources without an id field', () => {
      const { component } = setup({
        columns: [{ property: 'name' }],
        resources: [{ name: 'Alice' }],
      });
      const result = component.rowTrackBy(0, { name: 'Alice' });
      expect(result).toBe(0);
    });
  });

  describe('height input', () => {
    it('applies height style to ui5-table when height is provided', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        height: 300,
      });
      const tableEl = el(fixture, 'generic-table') as HTMLElement;
      expect(tableEl.style.height).toBe('300px');
    });

    it('does not apply height style when height is not provided', () => {
      const { fixture } = setup({ columns: [{ property: 'name' }] });
      const tableEl = el(fixture, 'generic-table') as HTMLElement;
      expect(tableEl.style.height).toBeFalsy();
    });

    it('accepts height via input signal', () => {
      const { component } = setup({
        columns: [{ property: 'name' }],
        height: 400,
      });
      expect(component.height()).toBe(400);
    });
  });

  describe('sticky header row', () => {
    function stickyOf(fixture: Fixture): boolean {
      return (
        root(fixture).querySelector('ui5-table-header-row') as HTMLElement & {
          sticky: boolean;
        }
      ).sticky;
    }

    it('keeps the header row sticky with a fixed height and scroll loading', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        loadMode: 'scroll',
        height: 300,
      });
      expect(stickyOf(fixture)).toBe(true);
    });

    it('keeps the header row sticky with button loading', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        height: 300,
      });
      expect(stickyOf(fixture)).toBe(true);
    });

    it('keeps the header row sticky when no height is set, so a height-constrained container still pins it', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        loadMode: 'scroll',
      });
      expect(stickyOf(fixture)).toBe(true);
    });
  });

  describe('loadMode input', () => {
    it('defaults to button', () => {
      const { component } = setup({ columns: [{ property: 'name' }] });
      expect(component.loadMode()).toBe('button');
    });

    it('maps scroll to the Scroll ui5-table-growing mode when hasMore is true', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        resources: [{ id: '1' }],
        hasMore: true,
        loadMode: 'scroll',
      });
      const growingDe = fixture.debugElement.query(By.css('ui5-table-growing'));
      expect(growingDe?.properties?.['mode']).toBe('Scroll');
    });

    it('maps button to the Button ui5-table-growing mode when hasMore is true', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        resources: [{ id: '1' }],
        hasMore: true,
        loadMode: 'button',
      });
      const growingDe = fixture.debugElement.query(By.css('ui5-table-growing'));
      expect(growingDe?.properties?.['mode']).toBe('Button');
    });

    it('does not render ui5-table-growing in pager mode even when hasMore is true', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        resources: [{ id: '1' }],
        hasMore: true,
        loadMode: 'pager',
      });
      expect(el(fixture, 'generic-table-growing')).toBeNull();
    });
  });

  describe('pager mode', () => {
    const pagerSetup = (overrides: Partial<Parameters<typeof setup>[0]> = {}) =>
      setup({
        columns: [{ property: 'name' }],
        resources: [{ id: '1' }, { id: '2' }],
        loadMode: 'pager',
        paginationLimit: 5,
        totalItemsCount: 12,
        currentPage: 1,
        ...overrides,
      });

    it('renders the pager only in pager mode', () => {
      const { fixture } = pagerSetup();
      expect(el(fixture, 'generic-table-pager')).not.toBeNull();
      expect(el(fixture, 'generic-table-pager-first')).not.toBeNull();
      expect(el(fixture, 'generic-table-pager-last')).not.toBeNull();

      const { fixture: grow } = setup({
        columns: [{ property: 'name' }],
        loadMode: 'button',
      });
      expect(el(grow, 'generic-table-pager')).toBeNull();
    });

    it('computes totalPages as ceil(totalItemsCount / paginationLimit)', () => {
      const { component } = pagerSetup({
        totalItemsCount: 12,
        paginationLimit: 5,
      });
      expect(component.totalPages()).toBe(3);
    });

    it.each([0, 1, 5])(
      'hides navigation for %i known results while retaining the footer controls',
      (totalItemsCount) => {
        const { fixture } = pagerSetup({
          resources: totalItemsCount === 0 ? [] : [{ id: '1' }],
          totalItemsCount,
        });

        expect(el(fixture, 'generic-table-pager')).toBeNull();
        expect(el(fixture, 'generic-table-pagination-select')).not.toBeNull();
        expect(
          el(fixture, 'generic-table-item-count')?.textContent?.trim(),
        ).toBe(`${totalItemsCount} Results`);
      },
    );

    it('updates navigation when the total and page limit cross the one-page boundary', () => {
      const { fixture } = pagerSetup({ totalItemsCount: 5 });
      expect(el(fixture, 'generic-table-pager')).toBeNull();

      fixture.componentRef.setInput('totalItemsCount', 12);
      fixture.detectChanges();

      expect(el(fixture, 'generic-table-pager')).not.toBeNull();
      expect(root(fixture).querySelectorAll('.pager__page').length).toBe(3);
      expect(
        el(fixture, 'generic-table-pager-page-1')?.classList.contains(
          'pager__page--active',
        ),
      ).toBe(true);

      fixture.componentRef.setInput('paginationLimit', 20);
      fixture.detectChanges();

      expect(el(fixture, 'generic-table-pager')).toBeNull();
    });

    it('shows the current page as an active page button', () => {
      const { fixture } = pagerSetup({
        currentPage: 2,
        totalItemsCount: 12,
        paginationLimit: 5,
      });
      const activePage = el(
        fixture,
        'generic-table-pager-page-2',
      ) as HTMLElement & {
        disabled: boolean;
      };
      expect(activePage).not.toBeNull();
      expect(activePage.disabled).toBe(true);
      expect(activePage.classList.contains('pager__page--active')).toBe(true);

      fixture.componentRef.setInput('loading', true);
      fixture.detectChanges();

      for (const page of root(fixture).querySelectorAll<HTMLButtonElement>(
        '.pager__page',
      )) {
        expect(page.disabled).toBe(true);
      }
      expect(activePage.classList.contains('pager__page--active')).toBe(true);
      expect(
        (root(fixture).querySelector('.pagination-footer') as HTMLElement)
          .hidden,
      ).toBe(false);
    });

    it('disables previous on the first page', () => {
      const { fixture } = pagerSetup({ currentPage: 1 });
      // canPrev is false on page 1 regardless of totalItemsCount
      const prev = el(fixture, 'generic-table-pager-prev') as HTMLElement & {
        disabled: boolean;
      };
      expect(prev.disabled).toBe(true);
    });

    it('disables next on the last page', () => {
      const { fixture } = pagerSetup({
        currentPage: 3,
        totalItemsCount: 12,
        paginationLimit: 5,
      });
      const next = el(fixture, 'generic-table-pager-next') as HTMLElement & {
        disabled: boolean;
      };
      expect(next.disabled).toBe(true);
    });

    it('emits pageChange with the target page for each control', () => {
      const { component } = pagerSetup({
        currentPage: 2,
        totalItemsCount: 12,
        paginationLimit: 5,
      });
      const emitted: number[] = [];
      component.pageChange.subscribe((n) => emitted.push(n));

      component.firstPage();
      component.prevPage();
      component.nextPage();
      component.lastPage();

      expect(emitted).toEqual([1, 1, 3, 3]);
    });

    it('does not emit when already at the boundary', () => {
      const { component } = pagerSetup({
        currentPage: 1,
        totalItemsCount: 12,
        paginationLimit: 5,
      });
      const emitted: number[] = [];
      component.pageChange.subscribe((n) => emitted.push(n));

      component.firstPage();
      component.prevPage();

      expect(emitted).toEqual([]);
    });

    it('clamps out-of-range page requests to totalPages when total is known', () => {
      const { component } = pagerSetup({
        currentPage: 1,
        totalItemsCount: 12,
        paginationLimit: 5,
      });
      const emitted: number[] = [];
      component.pageChange.subscribe((n) => emitted.push(n));

      component.goToPage(99);

      expect(emitted).toEqual([3]);
    });

    it('hides all arrows and prevents navigation when there are no results', () => {
      const { fixture, component } = pagerSetup({
        resources: [],
        totalItemsCount: 0,
        currentPage: 1,
      });

      const ids = ['first', 'prev', 'next', 'last'];
      for (const id of ids) {
        expect(el(fixture, `generic-table-pager-${id}`)).toBeNull();
      }
      expect(component.canPrev()).toBe(false);
      expect(component.canNext()).toBe(false);
    });

    it('renders the total item count as "<n> Results" in pager mode', () => {
      const { fixture } = pagerSetup({ totalItemsCount: 145 });
      expect(
        el(fixture, 'generic-table-item-count')
          ?.textContent?.replace(/\s+/g, ' ')
          .trim(),
      ).toBe('145 Results');
    });

    it('shows "0 Results" when there are no results', () => {
      const { fixture } = pagerSetup({ resources: [], totalItemsCount: 0 });
      expect(
        el(fixture, 'generic-table-item-count')
          ?.textContent?.replace(/\s+/g, ' ')
          .trim(),
      ).toBe('0 Results');
    });

    describe('cursor-based mode (totalItemsCount undefined)', () => {
      const cursorSetup = (
        overrides: Partial<Parameters<typeof setup>[0]> = {},
      ) =>
        setup({
          columns: [{ property: 'name' }],
          resources: [{ id: '1' }, { id: '2' }],
          loadMode: 'pager',
          paginationLimit: 5,
          currentPage: 2,
          // totalItemsCount intentionally omitted
          ...overrides,
        });

      it.each([false, true])(
        'hides navigation when the total is unknown and hasMore is %s',
        (hasMore) => {
          const { fixture } = cursorSetup({ hasMore });
          expect(el(fixture, 'generic-table-pager')).toBeNull();
          expect(el(fixture, 'generic-table-pagination-select')).not.toBeNull();
        },
      );

      it('hides the item count panel when totalItemsCount is undefined', () => {
        const { fixture } = cursorSetup();
        expect(el(fixture, 'generic-table-item-count')).toBeNull();
      });

      it('enables next when hasMore is true', () => {
        const { component } = cursorSetup({ hasMore: true });
        expect(component.canNext()).toBe(true);
      });

      it('disables next when hasMore is false', () => {
        const { component } = cursorSetup({ hasMore: false });
        expect(component.canNext()).toBe(false);
      });

      it('enables prev when currentPage > 1', () => {
        const { component } = cursorSetup({ currentPage: 3 });
        expect(component.canPrev()).toBe(true);
      });

      it('disables prev on page 1', () => {
        const { component } = cursorSetup({ currentPage: 1 });
        expect(component.canPrev()).toBe(false);
      });

      it('does not clamp nextPage when total is unknown', () => {
        const { component } = cursorSetup({ currentPage: 99 });
        const emitted: number[] = [];
        component.pageChange.subscribe((n) => emitted.push(n));
        component.nextPage();
        expect(emitted).toEqual([100]);
      });
    });
  });

  describe('loadMoreButtonText input', () => {
    it('defaults to Load More', () => {
      const { component } = setup({ columns: [{ property: 'name' }] });
      expect(component.loadMoreButtonText()).toBe('Load More');
    });

    it('passes custom text to ui5-table-growing when hasMore is true', () => {
      const { fixture } = setup({
        columns: [{ property: 'name' }],
        resources: [{ id: '1' }],
        hasMore: true,
        loadMoreButtonText: 'Fetch More',
      });
      const growingDe = fixture.debugElement.query(By.css('ui5-table-growing'));
      expect(growingDe?.properties?.['text']).toBe('Fetch More');
    });
  });

  describe('permissions input threading', () => {
    it('accepts a permissions map via the permissions input', () => {
      const permissions = { 'ns/pod-1': ['delete', 'get'] };
      const { component } = setup({
        columns: [{ property: 'name' }],
        resources: [{ id: 'ns/pod-1', name: 'pod-1' }],
        permissions,
      });
      expect(component.permissions()).toBe(permissions);
    });

    it('permissions input defaults to undefined', () => {
      const { component } = setup({
        columns: [{ property: 'name' }],
      });
      expect(component.permissions()).toBeUndefined();
    });

    it('passes permissions down to each mfp-resource-field child', () => {
      const permissions = { 'ns/pod-1': ['delete'] };
      const { fixture } = setup({
        columns: [
          {
            property: 'name',
            requirePermission: 'delete',
          },
        ],
        resources: [{ id: 'ns/pod-1', name: 'pod-1' }],
        permissions,
      });
      const resourceFields = fixture.debugElement.queryAll(
        By.directive(ResourceField),
      );
      expect(resourceFields.length).toBeGreaterThan(0);
      // Every ResourceField instance must receive the same permissions map
      for (const de of resourceFields) {
        const comp: ResourceField<GenericResource, TableFieldDefinition> =
          de.componentInstance;
        expect(comp.permissions()).toBe(permissions);
      }
    });

    it('field with requirePermission is hidden when verb is not in the map', () => {
      const permissions = { 'ns/pod-1': ['get'] };
      const column: TableFieldDefinition = {
        property: 'name',
        requirePermission: 'delete',
      };
      const { fixture } = setup({
        columns: [column],
        resources: [{ id: 'ns/pod-1', name: 'pod-1' }],
        permissions,
      });
      // The field span is inside ResourceField's shadow root; querying the
      // host element for the testid will find nothing when hidden.
      const resourceFieldDe = fixture.debugElement.query(
        By.directive(ResourceField),
      );
      const resourceFieldRoot: ShadowRoot | HTMLElement =
        resourceFieldDe.nativeElement.shadowRoot ??
        resourceFieldDe.nativeElement;
      expect(
        resourceFieldRoot.querySelector('[data-testid="resource-field-name"]'),
      ).toBeNull();
    });

    it('field with requirePermission is visible when verb is granted', () => {
      const permissions = { 'ns/pod-1': ['delete', 'get'] };
      const column: TableFieldDefinition = {
        property: 'name',
        requirePermission: 'delete',
      };
      const { fixture } = setup({
        columns: [column],
        resources: [{ id: 'ns/pod-1', name: 'pod-1' }],
        permissions,
      });
      const resourceFieldDe = fixture.debugElement.query(
        By.directive(ResourceField),
      );
      const resourceFieldRoot: ShadowRoot | HTMLElement =
        resourceFieldDe.nativeElement.shadowRoot ??
        resourceFieldDe.nativeElement;
      expect(
        resourceFieldRoot.querySelector('[data-testid="resource-field-name"]'),
      ).not.toBeNull();
    });
  });

  describe('web-component first render (before inputs are assigned)', () => {
    it('renders without emitting NG0950 when required inputs are not yet set', () => {
      const errorSpy = vi.spyOn(console, 'error');
      const fixture: Fixture = TestBed.createComponent(
        DeclarativeTable as unknown as typeof DeclarativeTable<GenericResource>,
      );

      expect(() => {
        fixture.detectChanges();
      }).not.toThrow();

      const ng0950 = errorSpy.mock.calls
        .flat()
        .some((arg) => String(arg).includes('NG0950'));
      expect(ng0950).toBe(false);
      expect(fixture.componentInstance.viewColumns()).toEqual([]);
    });

    it('recovers and renders once columns and resources are assigned', () => {
      const fixture: Fixture = TestBed.createComponent(
        DeclarativeTable as unknown as typeof DeclarativeTable<GenericResource>,
      );
      fixture.detectChanges();

      fixture.componentRef.setInput('columns', [
        { label: 'Name', property: 'metadata.name' },
      ]);
      fixture.componentRef.setInput('resources', [
        { metadata: { name: 'pod-1' } },
      ]);
      fixture.detectChanges();

      expect(fixture.componentInstance.viewColumns().length).toBe(1);
    });
  });

  it('has no automatically-detectable accessibility violations', async () => {
    // axe is promise-based; the suite installs fake timers, so restore real
    // ones for this async assertion.
    vi.useRealTimers();
    const { fixture } = setup({
      columns: [{ property: 'name', label: 'Name' }],
      resources: [{ id: '1', name: 'Alice' }],
    });

    expect(await axe(fixture.nativeElement)).toHaveNoViolations();
  });

  it('gives the pager select and navigation buttons accessible names', () => {
    // The Storybook a11y addon flagged the page-size select as unlabeled
    // (axe `select-name`). jsdom does not render UI5's shadow-DOM select, so an
    // axe assertion cannot catch this here — assert the accessible name our
    // template sets on each pager control directly instead.
    const { fixture } = setup({
      columns: [{ property: 'name', label: 'Name' }],
      resources: [{ id: '1', name: 'Alice' }],
      loadMode: 'pager',
      currentPage: 1,
      totalItemsCount: 20,
      paginationLimit: 5,
    });

    const accessibleName = (testId: string): string | null => {
      const node = el(fixture, testId) as
        (HTMLElement & { accessibleName?: string }) | null;
      return (
        node?.getAttribute('accessible-name') ??
        node?.getAttribute('accessiblename') ??
        node?.accessibleName ??
        null
      );
    };

    expect(accessibleName('generic-table-pagination-select')).toBe(
      'Items per page',
    );
    expect(accessibleName('generic-table-pager-prev')).toBe('Previous page');
    expect(accessibleName('generic-table-pager-next')).toBe('Next page');
  });

  describe('server-side sorting', () => {
    const sortableColumns: TableFieldDefinition[] = [
      {
        property: 'metadata.name',
        label: 'Name',
        columnSettings: { sortable: true },
      },
      {
        property: 'metadata.namespace',
        label: 'Namespace',
        columnSettings: { sortable: true },
      },
      { property: 'status', label: 'Status' },
    ];

    describe('sortOptions computed', () => {
      it('includes columns with sortable:true and a non-empty string property', () => {
        const { component } = setup({ columns: sortableColumns });
        expect(component['sortOptions']()).toEqual([
          { property: 'metadata.name', label: 'Name' },
          { property: 'metadata.namespace', label: 'Namespace' },
        ]);
      });

      it('excludes non-sortable columns', () => {
        const { component } = setup({
          columns: [{ property: 'status', label: 'Status' }],
        });
        expect(component['sortOptions']()).toEqual([]);
      });

      it('excludes columns with no string property', () => {
        const { component } = setup({
          columns: [{ value: 'Fixed', columnSettings: { sortable: true } }],
        });
        expect(component['sortOptions']()).toEqual([]);
      });

      it('excludes columns with an empty string property', () => {
        const { component } = setup({
          columns: [{ property: '', columnSettings: { sortable: true } }],
        });
        expect(component['sortOptions']()).toEqual([]);
      });

      it('deduplicates columns with the same property', () => {
        const { component } = setup({
          columns: [
            {
              property: 'metadata.name',
              label: 'Name',
              columnSettings: { sortable: true },
            },
            {
              property: 'metadata.name',
              label: 'Also Name',
              columnSettings: { sortable: true },
            },
          ],
        });
        expect(component['sortOptions']()).toHaveLength(1);
      });

      it('falls back to the property as label when label is absent', () => {
        const { component } = setup({
          columns: [
            { property: 'metadata.name', columnSettings: { sortable: true } },
          ],
        });
        expect(component['sortOptions']()[0].label).toBe('metadata.name');
      });

      it('includes grouped columns that have sortable:true and a string property', () => {
        const { component } = setup({
          columns: [
            {
              property: 'metadata.name',
              label: 'Name',
              columnSettings: { sortable: true },
              group: { name: 'meta' },
            },
          ],
        });
        expect(component['sortOptions']()).toEqual([
          { property: 'metadata.name', label: 'Name' },
        ]);
      });
    });

    describe('activeSortProperty computed', () => {
      it('returns the property when sortState.property is in sortOptions', () => {
        const { component } = setup({
          columns: sortableColumns,
          sortState: { property: 'metadata.name', ascending: true },
        });
        expect(component['activeSortProperty']()).toBe('metadata.name');
      });

      it('returns null when sortState is null', () => {
        const { component } = setup({
          columns: sortableColumns,
          sortState: null,
        });
        expect(component['activeSortProperty']()).toBeNull();
      });

      it('returns null when sortState.property is not in sortOptions', () => {
        const { component } = setup({
          columns: sortableColumns,
          sortState: { property: 'unknown.field', ascending: true },
        });
        expect(component['activeSortProperty']()).toBeNull();
      });

      it('returns null when sortOptions is empty', () => {
        const { component } = setup({
          columns: [{ property: 'status', label: 'Status' }],
          sortState: { property: 'status', ascending: true },
        });
        expect(component['activeSortProperty']()).toBeNull();
      });
    });

    describe('resolvedSortTexts', () => {
      it('uses English defaults when sortTexts is empty', () => {
        const { component } = setup({ columns: [] });
        expect(component['resolvedSortTexts']()).toEqual({
          notSorted: 'Not Sorted',
          sortAscending: 'Sort Ascending',
          sortDescending: 'Sort Descending',
        });
      });

      it('merges partial overrides with the defaults', () => {
        const { component } = setup({
          columns: [],
          sortTexts: { sortAscending: 'A→Z' },
        });
        expect(component['resolvedSortTexts']()).toEqual({
          notSorted: 'Not Sorted',
          sortAscending: 'A→Z',
          sortDescending: 'Sort Descending',
        });
      });
    });

    describe('header cell sort indicators and interactivity', () => {
      function headerCell(fixture: Fixture, property: string) {
        return el(
          fixture,
          `generic-table-header-${property}`,
        ) as TableHeaderCellElement & {
          sortIndicator?: string;
        };
      }

      it('sets sortIndicator to Ascending on the active column when ascending', () => {
        const { fixture } = setup({
          columns: sortableColumns,
          sortState: { property: 'metadata.name', ascending: true },
        });
        expect(headerCell(fixture, 'metadata.name').sortIndicator).toBe(
          'Ascending',
        );
      });

      it('sets sortIndicator to Descending on the active column when not ascending', () => {
        const { fixture } = setup({
          columns: sortableColumns,
          sortState: { property: 'metadata.name', ascending: false },
        });
        expect(headerCell(fixture, 'metadata.name').sortIndicator).toBe(
          'Descending',
        );
      });

      it('sets sortIndicator to None on non-active sortable columns', () => {
        const { fixture } = setup({
          columns: sortableColumns,
          sortState: { property: 'metadata.name', ascending: true },
        });
        expect(headerCell(fixture, 'metadata.namespace').sortIndicator).toBe(
          'None',
        );
      });

      it('sets sortIndicator to None on non-sortable columns', () => {
        const { fixture } = setup({
          columns: sortableColumns,
          sortState: { property: 'metadata.name', ascending: true },
        });
        expect(headerCell(fixture, 'status').sortIndicator).toBe('None');
      });

      it('sets sortIndicator to None on all columns when no active sort', () => {
        const { fixture } = setup({
          columns: sortableColumns,
          sortState: null,
        });
        for (const prop of ['metadata.name', 'metadata.namespace', 'status']) {
          expect(headerCell(fixture, prop).sortIndicator).toBe('None');
        }
      });

      it('adds interactive and aria-haspopup only to the active sorted column', () => {
        const { fixture } = setup({
          columns: sortableColumns,
          sortState: { property: 'metadata.name', ascending: true },
        });
        const active = headerCell(fixture, 'metadata.name');
        const inactive = headerCell(fixture, 'metadata.namespace');
        const nonSortable = headerCell(fixture, 'status');

        expect(active.getAttribute('interactive')).toBe('');
        expect(active.getAttribute('aria-haspopup')).toBe('menu');
        expect(inactive.getAttribute('interactive')).toBeNull();
        expect(inactive.getAttribute('aria-haspopup')).toBeNull();
        expect(nonSortable.getAttribute('interactive')).toBeNull();
        expect(nonSortable.getAttribute('aria-haspopup')).toBeNull();
      });

      it('removes interactive and aria-haspopup when there is no active sort', () => {
        const { fixture } = setup({
          columns: sortableColumns,
          sortState: null,
        });
        for (const prop of ['metadata.name', 'metadata.namespace', 'status']) {
          const cell = headerCell(fixture, prop);
          expect(cell.getAttribute('interactive')).toBeNull();
          expect(cell.getAttribute('aria-haspopup')).toBeNull();
        }
      });

      it('group header cells never get interactive or aria-haspopup', () => {
        const { fixture } = setup({
          columns: [
            {
              property: 'metadata.name',
              label: 'Name',
              columnSettings: { sortable: true },
              group: { name: 'meta' },
            },
          ],
          sortState: { property: 'metadata.name', ascending: true },
        });
        const cell = el(fixture, 'generic-table-header-meta');
        expect(cell?.getAttribute('interactive')).toBeNull();
        expect(cell?.getAttribute('aria-haspopup')).toBeNull();
      });
    });

    describe('sort menu', () => {
      it('renders the sort menu only when sortOptions exist', () => {
        const { fixture: withSort } = setup({ columns: sortableColumns });
        expect(el(withSort, 'generic-table-sort-menu')).not.toBeNull();

        const { fixture: noSort } = setup({
          columns: [{ property: 'status', label: 'Status' }],
        });
        expect(el(noSort, 'generic-table-sort-menu')).toBeNull();
      });

      it('emits sortChange ascending when the ascending menu item is clicked', () => {
        const { fixture, component } = setup({
          columns: sortableColumns,
          sortState: { property: 'metadata.name', ascending: false },
        });
        const emitted: (TableSortState | null)[] = [];
        component.sortChange.subscribe((v) => emitted.push(v));

        const menu = el(fixture, 'generic-table-sort-menu') as HTMLElement;
        const mockItem = document.createElement('span');
        mockItem.setAttribute('data-sort-direction', 'ascending');
        menu.dispatchEvent(
          new CustomEvent('ui5ItemClick', {
            detail: { item: mockItem },
            bubbles: true,
          }),
        );
        fixture.detectChanges();

        expect(emitted).toHaveLength(1);
        expect(emitted[0]).toEqual({
          property: 'metadata.name',
          ascending: true,
        });
      });

      it('emits sortChange descending when the descending menu item is clicked', () => {
        const { fixture, component } = setup({
          columns: sortableColumns,
          sortState: { property: 'metadata.name', ascending: true },
        });
        const emitted: (TableSortState | null)[] = [];
        component.sortChange.subscribe((v) => emitted.push(v));

        const menu = el(fixture, 'generic-table-sort-menu') as HTMLElement;
        const mockItem = document.createElement('span');
        mockItem.setAttribute('data-sort-direction', 'descending');
        menu.dispatchEvent(
          new CustomEvent('ui5ItemClick', {
            detail: { item: mockItem },
            bubbles: true,
          }),
        );
        fixture.detectChanges();

        expect(emitted).toHaveLength(1);
        expect(emitted[0]).toEqual({
          property: 'metadata.name',
          ascending: false,
        });
      });

      it('does not emit sortChange when the direction is unchanged', () => {
        const { fixture, component } = setup({
          columns: sortableColumns,
          sortState: { property: 'metadata.name', ascending: true },
        });
        const emitted: (TableSortState | null)[] = [];
        component.sortChange.subscribe((v) => emitted.push(v));

        const menu = el(fixture, 'generic-table-sort-menu') as HTMLElement;
        const mockItem = document.createElement('span');
        mockItem.setAttribute('data-sort-direction', 'ascending');
        menu.dispatchEvent(
          new CustomEvent('ui5ItemClick', {
            detail: { item: mockItem },
            bubbles: true,
          }),
        );
        fixture.detectChanges();

        expect(emitted).toHaveLength(0);
      });

      it('does not emit when no active sort property', () => {
        const { fixture, component } = setup({
          columns: sortableColumns,
          sortState: null,
        });
        const emitted: (TableSortState | null)[] = [];
        component.sortChange.subscribe((v) => emitted.push(v));

        const menu = el(fixture, 'generic-table-sort-menu') as HTMLElement;
        const mockItem = document.createElement('span');
        mockItem.setAttribute('data-sort-direction', 'ascending');
        menu.dispatchEvent(
          new CustomEvent('ui5ItemClick', {
            detail: { item: mockItem },
            bubbles: true,
          }),
        );
        fixture.detectChanges();

        expect(emitted).toHaveLength(0);
      });

      it('closes the menu on ui5Close', () => {
        const { fixture, component } = setup({
          columns: sortableColumns,
          sortState: { property: 'metadata.name', ascending: true },
        });
        // Open the menu by simulating a header click
        const headerCell = el(
          fixture,
          'generic-table-header-metadata.name',
        ) as HTMLElement;
        headerCell.dispatchEvent(new Event('header-click', { bubbles: true }));
        fixture.detectChanges();

        const menu = el(fixture, 'generic-table-sort-menu') as HTMLElement;
        menu.dispatchEvent(new Event('ui5Close', { bubbles: true }));
        fixture.detectChanges();

        expect(component['sortMenuOpener']()).toBeNull();
      });

      it('opening the header menu does not emit tableRowClicked', () => {
        const { fixture, component } = setup({
          columns: sortableColumns,
          resources: [{ id: '1', 'metadata.name': 'pod-1' }],
          sortState: { property: 'metadata.name', ascending: true },
        });
        const emitted: unknown[] = [];
        component.tableRowClicked.subscribe((v) => emitted.push(v));

        const headerCell = el(
          fixture,
          'generic-table-header-metadata.name',
        ) as HTMLElement;
        headerCell.dispatchEvent(new Event('header-click', { bubbles: true }));
        fixture.detectChanges();

        expect(emitted).toHaveLength(0);
      });
    });

    describe('sort settings dialog (ViewSettingsDialog)', () => {
      it('renders the dialog only when sortOptions exist', () => {
        const { fixture: withSort } = setup({ columns: sortableColumns });
        expect(
          el(withSort, 'generic-table-sort-settings-dialog'),
        ).not.toBeNull();

        const { fixture: noSort } = setup({
          columns: [{ property: 'status', label: 'Status' }],
        });
        expect(el(noSort, 'generic-table-sort-settings-dialog')).toBeNull();
      });

      it('renders a sort item for each option plus "Not Sorted"', () => {
        const { fixture } = setup({ columns: sortableColumns });
        expect(el(fixture, 'generic-table-sort-item-none')).not.toBeNull();
        expect(
          el(fixture, 'generic-table-sort-item-metadata.name'),
        ).not.toBeNull();
        expect(
          el(fixture, 'generic-table-sort-item-metadata.namespace'),
        ).not.toBeNull();
        expect(el(fixture, 'generic-table-sort-item-status')).toBeNull();
      });

      it('marks the active sort item as selected and "Not Sorted" as not selected', () => {
        const { fixture } = setup({
          columns: sortableColumns,
          sortState: { property: 'metadata.name', ascending: true },
        });
        const noneItem = el(
          fixture,
          'generic-table-sort-item-none',
        ) as HTMLElement & {
          selected?: boolean;
        };
        const nameItem = el(
          fixture,
          'generic-table-sort-item-metadata.name',
        ) as HTMLElement & { selected?: boolean };

        expect(noneItem.selected).toBe(false);
        expect(nameItem.selected).toBe(true);
      });

      it('marks "Not Sorted" as selected when activeSortProperty is null', () => {
        const { fixture } = setup({
          columns: sortableColumns,
          sortState: null,
        });
        const noneItem = el(
          fixture,
          'generic-table-sort-item-none',
        ) as HTMLElement & {
          selected?: boolean;
        };
        expect(noneItem.selected).toBe(true);
      });

      it('opens the dialog when sortSettingsOpen is set to true', () => {
        const { fixture } = setup({
          columns: sortableColumns,
          sortSettingsOpen: true,
        });
        const dialog = el(
          fixture,
          'generic-table-sort-settings-dialog',
        ) as HTMLElement & {
          open?: boolean;
        };
        expect(dialog.open).toBe(true);
      });

      it('emits sortChange with property and ascending on confirm', () => {
        const { fixture, component } = setup({ columns: sortableColumns });
        const emitted: (TableSortState | null)[] = [];
        component.sortChange.subscribe((v) => emitted.push(v));

        const dialog = el(
          fixture,
          'generic-table-sort-settings-dialog',
        ) as HTMLElement;
        const mockSortByItem = document.createElement('span');
        mockSortByItem.setAttribute('data-property', 'metadata.namespace');
        dialog.dispatchEvent(
          new CustomEvent('ui5Confirm', {
            detail: { sortByItem: mockSortByItem, sortDescending: false },
            bubbles: true,
          }),
        );
        fixture.detectChanges();

        expect(emitted).toHaveLength(1);
        expect(emitted[0]).toEqual({
          property: 'metadata.namespace',
          ascending: true,
        });
      });

      it('emits sortChange with ascending=false when sortDescending is true on confirm', () => {
        const { fixture, component } = setup({ columns: sortableColumns });
        const emitted: (TableSortState | null)[] = [];
        component.sortChange.subscribe((v) => emitted.push(v));

        const dialog = el(
          fixture,
          'generic-table-sort-settings-dialog',
        ) as HTMLElement;
        const mockSortByItem = document.createElement('span');
        mockSortByItem.setAttribute('data-property', 'metadata.name');
        dialog.dispatchEvent(
          new CustomEvent('ui5Confirm', {
            detail: { sortByItem: mockSortByItem, sortDescending: true },
            bubbles: true,
          }),
        );
        fixture.detectChanges();

        expect(emitted).toHaveLength(1);
        expect(emitted[0]).toEqual({
          property: 'metadata.name',
          ascending: false,
        });
      });

      it('emits null when "Not Sorted" is confirmed (no sortByItem property)', () => {
        const { fixture, component } = setup({
          columns: sortableColumns,
          sortState: { property: 'metadata.name', ascending: true },
        });
        const emitted: (TableSortState | null)[] = [];
        component.sortChange.subscribe((v) => emitted.push(v));

        const dialog = el(
          fixture,
          'generic-table-sort-settings-dialog',
        ) as HTMLElement;
        const mockNoneItem = document.createElement('span');
        // "Not Sorted" item has no data-property attribute
        dialog.dispatchEvent(
          new CustomEvent('ui5Confirm', {
            detail: { sortByItem: mockNoneItem, sortDescending: false },
            bubbles: true,
          }),
        );
        fixture.detectChanges();

        expect(emitted).toHaveLength(1);
        expect(emitted[0]).toBeNull();
      });

      it('does not emit when the confirmed sort state is unchanged', () => {
        const { fixture, component } = setup({
          columns: sortableColumns,
          sortState: { property: 'metadata.name', ascending: false },
        });
        const emitted: (TableSortState | null)[] = [];
        component.sortChange.subscribe((v) => emitted.push(v));

        const dialog = el(
          fixture,
          'generic-table-sort-settings-dialog',
        ) as HTMLElement;
        const mockSortByItem = document.createElement('span');
        mockSortByItem.setAttribute('data-property', 'metadata.name');
        dialog.dispatchEvent(
          new CustomEvent('ui5Confirm', {
            detail: { sortByItem: mockSortByItem, sortDescending: true },
            bubbles: true,
          }),
        );
        fixture.detectChanges();

        expect(emitted).toHaveLength(0);
      });

      it('reopens via openSortSettings() after close even when the host already wrote true', () => {
        const { fixture, component } = setup({
          columns: sortableColumns,
          sortSettingsOpen: true,
        });
        (
          el(fixture, 'generic-table-sort-settings-dialog') as HTMLElement
        ).dispatchEvent(new Event('ui5Close', { bubbles: true }));
        fixture.detectChanges();

        // Same value as last host write is skipped by setInput
        fixture.componentRef.setInput('sortSettingsOpen', true);
        fixture.detectChanges();
        expect(component.sortSettingsOpen()).toBe(false);

        component.openSortSettings();
        fixture.detectChanges();
        const dialog = el(
          fixture,
          'generic-table-sort-settings-dialog',
        ) as HTMLElement & { open?: boolean };
        expect(dialog.open).toBe(true);
      });

      it('does not clear a sortState on a non-sortable property when "Not Sorted" is confirmed', () => {
        const { fixture, component } = setup({
          columns: sortableColumns,
          sortState: {
            property: 'metadata.creationTimestamp',
            ascending: false,
          },
        });
        const emitted: (TableSortState | null)[] = [];
        component.sortChange.subscribe((v) => emitted.push(v));

        const dialog = el(
          fixture,
          'generic-table-sort-settings-dialog',
        ) as HTMLElement & { sortDescending?: boolean };
        expect(dialog.sortDescending).toBe(false);
        dialog.dispatchEvent(
          new CustomEvent('ui5Confirm', {
            detail: {
              sortByItem: document.createElement('span'),
              sortDescending: false,
            },
            bubbles: true,
          }),
        );
        fixture.detectChanges();

        expect(emitted).toHaveLength(0);
      });

      it('sets sortSettingsOpen to false and bumps dialogVersion on ui5Close', () => {
        const { fixture, component } = setup({
          columns: sortableColumns,
          sortSettingsOpen: true,
        });
        const versionBefore = component['dialogVersion']();

        const dialog = el(
          fixture,
          'generic-table-sort-settings-dialog',
        ) as HTMLElement;
        dialog.dispatchEvent(new Event('ui5Close', { bubbles: true }));
        fixture.detectChanges();

        expect(component.sortSettingsOpen()).toBe(false);
        expect(component['dialogVersion']()).toBe(versionBefore + 1);
      });

      it('re-creates the dialog element when dialogVersion increases', () => {
        const { fixture } = setup({
          columns: sortableColumns,
          sortSettingsOpen: true,
        });
        const dialogBefore = el(fixture, 'generic-table-sort-settings-dialog');

        const dialog = el(
          fixture,
          'generic-table-sort-settings-dialog',
        ) as HTMLElement;
        dialog.dispatchEvent(new Event('ui5Close', { bubbles: true }));
        fixture.detectChanges();

        const dialogAfter = el(fixture, 'generic-table-sort-settings-dialog');
        expect(dialogAfter).not.toBe(dialogBefore);
      });

      it('opens the re-created dialog with the new sortState when sortSettingsOpen is set again', () => {
        const { fixture, component } = setup({
          columns: sortableColumns,
          sortState: null,
          sortSettingsOpen: true,
        });

        // Close the dialog (bumps version, re-creates element)
        const dialog = el(
          fixture,
          'generic-table-sort-settings-dialog',
        ) as HTMLElement;
        dialog.dispatchEvent(new Event('ui5Close', { bubbles: true }));
        fixture.detectChanges();

        // Update sort state from outside and re-open the dialog directly on the signal
        fixture.componentRef.setInput('sortState', {
          property: 'metadata.name',
          ascending: true,
        });
        component.sortSettingsOpen.set(true);
        fixture.detectChanges();

        // The new dialog element should reflect the updated sort state
        const nameItem = el(
          fixture,
          'generic-table-sort-item-metadata.name',
        ) as HTMLElement & { selected?: boolean };
        expect(nameItem.selected).toBe(true);
        expect(component.sortSettingsOpen()).toBe(true);
      });
    });

    describe('no sortable columns', () => {
      it('shows no sort menu, no dialog, and no interactive header cells', () => {
        const { fixture } = setup({
          columns: [
            { property: 'name', label: 'Name' },
            { property: 'status', label: 'Status' },
          ],
          resources: [{ id: '1', name: 'pod-1', status: 'Running' }],
        });

        expect(el(fixture, 'generic-table-sort-menu')).toBeNull();
        expect(el(fixture, 'generic-table-sort-settings-dialog')).toBeNull();
        expect(root(fixture).querySelector('[interactive]')).toBeNull();
        expect(root(fixture).querySelector('[aria-haspopup]')).toBeNull();
      });
    });
  });
});
