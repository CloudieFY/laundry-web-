import { CartItem, Order } from '../types';
import { pushAnalyticsPayload } from '../utils/dbSync';
import {
  AnalyticsCart,
  AnalyticsDailySummary,
  AnalyticsEvent,
  AnalyticsEventName,
  AnalyticsSession,
  AnalyticsSettings,
  DateFilter,
  DeviceCategory,
  TrafficSourceCategory,
  UTMParameters,
} from './analyticsTypes';

const STORAGE_KEYS = {
  SESSIONS: 'tll_analytics_sessions_v1',
  EVENTS: 'tll_analytics_events_v1',
  CARTS: 'tll_analytics_carts_v1',
  SETTINGS: 'tll_analytics_settings_v1',
  VISITOR_ID: 'tll_anon_visitor_id_v1',
  SESSION_ID: 'tll_anon_session_id_v1',
};

export const ANALYTICS_CHANNEL_NAME = 'tll_analytics_channel';

export const DEFAULT_ANALYTICS_SETTINGS: AnalyticsSettings = {
  trackingEnabled: true,
  respectDoNotTrack: true,
  requireConsent: false,
  consentGranted: true,
  heartbeatIntervalSec: 25,
  activeWindowSec: 75,
  abandonmentTimeoutMin: 60,
  dataRetentionDays: 90,
};

// Sensitive keys that must NEVER be stored in analytics payloads
const SENSITIVE_KEY_PATTERN =
  /password|passwd|pwd|otp|pin|cvv|cvc|card|token|secret|auth|phone|mobile|email|address/i;

function safeReadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJSON<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function broadcastUpdate(type: string): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(ANALYTICS_CHANNEL_NAME);
      ch.postMessage({ type, timestamp: Date.now() });
      ch.close();
    }
  } catch {
    // Fallback is handled by polling + storage events
  }
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function getOrCreateAnonymousVisitorId(): string {
  let id = localStorage.getItem(STORAGE_KEYS.VISITOR_ID);
  if (!id) {
    id = generateId('vis');
    localStorage.setItem(STORAGE_KEYS.VISITOR_ID, id);
  }
  return id;
}

export function getOrCreateSessionId(): string {
  let id = sessionStorage.getItem(STORAGE_KEYS.SESSION_ID);
  if (!id) {
    id = generateId('ses');
    sessionStorage.setItem(STORAGE_KEYS.SESSION_ID, id);
  }
  return id;
}

export function detectDeviceCategory(): DeviceCategory {
  const ua = navigator.userAgent || '';
  const width = window.innerWidth || 1024;
  if (/ipad|tablet|playbook|silk/i.test(ua) || (width >= 640 && width < 1024 && /mobi|android/i.test(ua))) {
    return 'Tablet';
  }
  if (/mobi|android|iphone|ipod|blackberry|iemobile|opera mini/i.test(ua) || width < 640) {
    return 'Mobile';
  }
  return 'Desktop';
}

export function detectBrowserCategory(): string {
  const ua = navigator.userAgent || '';
  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('OPR/') || ua.includes('Opera')) return 'Opera';
  if (ua.includes('Chrome/') && !ua.includes('Edg/')) return 'Chrome';
  if (ua.includes('Safari/') && !ua.includes('Chrome/')) return 'Safari';
  if (ua.includes('Firefox/')) return 'Firefox';
  return 'Other';
}

export function parseUTMParameters(): UTMParameters {
  const params = new URLSearchParams(window.location.search || '');
  const utm: UTMParameters = {};
  const keys: (keyof UTMParameters)[] = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_content',
    'utm_term',
  ];
  keys.forEach((k) => {
    const val = params.get(k);
    if (val && val.trim()) {
      utm[k] = val.trim().slice(0, 100);
    }
  });
  return utm;
}

export function classifyTrafficSource(
  referrer: string,
  utm: UTMParameters
): TrafficSourceCategory {
  const src = (utm.utm_source || '').toLowerCase();
  const med = (utm.utm_medium || '').toLowerCase();
  const ref = (referrer || '').toLowerCase();

  if (src.includes('google') && (med.includes('cpc') || med.includes('ppc') || med.includes('paid') || med.includes('ads'))) {
    return 'Google Ads';
  }
  if ((src.includes('facebook') || src === 'fb') && (med.includes('cpc') || med.includes('paid') || med.includes('ads') || src.includes('ads'))) {
    return 'Facebook Ads';
  }
  if ((src.includes('instagram') || src === 'ig') && (med.includes('cpc') || med.includes('paid') || med.includes('ads') || src.includes('ads'))) {
    return 'Instagram Ads';
  }
  if (src.includes('whatsapp') || ref.includes('wa.me') || ref.includes('whatsapp.com')) {
    return 'WhatsApp';
  }
  if (ref.includes('google.')) {
    return 'Google Organic';
  }
  if (ref.includes('facebook.com') || ref.includes('fb.com')) {
    return 'Facebook Ads';
  }
  if (ref.includes('instagram.com')) {
    return 'Instagram Ads';
  }
  if (ref && !ref.includes(window.location.hostname.toLowerCase())) {
    return 'Other Referral';
  }
  if (src) {
    return 'Other Referral';
  }
  return 'Direct';
}

