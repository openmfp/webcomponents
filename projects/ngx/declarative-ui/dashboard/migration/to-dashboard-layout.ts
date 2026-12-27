import {
  CardConfig,
  CardPlacement,
  DashboardLayout,
  DashboardSavedPayload2x,
  SectionConfig,
} from '../models';

export function toDashboardLayout(
  saved: DashboardSavedPayload2x,
  current: { cardCatalog: CardConfig[]; sections: SectionConfig[] },
): DashboardLayout {
  const storedCardIds = new Set(saved.cards.map((card) => card.id));
  const storedSectionIds = new Set(saved.sections.map((section) => section.id));

  const toPlacement = (
    card: DashboardSavedPayload2x['cards'][number],
  ): CardPlacement => {
    const placement: CardPlacement = { id: card.id };
    if (card.sectionId) return placement;
    if (typeof card.x === 'number') placement.x = card.x;
    if (typeof card.y === 'number') placement.y = card.y;
    if (typeof card.w === 'number') placement.w = card.w;
    if (typeof card.h === 'number') placement.h = card.h;
    if (card.size) placement.size = card.size;
    return placement;
  };

  return {
    version: 1,
    cards: saved.cards.map(toPlacement),
    removed: [
      ...new Set(
        current.cardCatalog
          .filter((card) => card.shownByDefault && !storedCardIds.has(card.id))
          .map((card) => card.id),
      ),
    ],
    removedSections: current.sections
      .filter((section) => !storedSectionIds.has(section.id))
      .map((section) => section.id),
  };
}
