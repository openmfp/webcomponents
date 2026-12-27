import { Favorites } from '../../cards/favorites/favorites.component';
import { ServiceStatusCard } from '../../cards/service-status/service-status-card.component';
import { VisitedServiceCard } from '../../cards/visited-service-card/visited-service-card.component';
import { WhatsNew } from '../../cards/whats-new/whats-new.component';
import { Dashboard } from '../dashboard/dashboard/dashboard.component';
import type { CardConfig, SectionConfig } from '../dashboard/models';
import { TABLE_CARD_CONFIG, TABLE_RESOURCES } from './pods-table.config';

Dashboard.registerAngularComponents([
  Favorites,
  VisitedServiceCard,
  ServiceStatusCard,
  WhatsNew,
]);

export const SECTIONS: SectionConfig[] = [
  { id: 'ras', title: 'Recently accessed services', editable: false, w: 12 },
];

const RAS_CARD_TEMPLATES = [
  {
    serviceType: 'SAP HANA Cloud',
    serviceName: 'olc-hana-db',
    serviceIcon: 'database',
    serviceDescription: 'My Subaccount 1/Space dev',
    path: '/hana/olc-hana-db',
  },
  {
    serviceType: 'Cloud Identity Service',
    serviceName: 'Cloud Identity',
    serviceIcon: 'customer',
    serviceDescription: 'My Subaccount 1/Space dev',
    path: '/identity/cloud-identity',
  },
  {
    serviceType: 'SAP HANA Cloud',
    serviceName: 'olc-hana-db-test',
    serviceIcon: 'database',
    serviceDescription: 'My Subaccount 1/Space dev',
    path: '/hana/olc-hana-db-test',
  },
  {
    serviceType: 'Application Autoscaler',
    serviceName: 'applicationtest',
    serviceIcon: 'accelerated',
    serviceDescription: 'My Subaccount 2/Space prod',
    path: '/autoscaler/applicationtest',
  },
  {
    serviceType: 'Cloud Identity Service',
    serviceName: 'Cloud Identity 2',
    serviceIcon: 'customer',
    serviceDescription: 'Long text Subaccount 1/Space',
    path: '/identity/cloud-identity-2',
  },
  {
    serviceType: 'Audit Log Service',
    serviceName: 'auditlog-name',
    serviceIcon: 'log',
    serviceDescription: 'My Subaccount 4/Space dev',
    path: '/auditlog/auditlog-name',
  },
];

export type StoryCard = Omit<CardConfig, 'shownByDefault' | 'addable'>;

const PLACEMENT_KEYS = ['x', 'y', 'w', 'h', 'size'] as const;

export const toCardCatalog = (
  shown: StoryCard[],
  addable: StoryCard[],
): CardConfig[] => {
  const addableById = new Map(addable.map((card) => [card.id, card]));
  const shownIds = new Set(shown.map((card) => card.id));
  const shownEntries = shown.flatMap((card): CardConfig[] => {
    const entry = addableById.get(card.id);
    if (!entry) {
      return card.sectionId
        ? [{ ...card, shownByDefault: true, addable: false }]
        : [];
    }
    const merged: CardConfig = {
      ...entry,
      sectionId: card.sectionId,
      shownByDefault: true,
      addable: true,
    };
    if (!card.sectionId) delete merged.sectionId;
    for (const key of PLACEMENT_KEYS) {
      if (card[key] !== undefined) Object.assign(merged, { [key]: card[key] });
    }
    return [merged];
  });
  const addableOnly = addable
    .filter((card) => !shownIds.has(card.id))
    .map((card) => ({ ...card, shownByDefault: false, addable: true }));
  return [...shownEntries, ...addableOnly];
};

export const RAS_CARDS: StoryCard[] = RAS_CARD_TEMPLATES.map((t, i) => ({
  id: `ras-card-${i}`,
  w: 4,
  h: 10,
  sectionId: 'ras',
  type: 'angular' as const,
  component: 'mfp-visited-service-card',
  componentInputs: { ...t },
}));

export const CARDS: StoryCard[] = [
  ...RAS_CARDS,
  {
    id: 'table-pods',
    w: 12,
    h: 45,
    component: 'mfp-wc-declarative-table-card',
    componentInputs: {
      config: TABLE_CARD_CONFIG,
      header: 'Pods',
      headerTooltip: 'This table lists all pods running in the cluster.',
      resources: TABLE_RESOURCES,
    },
  },
  {
    id: 'whats-new',
    label: "What's New",
    type: 'angular',
    w: 6,
    h: 55,
    component: 'mfp-whats-new',
  },
  {
    id: 'favorites',
    label: 'Favorites',
    type: 'angular',
    w: 6,
    h: 20,
    component: 'mfp-favorites',
  },
  {
    id: 'service-status',
    label: 'Service Status',
    type: 'angular',
    w: 6,
    h: 28,
    component: 'mfp-service-status-card',
  },
];