function sanitizeEventProperties(
  props?: Record<string, string | number | boolean | undefined>
): Record<string, string | number | boolean | undefined> | undefined {
  if (!props) return undefined;
  const cleaned: Record<string, string | number | boolean | undefined> = {};
  Object.entries(props).forEach(([k, v]) => {
    if (SENSITIVE_KEY_PATTERN.test(k)) return;
    if (v !== undefined) {
      cleaned[k] = typeof v === 'string' ? v.slice(0, 180) : v;
    }
  });
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

// ---------------------------------------------------------------------------
// Settings & Privacy
// ---------------------------------------------------------------------------
export function getAnalyticsSettings(): AnalyticsSettings {
  return {
    ...DEFAULT_ANALYTICS_SETTINGS,
    ...safeReadJSON<Partial<AnalyticsSettings>>(STORAGE_KEYS.SETTINGS, {}),
  };
}

export function saveAnalyticsSettings(next: AnalyticsSettings): void {
  safeWriteJSON(STORAGE_KEYS.SETTINGS, next);
  broadcastUpdate('settings_updated');
}

export function isTrackingPermitted(): boolean {
  const settings = getAnalyticsSettings();
  if (!settings.trackingEnabled) return false;
  if (settings.respectDoNotTrack && navigator.doNotTrack === '1') return false;
  if (settings.requireConsent && !settings.consentGranted) return false;
  return true;
}

// ---------------------------------------------------------------------------
// Raw Collection Accessors & Retention
// ---------------------------------------------------------------------------
export function getAllSessions(): AnalyticsSession[] {
  const settings = getAnalyticsSettings();
  const cutoffMs = Date.now() - settings.activeWindowSec * 1000;
  const sessions = safeReadJSON<AnalyticsSession[]>(STORAGE_KEYS.SESSIONS, []);
  return sessions.map((s) => {
    if (s.status === 'active' && new Date(s.lastActiveAt).getTime() < cutoffMs) {
      return { ...s, status: 'expired' as const };
    }
    return s;
  });
}

export function getAllEvents(): AnalyticsEvent[] {
  return safeReadJSON<AnalyticsEvent[]>(STORAGE_KEYS.EVENTS, []);
}

export function getAllCarts(): AnalyticsCart[] {
  const settings = getAnalyticsSettings();
  const timeoutMs = settings.abandonmentTimeoutMin * 60 * 1000;
  const now = Date.now();
  const carts = safeReadJSON<AnalyticsCart[]>(STORAGE_KEYS.CARTS, []);
  return carts.map((c) => {
    if (
      c.status === 'active' &&
      c.items.length > 0 &&
      now - new Date(c.lastUpdatedAt).getTime() >= timeoutMs
    ) {
      return { ...c, status: 'abandoned' as const };
    }
    return c;
  });
}

export function enforceDataRetention(): number {
  const settings = getAnalyticsSettings();
  const cutoff = Date.now() - settings.dataRetentionDays * 24 * 60 * 60 * 1000;

  const sessions = safeReadJSON<AnalyticsSession[]>(STORAGE_KEYS.SESSIONS, []);
  const events = safeReadJSON<AnalyticsEvent[]>(STORAGE_KEYS.EVENTS, []);
  const carts = safeReadJSON<AnalyticsCart[]>(STORAGE_KEYS.CARTS, []);

  const keptSessions = sessions.filter((s) => new Date(s.lastActiveAt).getTime() >= cutoff);
  const keptEvents = events.filter((e) => new Date(e.eventTimestamp).getTime() >= cutoff);
  const keptCarts = carts.filter((c) => new Date(c.lastUpdatedAt).getTime() >= cutoff);

  const removed =
    sessions.length -
    keptSessions.length +
    (events.length - keptEvents.length) +
    (carts.length - keptCarts.length);

  if (removed > 0) {
    safeWriteJSON(STORAGE_KEYS.SESSIONS, keptSessions);
    safeWriteJSON(STORAGE_KEYS.EVENTS, keptEvents);
    safeWriteJSON(STORAGE_KEYS.CARTS, keptCarts);
    broadcastUpdate('retention_purged');
  }
  return removed;
}

export function clearAllAnalyticsData(): void {
  localStorage.removeItem(STORAGE_KEYS.SESSIONS);
  localStorage.removeItem(STORAGE_KEYS.EVENTS);
  localStorage.removeItem(STORAGE_KEYS.CARTS);
  broadcastUpdate('data_cleared');
}

// ---------------------------------------------------------------------------
// Ingestion Endpoints (Session + Event + Cart)
// ---------------------------------------------------------------------------
export function startSession(initialPage: string): AnalyticsSession | null {
  if (!isTrackingPermitted()) return null;

  const sessionId = getOrCreateSessionId();
  const anonymousVisitorId = getOrCreateAnonymousVisitorId();
  const sessions = safeReadJSON<AnalyticsSession[]>(STORAGE_KEYS.SESSIONS, []);
  const nowIso = new Date().toISOString();

  const existingIdx = sessions.findIndex((s) => s.sessionId === sessionId);
  if (existingIdx >= 0) {
    const updated: AnalyticsSession = {
      ...sessions[existingIdx],
      lastActiveAt: nowIso,
      currentPage: initialPage,
      status: 'active',
    };
    sessions[existingIdx] = updated;
    safeWriteJSON(STORAGE_KEYS.SESSIONS, sessions.slice(-1000));
    broadcastUpdate('session_heartbeat');
    return updated;
  }

  const referrer = document.referrer || '';
  const utmParameters = parseUTMParameters();
  const trafficSource = classifyTrafficSource(referrer, utmParameters);

  const session: AnalyticsSession = {
    sessionId,
    anonymousVisitorId,
    startedAt: nowIso,
    lastActiveAt: nowIso,
    currentPage: initialPage,
    landingPage: initialPage,
    deviceType: detectDeviceCategory(),
    browser: detectBrowserCategory(),
    trafficSource,
    referrer: referrer ? referrer.slice(0, 200) : 'Direct',
    utmParameters,
    status: 'active',
  };

  sessions.push(session);
  safeWriteJSON(STORAGE_KEYS.SESSIONS, sessions.slice(-1000));
  pushAnalyticsPayload('sessions/start', session);
  broadcastUpdate('session_started');
  return session;
}

export function heartbeatSession(currentPage: string): void {
  if (!isTrackingPermitted()) return;
  const sessionId = getOrCreateSessionId();
  const sessions = safeReadJSON<AnalyticsSession[]>(STORAGE_KEYS.SESSIONS, []);
  const idx = sessions.findIndex((s) => s.sessionId === sessionId);
  if (idx === -1) {
    startSession(currentPage);
    return;
  }
  sessions[idx] = {
    ...sessions[idx],
    lastActiveAt: new Date().toISOString(),
    currentPage,
    status: 'active',
  };
  safeWriteJSON(STORAGE_KEYS.SESSIONS, sessions.slice(-1000));
  pushAnalyticsPayload('sessions/heartbeat', { sessionId, currentPage });
  broadcastUpdate('session_heartbeat');
}

export function endSession(exitPage: string): void {
  if (!isTrackingPermitted()) return;
  const sessionId = sessionStorage.getItem(STORAGE_KEYS.SESSION_ID);
  if (!sessionId) return;
  const sessions = safeReadJSON<AnalyticsSession[]>(STORAGE_KEYS.SESSIONS, []);
  const idx = sessions.findIndex((s) => s.sessionId === sessionId);
  if (idx >= 0) {
    sessions[idx] = {
      ...sessions[idx],
      endedAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      exitPage,
      status: 'ended',
    };
    safeWriteJSON(STORAGE_KEYS.SESSIONS, sessions.slice(-1000));
    pushAnalyticsPayload('sessions/end', { sessionId, exitPage });
    broadcastUpdate('session_ended');
  }
}

export function recordEvent(
  eventName: AnalyticsEventName,
  options?: {
    pageUrl?: string;
    serviceId?: string;
    serviceName?: string;
    bookingId?: string;
    eventProperties?: Record<string, string | number | boolean | undefined>;
    idempotencyKey?: string;
  }
): AnalyticsEvent | null {
  if (!isTrackingPermitted()) return null;

  const pageUrl = options?.pageUrl || window.location.pathname || '/';
  const session = startSession(pageUrl);
  if (!session) return null;

  const events = safeReadJSON<AnalyticsEvent[]>(STORAGE_KEYS.EVENTS, []);
  const nowMs = Date.now();

  // Idempotency guard: prevent duplicate events with same idempotencyKey or rapid duplicate page_view (< 800ms)
  if (options?.idempotencyKey) {
    const duplicate = events.some((e) => e.idempotencyKey === options.idempotencyKey);
    if (duplicate) return null;
  }
  if (eventName === 'page_view') {
    const recentSamePage = events
      .slice(-10)
      .find(
        (e) =>
          e.sessionId === session.sessionId &&
          e.eventName === 'page_view' &&
          e.pageUrl === pageUrl &&
          nowMs - new Date(e.eventTimestamp).getTime() < 800
      );
    if (recentSamePage) return null;
  }

  const deviceCategory = session.deviceType;
  const newEvent: AnalyticsEvent = {
    id: generateId('evt'),
    sessionId: session.sessionId,
    anonymousVisitorId: session.anonymousVisitorId,
    eventName,
    eventTimestamp: new Date(nowMs).toISOString(),
    pageUrl,
    referrer: session.referrer,
    deviceCategory,
    trafficSource: session.trafficSource,
    utmSource: session.utmParameters.utm_source,
    utmMedium: session.utmParameters.utm_medium,
    utmCampaign: session.utmParameters.utm_campaign,
    serviceId: options?.serviceId,
    serviceName: options?.serviceName,
    bookingId: options?.bookingId,
    eventProperties: sanitizeEventProperties(options?.eventProperties),
    source: deviceCategory === 'Desktop' ? 'web' : 'mobile_web',
    idempotencyKey: options?.idempotencyKey,
  };

  events.push(newEvent);
  safeWriteJSON(STORAGE_KEYS.EVENTS, events.slice(-5000));
  pushAnalyticsPayload('events', newEvent);
  broadcastUpdate('event_recorded');
  return newEvent;
}

export function syncCartSnapshot(cartItems: CartItem[], currentPage: string): void {
  if (!isTrackingPermitted()) return;
  const session = startSession(currentPage);
  if (!session) return;

  const carts = safeReadJSON<AnalyticsCart[]>(STORAGE_KEYS.CARTS, []);
  const idx = carts.findIndex(
    (c) => c.sessionId === session.sessionId && (c.status === 'active' || c.status === 'abandoned')
  );
  const nowIso = new Date().toISOString();

  const mappedItems = cartItems.map((ci) => ({
    serviceId: ci.service.id,
    serviceName: ci.service.name,
    quantity: ci.quantity,
    unitPrice: ci.selectedPrice,
    totalPrice: ci.selectedPrice * ci.quantity,
  }));
  const subtotal = mappedItems.reduce((sum, i) => sum + i.totalPrice, 0);

  if (idx >= 0) {
    if (mappedItems.length === 0) {
      // Cart emptied before booking
      carts[idx] = {
        ...carts[idx],
        items: [],
        subtotal: 0,
        lastUpdatedAt: nowIso,
      };
    } else {
      carts[idx] = {
        ...carts[idx],
        items: mappedItems,
        subtotal,
        lastUpdatedAt: nowIso,
        status: carts[idx].status === 'abandoned' ? 'active' : carts[idx].status,
      };
    }
  } else if (mappedItems.length > 0) {
    carts.push({
      sessionId: session.sessionId,
      items: mappedItems,
      subtotal,
      createdAt: nowIso,
      lastUpdatedAt: nowIso,
      status: 'active',
      trafficSource: session.trafficSource,
    });
  }

  safeWriteJSON(STORAGE_KEYS.CARTS, carts.slice(-1000));
  const activeCart = carts.find((c) => c.sessionId === session.sessionId);
  if (activeCart) {
    pushAnalyticsPayload('carts/sync', activeCart);
  }
  broadcastUpdate('cart_updated');
}

export function markCartCheckoutStarted(currentPage: string): void {
  if (!isTrackingPermitted()) return;
  const sessionId = getOrCreateSessionId();
  const carts = safeReadJSON<AnalyticsCart[]>(STORAGE_KEYS.CARTS, []);
  const idx = carts.findIndex(
    (c) => c.sessionId === sessionId && (c.status === 'active' || c.status === 'abandoned')
  );
  if (idx >= 0) {
    carts[idx] = {
      ...carts[idx],
      checkoutStartedAt: carts[idx].checkoutStartedAt || new Date().toISOString(),
      lastUpdatedAt: new Date().toISOString(),
    };
    safeWriteJSON(STORAGE_KEYS.CARTS, carts.slice(-1000));
  }
  recordEvent('checkout_started', {
    pageUrl: currentPage,
    idempotencyKey: `checkout_${sessionId}_${new Date().toISOString().slice(0, 16)}`,
  });
}

export function markCartBookingCompleted(bookingId: string, currentPage: string): void {
  if (!isTrackingPermitted()) return;
  const sessionId = getOrCreateSessionId();
  const carts = getAllCarts();
  const idx = carts.findIndex(
    (c) => c.sessionId === sessionId && (c.status === 'active' || c.status === 'abandoned')
  );
  if (idx >= 0) {
    const wasAbandoned = carts[idx].status === 'abandoned';
    carts[idx] = {
      ...carts[idx],
      bookingId,
      lastUpdatedAt: new Date().toISOString(),
      status: wasAbandoned ? 'recovered' : 'completed',
    };
    safeWriteJSON(STORAGE_KEYS.CARTS, carts.slice(-1000));
  }
  recordEvent('booking_completed', {
    pageUrl: currentPage,
    bookingId,
    idempotencyKey: `booking_completed_${bookingId}`,
  });
}

export function markCartBookingCancelled(bookingId: string, currentPage: string): void {
  if (!isTrackingPermitted()) return;
  const carts = safeReadJSON<AnalyticsCart[]>(STORAGE_KEYS.CARTS, []);
  const idx = carts.findIndex((c) => c.bookingId === bookingId);
  if (idx >= 0) {
    carts[idx] = {
      ...carts[idx],
      status: 'cancelled',
      lastUpdatedAt: new Date().toISOString(),
    };
    safeWriteJSON(STORAGE_KEYS.CARTS, carts.slice(-1000));
  }
  recordEvent('booking_cancelled', {
    pageUrl: currentPage,
    bookingId,
    idempotencyKey: `booking_cancelled_${bookingId}`,
  });
}

// ---------------------------------------------------------------------------
// Date Filtering Helpers
// ---------------------------------------------------------------------------
export function resolveDateBounds(filter: DateFilter): { startMs: number; endMs: number } {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endOfToday = startOfToday + 24 * 60 * 60 * 1000 - 1;

  switch (filter.preset) {
    case 'today':
      return { startMs: startOfToday, endMs: endOfToday };
    case 'yesterday':
      return {
        startMs: startOfToday - 24 * 60 * 60 * 1000,
        endMs: startOfToday - 1,
      };
    case 'last_7_days':
      return {
        startMs: startOfToday - 6 * 24 * 60 * 60 * 1000,
        endMs: endOfToday,
      };
    case 'last_30_days':
      return {
        startMs: startOfToday - 29 * 24 * 60 * 60 * 1000,
        endMs: endOfToday,
      };
    case 'this_month': {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      return { startMs: startOfMonth, endMs: endOfToday };
    }
    case 'custom': {
      const s = filter.startDate ? new Date(`${filter.startDate}T00:00:00`).getTime() : startOfToday;
      const e = filter.endDate ? new Date(`${filter.endDate}T23:59:59.999`).getTime() : endOfToday;
      return { startMs: Math.min(s, e), endMs: Math.max(s, e) };
    }
    default:
      return { startMs: startOfToday - 6 * 24 * 60 * 60 * 1000, endMs: endOfToday };
  }
}

function inRange(iso: string, startMs: number, endMs: number): boolean {
  const t = new Date(iso).getTime();
  return t >= startMs && t <= endMs;
}

// ---------------------------------------------------------------------------
// Query & Aggregation Pipelines (Admin Analytics APIs)
// ---------------------------------------------------------------------------
export function getLiveVisitors(): AnalyticsSession[] {
  return getAllSessions()
    .filter((s) => s.status === 'active')
    .sort((a, b) => new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime());
}

export function getOverviewMetrics(filter: DateFilter, orders: Order[]) {
  const { startMs, endMs } = resolveDateBounds(filter);
  const sessions = getAllSessions().filter((s) => inRange(s.startedAt, startMs, endMs));
  const events = getAllEvents().filter((e) => inRange(e.eventTimestamp, startMs, endMs));
  const carts = getAllCarts().filter((c) => inRange(c.createdAt, startMs, endMs));
  const liveVisitors = getLiveVisitors();

  const uniqueVisitors = new Set(sessions.map((s) => s.anonymousVisitorId)).size;
  const totalSessions = sessions.length;
  const pageViews = events.filter((e) => e.eventName === 'page_view').length;
  const serviceViews = events.filter((e) => e.eventName === 'service_view').length;
  const estimatorInteractions = new Set(
    events
      .filter((e) =>
        ['estimator_opened', 'estimator_item_added', 'estimator_quantity_updated'].includes(
          e.eventName
        )
      )
      .map((e) => e.sessionId)
  ).size;
  const addToCartEvents = events.filter((e) => e.eventName === 'add_to_cart').length;
  const checkoutStarted = new Set(
    events.filter((e) => e.eventName === 'checkout_started').map((e) => e.sessionId)
  ).size;

  // Reconcile completed bookings against actual server/storefront Order records (excluding Cancelled)
  const validOrdersInRange = orders.filter(
    (o) => o.orderStatus !== 'Cancelled' && inRange(o.createdAt, startMs, endMs)
  );
  const completedBookingEvents = events.filter((e) => e.eventName === 'booking_completed');
  const reconciledBookings = Math.max(
    validOrdersInRange.length,
    new Set(completedBookingEvents.map((e) => e.bookingId || e.sessionId)).size
  );

  const validCarts = carts.filter((c) => c.status !== 'cancelled' && c.items.length > 0);
  const abandonedCarts = validCarts.filter((c) => c.status === 'abandoned').length;
  const cartAbandonmentRate =
    validCarts.length > 0 ? Number(((abandonedCarts / validCarts.length) * 100).toFixed(1)) : 0;

  const conversionRate =
    totalSessions > 0 ? Number(((reconciledBookings / totalSessions) * 100).toFixed(1)) : 0;

  return {
    liveVisitors: liveVisitors.length,
    uniqueVisitors,
    totalSessions,
    pageViews,
    serviceViews,
    estimatorInteractions,
    addToCartEvents,
    checkoutStarted,
    completedBookings: reconciledBookings,
    conversionRate,
    cartAbandonmentRate,
  };
}

export function getActivityFeed(limit = 50): AnalyticsEvent[] {
  return getAllEvents()
    .slice()
    .sort((a, b) => new Date(b.eventTimestamp).getTime() - new Date(a.eventTimestamp).getTime())
    .slice(0, limit);
}

export interface FunnelStage {
  stage: string;
  sessions: number;
  conversionFromStartPct: number;
  conversionFromPrevPct: number;
  dropOffCount: number;
  dropOffPct: number;
}

export function getConversionFunnel(
  filter: DateFilter,
  trafficSourceFilter: TrafficSourceCategory | 'all' = 'all'
): FunnelStage[] {
  const { startMs, endMs } = resolveDateBounds(filter);
  const sessions = getAllSessions().filter(
    (s) =>
      inRange(s.startedAt, startMs, endMs) &&
      (trafficSourceFilter === 'all' || s.trafficSource === trafficSourceFilter)
  );
  const events = getAllEvents().filter(
    (e) =>
      inRange(e.eventTimestamp, startMs, endMs) &&
      (trafficSourceFilter === 'all' || e.trafficSource === trafficSourceFilter)
  );

  const visitorsCount = sessions.length;
  const serviceViewsCount = new Set(
    events
      .filter((e) => e.eventName === 'service_view' || e.pageUrl === 'services')
      .map((e) => e.sessionId)
  ).size;
  const estimatorCount = new Set(
    events
      .filter((e) =>
        ['estimator_opened', 'estimator_item_added', 'estimator_quantity_updated'].includes(
          e.eventName
        )
      )
      .map((e) => e.sessionId)
  ).size;
  const addToCartCount = new Set(
    events.filter((e) => e.eventName === 'add_to_cart').map((e) => e.sessionId)
  ).size;
  const checkoutCount = new Set(
    events
      .filter((e) => e.eventName === 'checkout_started' || e.eventName === 'booking_form_started')
      .map((e) => e.sessionId)
  ).size;
  const completedCount = new Set(
    events.filter((e) => e.eventName === 'booking_completed').map((e) => e.sessionId)
  ).size;

  const rawStages = [
    { stage: 'Website Visitors', count: visitorsCount },
    { stage: 'Service Page Views', count: serviceViewsCount },
    { stage: 'Estimator Interactions', count: estimatorCount },
    { stage: 'Items Added to Cart', count: addToCartCount },
    { stage: 'Checkout Started', count: checkoutCount },
    { stage: 'Booking Completed', count: completedCount },
  ];

  return rawStages.map((item, idx) => {
    const prevCount = idx === 0 ? item.count : rawStages[idx - 1].count;
    const dropOffCount = idx === 0 ? 0 : Math.max(0, prevCount - item.count);
    const conversionFromStartPct =
      visitorsCount > 0 ? Number(((item.count / visitorsCount) * 100).toFixed(1)) : 0;
    const conversionFromPrevPct =
      prevCount > 0 ? Number(((item.count / prevCount) * 100).toFixed(1)) : 0;
    const dropOffPct =
      prevCount > 0 && idx > 0 ? Number(((dropOffCount / prevCount) * 100).toFixed(1)) : 0;

    return {
      stage: item.stage,
      sessions: item.count,
      conversionFromStartPct,
      conversionFromPrevPct,
      dropOffCount,
      dropOffPct,
    };
  });
}

export function getCartAbandonmentMetrics(filter: DateFilter) {
  const { startMs, endMs } = resolveDateBounds(filter);
  const carts = getAllCarts().filter(
    (c) => c.status !== 'cancelled' && c.items.length > 0 && inRange(c.createdAt, startMs, endMs)
  );

  const totalCartsCreated = carts.length;
  const activeCarts = carts.filter((c) => c.status === 'active');
  const abandonedCarts = carts.filter((c) => c.status === 'abandoned');
  const recoveredCarts = carts.filter((c) => c.status === 'recovered');
  const completedCarts = carts.filter((c) => c.status === 'completed');

  const abandonmentRate =
    totalCartsCreated > 0
      ? Number(((abandonedCarts.length / totalCartsCreated) * 100).toFixed(1))
      : 0;
  const averageCartValue =
    totalCartsCreated > 0
      ? Math.round(carts.reduce((sum, c) => sum + c.subtotal, 0) / totalCartsCreated)
      : 0;

  // Most abandoned services/items
  const abandonedItemMap: Record<string, { name: string; count: number; value: number }> = {};
  abandonedCarts.forEach((c) => {
    c.items.forEach((item) => {
      if (!abandonedItemMap[item.serviceId]) {
        abandonedItemMap[item.serviceId] = { name: item.serviceName, count: 0, value: 0 };
      }
      abandonedItemMap[item.serviceId].count += item.quantity;
      abandonedItemMap[item.serviceId].value += item.totalPrice;
    });
  });

  const mostAbandonedItems = Object.values(abandonedItemMap)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return {
    totalCartsCreated,
    activeCount: activeCarts.length,
    abandonedCount: abandonedCarts.length,
    recoveredCount: recoveredCarts.length,
    completedCount: completedCarts.length,
    abandonmentRate,
    averageCartValue,
    abandonedCarts,
    mostAbandonedItems,
  };
}

export interface TrafficSourceRow {
  source: TrafficSourceCategory;
  visitors: number;
  sessions: number;
  bookings: number;
  conversionRate: number;
  revenue: number;
}

export function getTrafficSourceMetrics(filter: DateFilter, orders: Order[]): TrafficSourceRow[] {
  const { startMs, endMs } = resolveDateBounds(filter);
  const sessions = getAllSessions().filter((s) => inRange(s.startedAt, startMs, endMs));
  const events = getAllEvents().filter((e) => inRange(e.eventTimestamp, startMs, endMs));

  const orderRevenueMap = new Map<string, number>();
  orders.forEach((o) => {
    const paid = o.paidAmount ?? 0;
    if (o.orderStatus !== 'Cancelled' && (o.paymentStatus === 'Paid' || paid > 0)) {
      orderRevenueMap.set(o.id, paid > 0 ? paid : o.total);
    }
  });

  const bySource = new Map<
    TrafficSourceCategory,
    { visitors: Set<string>; sessions: number; bookingIds: Set<string>; revenue: number }
  >();

  sessions.forEach((s) => {
    if (!bySource.has(s.trafficSource)) {
      bySource.set(s.trafficSource, {
        visitors: new Set(),
        sessions: 0,
        bookingIds: new Set(),
        revenue: 0,
      });
    }
    const bucket = bySource.get(s.trafficSource)!;
    bucket.visitors.add(s.anonymousVisitorId);
    bucket.sessions += 1;
  });

  events
    .filter((e) => e.eventName === 'booking_completed')
    .forEach((e) => {
      const bucket = bySource.get(e.trafficSource);
      if (!bucket) return;
      const key = e.bookingId || e.sessionId;
      if (!bucket.bookingIds.has(key)) {
        bucket.bookingIds.add(key);
        if (e.bookingId && orderRevenueMap.has(e.bookingId)) {
          bucket.revenue += orderRevenueMap.get(e.bookingId)!;
        }
      }
    });

  return Array.from(bySource.entries())
    .map(([source, data]) => {
      const bookings = data.bookingIds.size;
      const conversionRate =
        data.sessions > 0 ? Number(((bookings / data.sessions) * 100).toFixed(1)) : 0;
      return {
        source,
        visitors: data.visitors.size,
        sessions: data.sessions,
        bookings,
        conversionRate,
        revenue: data.revenue,
      };
    })
    .sort((a, b) => b.sessions - a.sessions);
}

export interface PagePerformanceRow {
  pageUrl: string;
  views: number;
  uniqueSessions: number;
  landingCount: number;
  exitCount: number;
  avgEngagementSec: number;
  bookingsFromPage: number;
  conversionRate: number;
}

export function getPagePerformanceMetrics(filter: DateFilter): PagePerformanceRow[] {
  const { startMs, endMs } = resolveDateBounds(filter);
  const sessions = getAllSessions().filter((s) => inRange(s.startedAt, startMs, endMs));
  const events = getAllEvents().filter((e) => inRange(e.eventTimestamp, startMs, endMs));

  const pageMap = new Map<
    string,
    {
      views: number;
      sessions: Set<string>;
      landingCount: number;
      exitCount: number;
      totalDurationMs: number;
      durationSamples: number;
      bookingSessions: Set<string>;
    }
  >();

  const ensurePage = (url: string) => {
    const key = url || 'home';
    if (!pageMap.has(key)) {
      pageMap.set(key, {
        views: 0,
        sessions: new Set(),
        landingCount: 0,
        exitCount: 0,
        totalDurationMs: 0,
        durationSamples: 0,
        bookingSessions: new Set(),
      });
    }
    return pageMap.get(key)!;
  };

  sessions.forEach((s) => {
    ensurePage(s.landingPage).landingCount += 1;
    if (s.exitPage) {
      ensurePage(s.exitPage).exitCount += 1;
    } else if (s.status !== 'active') {
      ensurePage(s.currentPage).exitCount += 1;
    }
  });

  // Group events by session to compute engagement time between consecutive events
  const eventsBySession = new Map<string, AnalyticsEvent[]>();
  events.forEach((e) => {
    if (!eventsBySession.has(e.sessionId)) eventsBySession.set(e.sessionId, []);
    eventsBySession.get(e.sessionId)!.push(e);

    if (e.eventName === 'page_view') {
      const p = ensurePage(e.pageUrl);
      p.views += 1;
      p.sessions.add(e.sessionId);
    }
    if (e.eventName === 'booking_completed') {
      ensurePage(e.pageUrl).bookingSessions.add(e.sessionId);
    }
  });

  eventsBySession.forEach((sessEvents) => {
    const sorted = sessEvents
      .slice()
      .sort((a, b) => new Date(a.eventTimestamp).getTime() - new Date(b.eventTimestamp).getTime());
    for (let i = 0; i < sorted.length - 1; i++) {
      const diff =
        new Date(sorted[i + 1].eventTimestamp).getTime() -
        new Date(sorted[i].eventTimestamp).getTime();
      if (diff > 0 && diff <= 30 * 60 * 1000) {
        const p = ensurePage(sorted[i].pageUrl);
        p.totalDurationMs += diff;
        p.durationSamples += 1;
      }
    }
  });

  return Array.from(pageMap.entries())
    .map(([pageUrl, data]) => {
      const uniqueSessions = data.sessions.size;
      const bookingsFromPage = data.bookingSessions.size;
      const avgEngagementSec =
        data.durationSamples > 0 ? Math.round(data.totalDurationMs / data.durationSamples / 1000) : 0;
      const conversionRate =
        uniqueSessions > 0 ? Number(((bookingsFromPage / uniqueSessions) * 100).toFixed(1)) : 0;
      return {
        pageUrl,
        views: data.views,
        uniqueSessions,
        landingCount: data.landingCount,
        exitCount: data.exitCount,
        avgEngagementSec,
        bookingsFromPage,
        conversionRate,
      };
    })
    .sort((a, b) => b.views - a.views);
}

export function getDailySummaries(filter: DateFilter): AnalyticsDailySummary[] {
  const { startMs, endMs } = resolveDateBounds(filter);
  const sessions = getAllSessions().filter((s) => inRange(s.startedAt, startMs, endMs));
  const events = getAllEvents().filter((e) => inRange(e.eventTimestamp, startMs, endMs));
  const carts = getAllCarts().filter((c) => inRange(c.createdAt, startMs, endMs));

  const dayMap = new Map<
    string,
    {
      visitors: Set<string>;
      sessions: number;
      pageViews: number;
      carts: number;
      checkouts: Set<string>;
      bookings: Set<string>;
    }
  >();

  const ensureDay = (iso: string) => {
    const date = iso.slice(0, 10);
    if (!dayMap.has(date)) {
      dayMap.set(date, {
        visitors: new Set(),
        sessions: 0,
        pageViews: 0,
        carts: 0,
        checkouts: new Set(),
        bookings: new Set(),
      });
    }
    return dayMap.get(date)!;
  };

  sessions.forEach((s) => {
    const d = ensureDay(s.startedAt);
    d.visitors.add(s.anonymousVisitorId);
    d.sessions += 1;
  });

  events.forEach((e) => {
    const d = ensureDay(e.eventTimestamp);
    if (e.eventName === 'page_view') d.pageViews += 1;
    if (e.eventName === 'checkout_started') d.checkouts.add(e.sessionId);
    if (e.eventName === 'booking_completed') d.bookings.add(e.bookingId || e.sessionId);
  });

  carts.forEach((c) => {
    if (c.items.length > 0 && c.status !== 'cancelled') {
      ensureDay(c.createdAt).carts += 1;
    }
  });

  return Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, d]) => ({
      date,
      visitors: d.visitors.size,
      sessions: d.sessions,
      pageViews: d.pageViews,
      carts: d.carts,
      checkouts: d.checkouts.size,
      completedBookings: d.bookings.size,
      conversionRate:
        d.sessions > 0 ? Number(((d.bookings.size / d.sessions) * 100).toFixed(1)) : 0,
    }));
}
