export type AnalyticsEventName =
  | 'page_view'
  | 'service_view'
  | 'pricing_view'
  | 'estimator_opened'
  | 'estimator_item_added'
  | 'estimator_quantity_updated'
  | 'add_to_cart'
  | 'remove_from_cart'
  | 'view_cart'
  | 'checkout_started'
  | 'booking_form_started'
  | 'booking_completed'
  | 'payment_success'
  | 'payment_failed'
  | 'booking_cancelled'
  | 'whatsapp_clicked'
  | 'phone_clicked'
  | 'pickup_availability_checked';

export type DeviceCategory = 'Mobile' | 'Tablet' | 'Desktop';

export type TrafficSourceCategory =
  | 'Direct'
  | 'Google Organic'
  | 'Google Ads'
  | 'Facebook Ads'
  | 'Instagram Ads'
  | 'WhatsApp'
  | 'Other Referral';

export interface UTMParameters {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
}

export interface AnalyticsSession {
  sessionId: string;
  anonymousVisitorId: string;
  startedAt: string;
  lastActiveAt: string;
  endedAt?: string;
  currentPage: string;
  landingPage: string;
  exitPage?: string;
  deviceType: DeviceCategory;
  browser: string;
  trafficSource: TrafficSourceCategory;
  referrer: string;
  utmParameters: UTMParameters;
  status: 'active' | 'expired' | 'ended';
  approximateLocation?: string;
}

export interface AnalyticsEvent {
  id: string;
  sessionId: string;
  anonymousVisitorId: string;
  eventName: AnalyticsEventName;
  eventTimestamp: string;
  pageUrl: string;
  referrer: string;
  deviceCategory: DeviceCategory;
  trafficSource: TrafficSourceCategory;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  serviceId?: string;
  serviceName?: string;
  bookingId?: string;
  eventProperties?: Record<string, string | number | boolean | undefined>;
  source: 'web' | 'mobile_web' | 'system';
  idempotencyKey?: string;
}

export interface AnalyticsCartItem {
  serviceId: string;
  serviceName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export type AnalyticsCartStatus =
  | 'active'
  | 'abandoned'
  | 'recovered'
  | 'completed'
  | 'cancelled';

export interface AnalyticsCart {
  sessionId: string;
  items: AnalyticsCartItem[];
  subtotal: number;
  createdAt: string;
  lastUpdatedAt: string;
  checkoutStartedAt?: string;
  bookingId?: string;
  status: AnalyticsCartStatus;
  trafficSource: TrafficSourceCategory;
}

export interface AnalyticsDailySummary {
  date: string; // YYYY-MM-DD
  visitors: number;
  sessions: number;
  pageViews: number;
  carts: number;
  checkouts: number;
  completedBookings: number;
  conversionRate: number;
}

export interface AnalyticsSettings {
  trackingEnabled: boolean;
  respectDoNotTrack: boolean;
  requireConsent: boolean;
  consentGranted: boolean;
  heartbeatIntervalSec: number;
  activeWindowSec: number;
  abandonmentTimeoutMin: number;
  dataRetentionDays: number;
}

export type DateRangePreset =
  | 'today'
  | 'yesterday'
  | 'last_7_days'
  | 'last_30_days'
  | 'this_month'
  | 'custom';

export interface DateFilter {
  preset: DateRangePreset;
  startDate?: string; // YYYY-MM-DD
  endDate?: string;   // YYYY-MM-DD
}
