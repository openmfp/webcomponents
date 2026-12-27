import { CardConfig, SectionConfig } from '../models';
import { toDashboardLayout } from './to-dashboard-layout';

describe('toDashboardLayout', () => {
  const catalogEntry = (
    id: string,
    overrides: Partial<CardConfig> = {},
  ): CardConfig => ({
    id,
    component: `${id}-card`,
    shownByDefault: true,
    addable: true,
    ...overrides,
  });

  const sections: SectionConfig[] = [{ id: 'overview' }, { id: 'activity' }];

  it('keeps the geometry of loose cards and only the id of section cards, in stored order', () => {
    const layout = toDashboardLayout(
      {
        cards: [
          { id: 'loose', x: 2, y: 4, w: 6, h: 20 },
          { id: 'in-section', sectionId: 'overview', x: 0, y: 0, w: 4, h: 8 },
        ],
        sections,
      },
      {
        cardCatalog: [
          catalogEntry('loose'),
          catalogEntry('in-section', { sectionId: 'overview' }),
        ],
        sections,
      },
    );

    expect(layout).toEqual({
      version: 1,
      cards: [{ id: 'loose', x: 2, y: 4, w: 6, h: 20 }, { id: 'in-section' }],
      removed: [],
      removedSections: [],
    });
  });

  it('keeps the size and the numeric height of z-flow cards', () => {
    const layout = toDashboardLayout(
      {
        cards: [{ id: 'zflow', x: 1, y: 0, w: 4, h: 30, size: 'l' }],
        sections: [],
      },
      { cardCatalog: [catalogEntry('zflow')], sections: [] },
    );

    expect(layout.cards).toEqual([
      { id: 'zflow', x: 1, y: 0, w: 4, h: 30, size: 'l' },
    ]);
  });

  it('leaves out geometry keys that the stored card does not define and an auto height', () => {
    const layout = toDashboardLayout(
      { cards: [{ id: 'auto', w: 3, h: 'auto' }], sections: [] },
      { cardCatalog: [catalogEntry('auto')], sections: [] },
    );

    expect(layout.cards).toEqual([{ id: 'auto', w: 3 }]);
    expect(Object.keys(layout.cards[0])).toEqual(['id', 'w']);
  });

  it('lists catalog cards shown by default that the stored payload does not contain as removed', () => {
    const layout = toDashboardLayout(
      { cards: [{ id: 'kept' }], sections: [] },
      {
        cardCatalog: [
          catalogEntry('kept'),
          catalogEntry('removed-default'),
          catalogEntry('optional', { shownByDefault: false }),
        ],
        sections: [],
      },
    );

    expect(layout.removed).toEqual(['removed-default']);
  });

  it('lists current sections that the stored payload does not contain as removed sections', () => {
    const layout = toDashboardLayout(
      { cards: [], sections: [{ id: 'overview' }] },
      { cardCatalog: [], sections },
    );

    expect(layout.removedSections).toEqual(['activity']);
  });

  it('keeps stored cards whose id is not in the catalog', () => {
    const layout = toDashboardLayout(
      { cards: [{ id: 'unknown', x: 0, y: 0, w: 12 }], sections: [] },
      { cardCatalog: [], sections: [] },
    );

    expect(layout.cards).toEqual([{ id: 'unknown', x: 0, y: 0, w: 12 }]);
  });

  it('marks every default card and every section as removed for an empty stored payload', () => {
    const layout = toDashboardLayout(
      { cards: [], sections: [] },
      {
        cardCatalog: [
          catalogEntry('default'),
          catalogEntry('optional', { shownByDefault: false }),
        ],
        sections,
      },
    );

    expect(layout).toEqual({
      version: 1,
      cards: [],
      removed: ['default'],
      removedSections: ['overview', 'activity'],
    });
  });

  it('lists a duplicated catalog id once in removed', () => {
    const layout = toDashboardLayout(
      { cards: [], sections: [] },
      {
        cardCatalog: [catalogEntry('twice'), catalogEntry('twice')],
        sections: [],
      },
    );

    expect(layout.removed).toEqual(['twice']);
  });

  it('does not change the stored payload or the current configuration', () => {
    const saved = {
      cards: [{ id: 'loose', x: 1, y: 2, w: 3, h: 4 }],
      sections: [{ id: 'overview' }],
    };
    const current = { cardCatalog: [catalogEntry('loose')], sections };
    const savedCopy = structuredClone(saved);
    const currentCopy = structuredClone(current);

    const layout = toDashboardLayout(saved, current);

    expect(saved).toEqual(savedCopy);
    expect(current).toEqual(currentCopy);
    expect(layout.cards[0]).not.toBe(saved.cards[0]);
  });
});
