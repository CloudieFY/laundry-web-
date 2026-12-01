import mongoose from 'mongoose';

const StoreStateSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    value: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

const AnalyticsSessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    anonymousVisitorId: { type: String, required: true, index: true },
    startedAt: { type: Date, required: true, index: true },
    lastActiveAt: { type: Date, required: true, index: true },
    endedAt: { type: Date },
    currentPage: { type: String, default: '/' },
    landingPage: { type: String, default: '/' },
    exitPage: { type: String },
    deviceType: { type: String, enum: ['Mobile', 'Tablet', 'Desktop'], default: 'Desktop' },
    browser: { type: String, default: 'Other' },
    trafficSource: { type: String, default: 'Direct', index: true },
    referrer: { type: String, default: 'Direct' },
    utmParameters: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: { type: String, enum: ['active', 'expired', 'ended'], default: 'active', index: true },
    approximateLocation: { type: String },
  },
  { timestamps: true }
);

const AnalyticsEventSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    sessionId: { type: String, required: true, index: true },
    anonymousVisitorId: { type: String, required: true, index: true },
    eventName: { type: String, required: true, index: true },
    eventTimestamp: { type: Date, required: true, index: true },
    pageUrl: { type: String, required: true },
    referrer: { type: String, default: 'Direct' },
    deviceCategory: { type: String, default: 'Desktop' },
    trafficSource: { type: String, default: 'Direct' },
    utmSource: { type: String },
    utmMedium: { type: String },
    utmCampaign: { type: String },
    serviceId: { type: String },
    serviceName: { type: String },
    bookingId: { type: String },
    eventProperties: { type: mongoose.Schema.Types.Mixed },
    source: { type: String, default: 'web' },
    idempotencyKey: { type: String, sparse: true, index: true },
  },
  { timestamps: true }
);

const AnalyticsCartSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, index: true },
    items: { type: [mongoose.Schema.Types.Mixed], default: [] },
    subtotal: { type: Number, default: 0 },
    createdAt: { type: Date, required: true },
    lastUpdatedAt: { type: Date, required: true, index: true },
    checkoutStartedAt: { type: Date },
    bookingId: { type: String },
    status: {
      type: String,
      enum: ['active', 'abandoned', 'recovered', 'completed', 'cancelled'],
      default: 'active',
      index: true,
    },
    trafficSource: { type: String, default: 'Direct' },
  },
  { timestamps: true }
);

export const StoreState =
  mongoose.models.StoreState || mongoose.model('StoreState', StoreStateSchema);
export const AnalyticsSessionModel =
  mongoose.models.AnalyticsSession || mongoose.model('AnalyticsSession', AnalyticsSessionSchema);
export const AnalyticsEventModel =
  mongoose.models.AnalyticsEvent || mongoose.model('AnalyticsEvent', AnalyticsEventSchema);
export const AnalyticsCartModel =
  mongoose.models.AnalyticsCart || mongoose.model('AnalyticsCart', AnalyticsCartSchema);
