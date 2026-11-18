/**
 * Guided tour — the single source of truth for what the tour shows.
 *
 * ADDING A FEATURE? Add (or update) a step here so the tour keeps teaching everything:
 *  1. Tag the element with `data-tour="<name>"` (use `tourAttr('<name>')`).
 *  2. Add a step below, in the order a new player would discover it.
 *  3. Add `tour.steps.<id>.title` / `.body` to all three dictionaries in `src/i18n/locales/`
 *     (en-US and es-ES are type-checked against pt-BR, so a missing text fails the build).
 *  4. Bump TOUR_VERSION: returning players see the help popover once more, flagged as "new".
 */

/** v1: launch. v2: Settings → crosshair arsenal and builder. v3: Maps tab. v4: share link + VP cost.
 *  v5: share moved into the inventory list (one icon per inventory); VP cost has its own step. */
export const TOUR_VERSION = 5;

/** Weapon used by the weapon-screen steps (Vandal: many skins, variants and levels). */
export const TOUR_WEAPON = '9c82e19d-4575-0200-1a81-3eacf00cf872';

export type Placement = 'top' | 'bottom' | 'left' | 'right';

export interface TourStep {
  /** Also the i18n key: `tour.steps.<id>.title` and `.body`. */
  id: string;
  /** Hash route the step lives on; the tour navigates there when the step opens. */
  route?: string;
  /** `data-tour` name of the highlighted element. Omit for a centered card. */
  target?: string;
  placement?: Placement;
  /**
   * The highlighted element is clickable, and clicking it advances the tour
   * (e.g. "open the card picker"). Everything else stays blocked.
   */
  interact?: boolean;
  /**
   * The step lives inside a modal or drawer. When the user reaches it with the
   * Next/Back buttons (instead of by clicking), the tour clicks this `data-tour`
   * element to open the overlay first. Steps without it close any open overlay.
   */
  openedBy?: string;
}

const WEAPON_ROUTE = `/arma/${TOUR_WEAPON}`;
const SETTINGS_ROUTE = '/configuracoes';
const MAPS_ROUTE = '/mapas';

export const TOUR_STEPS: TourStep[] = [
  { id: 'welcome', route: '/' },
  { id: 'loadout', route: '/', target: 'loadout-grid', placement: 'right' },
  { id: 'weaponInfo', route: '/', target: 'weapon-info', placement: 'bottom', interact: true },
  { id: 'stats', route: '/', target: 'stats-modal', placement: 'left', openedBy: 'weapon-info' },
  { id: 'openWeapon', route: '/', target: 'weapon-tile', placement: 'bottom', interact: true },
  { id: 'skins', route: WEAPON_ROUTE, target: 'skin-list', placement: 'right' },
  { id: 'variants', route: WEAPON_ROUTE, target: 'weapon-side', placement: 'left' },
  { id: 'equip', route: WEAPON_ROUTE, target: 'equip', placement: 'top' },
  { id: 'buddies', route: WEAPON_ROUTE, target: 'buddies-tab', placement: 'bottom' },
  { id: 'identity', route: '/', target: 'identity', placement: 'left' },
  { id: 'openCards', route: '/', target: 'id-card', placement: 'left', interact: true },
  { id: 'cardFilters', route: '/', target: 'card-filters', placement: 'bottom', openedBy: 'id-card' },
  { id: 'profile', route: '/', target: 'id-name', placement: 'left' },
  { id: 'inventoryCost', route: '/', target: 'coll-meta', placement: 'bottom' },
  { id: 'openInventories', route: '/', target: 'inventories', placement: 'bottom', interact: true },
  { id: 'inventories', route: '/', target: 'drawer', placement: 'left', openedBy: 'inventories' },
  // the active inventory's share icon, next to Rename
  { id: 'share', route: '/', target: 'share-button', placement: 'left', openedBy: 'inventories' },
  { id: 'language', route: '/', target: 'language', placement: 'bottom' },
  { id: 'openAgents', route: '/', target: 'nav-agents', placement: 'bottom', interact: true },
  { id: 'roles', route: '/agentes', target: 'role-filter', placement: 'right' },
  { id: 'agentGrid', route: '/agentes', target: 'agent-grid', placement: 'top', interact: true },
  { id: 'abilities', route: '/agentes', target: 'abilities', placement: 'right' },
  // v3: maps
  { id: 'openMaps', route: '/agentes', target: 'nav-maps', placement: 'bottom', interact: true },
  { id: 'mapFilter', route: MAPS_ROUTE, target: 'map-filter', placement: 'top' },
  { id: 'mapMinimap', route: MAPS_ROUTE, target: 'map-minimap', placement: 'right' },
  { id: 'mapCallouts', route: MAPS_ROUTE, target: 'map-callouts', placement: 'left' },
  // v2: settings → crosshair arsenal / builder
  { id: 'openSettings', route: MAPS_ROUTE, target: 'nav-settings', placement: 'bottom', interact: true },
  { id: 'crosshairArsenal', route: SETTINGS_ROUTE, target: 'crosshair-arsenal', placement: 'top', openedBy: 'crosshair-tab-arsenal' },
  { id: 'crosshairBuilder', route: SETTINGS_ROUTE, target: 'crosshair-tab-builder', placement: 'bottom', interact: true },
  { id: 'crosshairEditor', route: SETTINGS_ROUTE, target: 'crosshair-editor', placement: 'right', openedBy: 'crosshair-tab-builder' },
  { id: 'crosshairSave', route: SETTINGS_ROUTE, target: 'crosshair-save', placement: 'left', openedBy: 'crosshair-tab-builder' },
  { id: 'done', route: '/', target: 'help', placement: 'bottom' },
];

/** Spread onto an element to make it a tour target: `<div {...tourAttr('identity')}>`. */
export const tourAttr = (name: string) => ({ 'data-tour': name });

export const tourSelector = (name: string) => `[data-tour="${name}"]`;
