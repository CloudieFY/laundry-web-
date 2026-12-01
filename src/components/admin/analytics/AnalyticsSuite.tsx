import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Clock,
  Download,
  Eye,
  Filter,
  Globe,
  Layers,
  MousePointerClick,
  RefreshCw,
  Settings,
  Shield,
  ShoppingCart,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { useAnalytics } from '../../../analytics/AnalyticsContext';
import {
  clearAllAnalyticsData,
  enforceDataRetention,
  getActivityFeed,
  getCartAbandonmentMetrics,
  getConversionFunnel,
  getDailySummaries,
  getLiveVisitors,
  getOverviewMetrics,
  getPagePerformanceMetrics,
  getTrafficSourceMetrics,
} from '../../../analytics/analyticsStore';
import {
  AnalyticsEvent,
  DateFilter,
  DateRangePreset,
  TrafficSourceCategory,
} from '../../../analytics/analyticsTypes';

export type AnalyticsSubTab =
  | 'analytics_overview'
  | 'analytics_live'
  | 'analytics_behaviour'
  | 'analytics_funnel'
  | 'analytics_carts'
  | 'analytics_sources'
  | 'analytics_pages'
  | 'analytics_settings';

interface AnalyticsSuiteProps {
  activeSubTab: AnalyticsSubTab;
  onNavigateSubTab: (tab: AnalyticsSubTab) => void;
}

const DATE_PRESETS: { id: DateRangePreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last_7_days', label: 'Last 7 Days' },
  { id: 'last_30_days', label: 'Last 30 Days' },
  { id: 'this_month', label: 'This Month' },
  { id: 'custom', label: 'Custom Range' },
];

const SOURCE_OPTIONS: (TrafficSourceCategory | 'all')[] = [
  'all',
  'Direct',
  'Google Organic',
  'Google Ads',
  'Facebook Ads',
  'Instagram Ads',
  'WhatsApp',
  'Other Referral',
];

function formatEventDescription(e: AnalyticsEvent): string {
  switch (e.eventName) {
    case 'page_view':
      return `Visitor opened ${e.pageUrl} page`;
    case 'service_view':
      return `Visitor viewed ${e.serviceName || 'Services'}`;
    case 'pricing_view':
      return `Visitor checked Pricing on ${e.pageUrl}`;
    case 'estimator_opened':
      return 'Visitor opened Laundry Estimator';
    case 'estimator_item_added':
      return `Visitor added ${e.serviceName || 'item'} in Estimator`;
    case 'estimator_quantity_updated':
      return `Visitor updated ${e.serviceName || 'item'} quantity in Estimator`;
    case 'add_to_cart':
      return `Visitor added ${e.serviceName || 'item'} to Cart`;
    case 'remove_from_cart':
      return `Visitor removed ${e.serviceName || 'item'} from Cart`;
    case 'view_cart':
      return 'Visitor opened Cart drawer';
    case 'checkout_started':
      return 'Visitor started Checkout';
    case 'booking_form_started':
      return 'Visitor started Booking form';
    case 'booking_completed':
      return `Booking completed${e.bookingId ? ` (${e.bookingId})` : ''}`;
    case 'payment_success':
      return `Payment succeeded${e.bookingId ? ` (${e.bookingId})` : ''}`;
    case 'payment_failed':
      return `Payment failed${e.bookingId ? ` (${e.bookingId})` : ''}`;
    case 'booking_cancelled':
      return `Booking cancelled${e.bookingId ? ` (${e.bookingId})` : ''}`;
    case 'whatsapp_clicked':
      return 'Visitor clicked WhatsApp support';
    case 'phone_clicked':
      return 'Visitor clicked Call store';
    case 'pickup_availability_checked':
      return 'Visitor checked pickup availability';
    default:
      return e.eventName;
  }
}

export const AnalyticsSuite: React.FC<AnalyticsSuiteProps> = ({
  activeSubTab,
  onNavigateSubTab,
}) => {
  const { orders, currentUser, showToast } = useApp();
  const { analyticsVersion, settings, updateSettings, refreshNow } = useAnalytics();

  const [dateFilter, setDateFilter] = useState<DateFilter>({ preset: 'last_7_days' });
  const [funnelSourceFilter, setFunnelSourceFilter] = useState<TrafficSourceCategory | 'all'>('all');
  const [eventFilter, setEventFilter] = useState<string>('all');

  // Permission check: restrict analytics to authorized admin / manager roles
  const isAuthorized = currentUser.role === 'admin' || currentUser.role === 'manager';

  const overview = useMemo(
    () => getOverviewMetrics(dateFilter, orders),
    [dateFilter, orders, analyticsVersion]
  );
  const liveVisitors = useMemo(() => getLiveVisitors(), [analyticsVersion]);
  const activityFeed = useMemo(() => getActivityFeed(80), [analyticsVersion]);
  const funnelStages = useMemo(
    () => getConversionFunnel(dateFilter, funnelSourceFilter),
    [dateFilter, funnelSourceFilter, analyticsVersion]
  );
  const cartMetrics = useMemo(
    () => getCartAbandonmentMetrics(dateFilter),
    [dateFilter, analyticsVersion]
  );
  const trafficSources = useMemo(
    () => getTrafficSourceMetrics(dateFilter, orders),
    [dateFilter, orders, analyticsVersion]
  );
  const pagePerformance = useMemo(
    () => getPagePerformanceMetrics(dateFilter),
    [dateFilter, analyticsVersion]
  );
  const dailySummaries = useMemo(
    () => getDailySummaries(dateFilter),
    [dateFilter, analyticsVersion]
  );

  if (!isAuthorized) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-2">
        <Shield className="w-10 h-10 text-rose-500 mx-auto" />
        <h3 className="text-lg font-extrabold text-slate-900">Admin Permission Required</h3>
        <p className="text-xs text-slate-500">
          Analytics &amp; Customer Behaviour data is restricted to authorized Admin and Manager accounts.
        </p>
      </div>
    );
  }

  const handleExportReport = () => {
    const report = {
      generatedAt: new Date().toISOString(),
      filter: dateFilter,
      overview,
      funnel: funnelStages,
      cartAbandonment: {
        totalCartsCreated: cartMetrics.totalCartsCreated,
        activeCount: cartMetrics.activeCount,
        abandonedCount: cartMetrics.abandonedCount,
        recoveredCount: cartMetrics.recoveredCount,
        abandonmentRate: cartMetrics.abandonmentRate,
        averageCartValue: cartMetrics.averageCartValue,
      },
      trafficSources,
      pagePerformance,
      dailySummaries,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tll_analytics_report_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Analytics report exported!', 'success');
  };

  const filteredActivity =
    eventFilter === 'all'
      ? activityFeed
      : activityFeed.filter((e) => e.eventName === eventFilter);

  const highVisitLowConvPages = pagePerformance.filter(
    (p) => p.views >= 3 && p.conversionRate < 5
  );

  return (
    <div className="space-y-5">
      {/* Top Analytics Header & Global Date Range Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-soft-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>{liveVisitors.length} Live Now</span>
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                Real-time event &amp; session telemetry
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#071B35] mt-1">
              Live Analytics &amp; Customer Behaviour
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={refreshNow}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleExportReport}
              className="px-3.5 py-2 rounded-xl bg-[#071B35] hover:bg-[#102B4C] text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Report</span>
            </button>
          </div>
        </div>

        {/* Date Range Filters */}
        {activeSubTab !== 'analytics_live' && activeSubTab !== 'analytics_settings' && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            {DATE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setDateFilter((prev) => ({ ...prev, preset: p.id }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  dateFilter.preset === p.id
                    ? 'bg-[#071B35] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
            {dateFilter.preset === 'custom' && (
              <div className="flex items-center gap-2 ml-1">
                <input
                  type="date"
                  value={dateFilter.startDate || ''}
                  onChange={(e) =>
                    setDateFilter((prev) => ({ ...prev, startDate: e.target.value }))
                  }
                  className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="date"
                  value={dateFilter.endDate || ''}
                  onChange={(e) =>
                    setDateFilter((prev) => ({ ...prev, endDate: e.target.value }))
                  }
                  className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* 1. OVERVIEW */}
      {activeSubTab === 'analytics_overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {[
              { label: 'Live Visitors', value: overview.liveVisitors, icon: Activity, accent: 'text-emerald-600 bg-emerald-50' },
              { label: 'Unique Visitors', value: overview.uniqueVisitors, icon: Users, accent: 'text-sky-600 bg-sky-50' },
              { label: 'Total Sessions', value: overview.totalSessions, icon: Layers, accent: 'text-indigo-600 bg-indigo-50' },
              { label: 'Page Views', value: overview.pageViews, icon: Eye, accent: 'text-slate-700 bg-slate-100' },
              { label: 'Service Views', value: overview.serviceViews, icon: BarChart3, accent: 'text-amber-600 bg-amber-50' },
              { label: 'Estimator Interactions', value: overview.estimatorInteractions, icon: MousePointerClick, accent: 'text-purple-600 bg-purple-50' },
              { label: 'Add-to-Cart Events', value: overview.addToCartEvents, icon: ShoppingCart, accent: 'text-cyan-600 bg-cyan-50' },
              { label: 'Checkout Started', value: overview.checkoutStarted, icon: Clock, accent: 'text-orange-600 bg-orange-50' },
              { label: 'Completed Bookings', value: overview.completedBookings, icon: TrendingUp, accent: 'text-emerald-700 bg-emerald-50' },
              { label: 'Conversion Rate', value: `${overview.conversionRate}%`, icon: TrendingUp, accent: 'text-[#071B35] bg-[#FAF3E4]' },
              { label: 'Cart Abandonment Rate', value: `${overview.cartAbandonmentRate}%`, icon: AlertTriangle, accent: 'text-rose-600 bg-rose-50' },
            ].map((kpi, idx) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex items-start justify-between gap-2"
                >
                  <div>
                    <p className="text-[11px] font-bold text-slate-500">{kpi.label}</p>
                    <p className="text-2xl font-black text-[#071B35] mt-1">{kpi.value}</p>
                  </div>
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${kpi.accent}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Daily Summary Table */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold text-[#071B35]">Daily Summary</h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateSubTab('analytics_funnel')}
                  className="text-xs font-bold text-sky-600 hover:underline"
                >
                  View Funnel →
                </button>
              </div>
            </div>
            {dailySummaries.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No tracked sessions in the selected date range yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                    <tr>
                      <th className="p-2.5 rounded-l-lg">Date</th>
                      <th className="p-2.5">Visitors</th>
                      <th className="p-2.5">Sessions</th>
                      <th className="p-2.5">Page Views</th>
                      <th className="p-2.5">Carts</th>
                      <th className="p-2.5">Checkouts</th>
                      <th className="p-2.5">Bookings</th>
                      <th className="p-2.5 rounded-r-lg">Conv. Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dailySummaries.map((d) => (
                      <tr key={d.date} className="hover:bg-slate-50">
                        <td className="p-2.5 font-bold text-[#071B35]">{d.date}</td>
                        <td className="p-2.5">{d.visitors}</td>
                        <td className="p-2.5">{d.sessions}</td>
                        <td className="p-2.5">{d.pageViews}</td>
                        <td className="p-2.5">{d.carts}</td>
                        <td className="p-2.5">{d.checkouts}</td>
                        <td className="p-2.5 font-bold text-emerald-700">{d.completedBookings}</td>
                        <td className="p-2.5 font-bold">{d.conversionRate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. LIVE VISITORS */}
      {activeSubTab === 'analytics_live' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-[#071B35]">
                Active Website Sessions ({liveVisitors.length})
              </h3>
              <p className="text-xs text-slate-500">
                Sessions with an activity heartbeat within the last {settings.activeWindowSec} seconds. Anonymous IDs only.
              </p>
            </div>
          </div>

          {liveVisitors.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
              No active visitors right now. Open the storefront in another tab to see live tracking.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                  <tr>
                    <th className="p-2.5">Anonymous Session</th>
                    <th className="p-2.5">Current Page</th>
                    <th className="p-2.5">Landing Page</th>
                    <th className="p-2.5">Started</th>
                    <th className="p-2.5">Device / Browser</th>
                    <th className="p-2.5">Traffic Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {liveVisitors.map((s) => (
                    <tr key={s.sessionId} className="hover:bg-slate-50">
                      <td className="p-2.5 font-mono text-[11px] font-bold text-[#071B35]">
                        {s.sessionId}
                      </td>
                      <td className="p-2.5">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                          {s.currentPage}
                        </span>
                      </td>
                      <td className="p-2.5 text-slate-600">{s.landingPage}</td>
                      <td className="p-2.5 text-slate-500">
                        {new Date(s.startedAt).toLocaleTimeString()}
                      </td>
                      <td className="p-2.5">
                        {s.deviceType} • {s.browser}
                      </td>
                      <td className="p-2.5 font-semibold">{s.trafficSource}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 3. CUSTOMER BEHAVIOUR (LIVE ACTIVITY FEED) */}
      {activeSubTab === 'analytics_behaviour' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-[#071B35]">
                Live Customer Activity Feed
              </h3>
              <p className="text-xs text-slate-500">
                Real-time anonymous event stream updating automatically without page reload.
              </p>
            </div>
            <select
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white"
            >
              <option value="all">All Events</option>
              <option value="page_view">page_view</option>
              <option value="service_view">service_view</option>
              <option value="estimator_opened">estimator_opened</option>
              <option value="estimator_item_added">estimator_item_added</option>
              <option value="add_to_cart">add_to_cart</option>
              <option value="checkout_started">checkout_started</option>
              <option value="booking_completed">booking_completed</option>
              <option value="payment_success">payment_success</option>
              <option value="whatsapp_clicked">whatsapp_clicked</option>
              <option value="phone_clicked">phone_clicked</option>
              <option value="pickup_availability_checked">pickup_availability_checked</option>
            </select>
          </div>

          {filteredActivity.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No tracked events yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
              {filteredActivity.map((evt) => (
                <div
                  key={evt.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 font-mono text-[10px] font-bold text-[#071B35] shrink-0">
                      {evt.eventName}
                    </span>
                    <span className="font-semibold text-slate-800 truncate">
                      {formatEventDescription(evt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-400 shrink-0">
                    <span className="font-mono">{evt.sessionId}</span>
                    <span>{evt.deviceCategory}</span>
                    <span>{new Date(evt.eventTimestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. CONVERSION FUNNEL */}
      {activeSubTab === 'analytics_funnel' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-[#071B35]">
                6-Stage Conversion Funnel
              </h3>
              <p className="text-xs text-slate-500">
                Metric definition: <strong>Unique Sessions</strong> reaching each stage within the selected date range.
              </p>
            </div>
            <select
              value={funnelSourceFilter}
              onChange={(e) => setFunnelSourceFilter(e.target.value as any)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white"
            >
              {SOURCE_OPTIONS.map((src) => (
                <option key={src} value={src}>
                  {src === 'all' ? 'All Traffic Sources' : src}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {funnelStages.map((stage, idx) => (
              <div key={stage.stage} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#071B35] text-white text-[11px] font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold text-[#071B35]">
                      {stage.stage}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-black text-[#071B35]">{stage.sessions} sessions</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                      {stage.conversionFromStartPct}% of visitors
                    </span>
                    {idx > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold">
                        -{stage.dropOffCount} drop-off ({stage.dropOffPct}%)
                      </span>
                    )}
                  </div>
                </div>
                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#071B35] to-[#C59B48] rounded-full transition-all"
                    style={{ width: `${Math.min(100, Math.max(2, stage.conversionFromStartPct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. CART ABANDONMENT */}
      {activeSubTab === 'analytics_carts' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Carts Created', val: cartMetrics.totalCartsCreated },
              { label: 'Active Carts', val: cartMetrics.activeCount },
              { label: 'Abandoned Carts', val: cartMetrics.abandonedCount },
              { label: 'Recovered Carts', val: cartMetrics.recoveredCount },
              { label: 'Abandonment Rate', val: `${cartMetrics.abandonmentRate}%` },
              { label: 'Avg Cart Value', val: `₹${cartMetrics.averageCartValue}` },
            ].map((c, i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
                <p className="text-[11px] font-bold text-slate-500">{c.label}</p>
                <p className="text-xl font-black text-[#071B35] mt-1">{c.val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <h4 className="text-sm font-extrabold text-[#071B35] mb-3">
                Most Abandoned Services / Items
              </h4>
              {cartMetrics.mostAbandonedItems.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  No abandoned carts yet (carts become abandoned after {settings.abandonmentTimeoutMin} mins of inactivity).
                </p>
              ) : (
                <div className="space-y-2">
                  {cartMetrics.mostAbandonedItems.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 text-xs"
                    >
                      <span className="font-bold text-[#071B35]">{item.name}</span>
                      <span className="font-semibold text-rose-700">
                        {item.count} qty • ₹{item.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <h4 className="text-sm font-extrabold text-[#071B35] mb-3">
                Abandoned Cart Sessions
              </h4>
              {cartMetrics.abandonedCarts.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No abandoned cart sessions in this range.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {cartMetrics.abandonedCarts.map((c) => (
                    <div
                      key={c.sessionId}
                      className="p-3 rounded-xl bg-rose-50/60 border border-rose-100 text-xs flex items-center justify-between"
                    >
                      <div>
                        <p className="font-mono font-bold text-[#071B35]">{c.sessionId}</p>
                        <p className="text-[11px] text-slate-500">
                          {c.items.map((i) => `${i.serviceName} (${i.quantity})`).join(', ')}
                        </p>
                      </div>
                      <span className="font-black text-rose-700">₹{c.subtotal}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. TRAFFIC SOURCES */}
      {activeSubTab === 'analytics_sources' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center gap-2 mb-3">
            <Globe className="w-4 h-4 text-[#C59B48]" />
            <h3 className="text-base font-extrabold text-[#071B35]">
              Traffic Source &amp; UTM Attribution
            </h3>
          </div>
          {trafficSources.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No traffic data recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                  <tr>
                    <th className="p-2.5">Source</th>
                    <th className="p-2.5">Visitors</th>
                    <th className="p-2.5">Sessions</th>
                    <th className="p-2.5">Bookings</th>
                    <th className="p-2.5">Conversion Rate</th>
                    <th className="p-2.5">Reconciled Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {trafficSources.map((row) => (
                    <tr key={row.source} className="hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-[#071B35]">{row.source}</td>
                      <td className="p-2.5">{row.visitors}</td>
                      <td className="p-2.5">{row.sessions}</td>
                      <td className="p-2.5 font-bold text-emerald-700">{row.bookings}</td>
                      <td className="p-2.5 font-bold">{row.conversionRate}%</td>
                      <td className="p-2.5 font-bold">₹{row.revenue.toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 7. PAGE PERFORMANCE */}
      {activeSubTab === 'analytics_pages' && (
        <div className="space-y-4">
          {highVisitLowConvPages.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs">
              <p className="font-extrabold text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>High Visits, Low Booking Conversion Pages</span>
              </p>
              <p className="text-amber-800 mt-1">
                {highVisitLowConvPages.map((p) => `${p.pageUrl} (${p.views} views, ${p.conversionRate}% conv)`).join(' • ')}
              </p>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
            <h3 className="text-base font-extrabold text-[#071B35] mb-3">
              Page &amp; Funnel Entry Performance
            </h3>
            {pagePerformance.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No page views recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                    <tr>
                      <th className="p-2.5">Page</th>
                      <th className="p-2.5">Views</th>
                      <th className="p-2.5">Unique Sessions</th>
                      <th className="p-2.5">Landings</th>
                      <th className="p-2.5">Exits</th>
                      <th className="p-2.5">Avg Engagement</th>
                      <th className="p-2.5">Conv. Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagePerformance.map((p) => (
                      <tr key={p.pageUrl} className="hover:bg-slate-50">
                        <td className="p-2.5 font-bold text-[#071B35]">{p.pageUrl}</td>
                        <td className="p-2.5">{p.views}</td>
                        <td className="p-2.5">{p.uniqueSessions}</td>
                        <td className="p-2.5">{p.landingCount}</td>
                        <td className="p-2.5">{p.exitCount}</td>
                        <td className="p-2.5">{p.avgEngagementSec}s</td>
                        <td className="p-2.5 font-bold">{p.conversionRate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 8. ANALYTICS SETTINGS */}
      {activeSubTab === 'analytics_settings' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-5">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#C59B48]" />
            <h3 className="text-base font-extrabold text-[#071B35]">
              Privacy, Retention &amp; Tracking Settings
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="font-bold text-[#071B35]">Enable Analytics Tracking</span>
              <input
                type="checkbox"
                checked={settings.trackingEnabled}
                onChange={(e) =>
                  updateSettings({ ...settings, trackingEnabled: e.target.checked })
                }
                className="w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="font-bold text-[#071B35]">Respect Browser Do-Not-Track</span>
              <input
                type="checkbox"
                checked={settings.respectDoNotTrack}
                onChange={(e) =>
                  updateSettings({ ...settings, respectDoNotTrack: e.target.checked })
                }
                className="w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="font-bold text-[#071B35]">Require User Consent Banner</span>
              <input
                type="checkbox"
                checked={settings.requireConsent}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    requireConsent: e.target.checked,
                    consentGranted: e.target.checked ? settings.consentGranted : true,
                  })
                }
                className="w-4 h-4"
              />
            </label>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="font-bold text-[#071B35]">Active Visitor Window (sec)</span>
              <input
                type="number"
                min={30}
                max={300}
                value={settings.activeWindowSec}
                onChange={(e) =>
                  updateSettings({ ...settings, activeWindowSec: Number(e.target.value) || 75 })
                }
                className="w-20 px-2.5 py-1 rounded-lg border border-slate-300 text-right font-bold"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="font-bold text-[#071B35]">Cart Abandonment Timeout (min)</span>
              <input
                type="number"
                min={5}
                max={1440}
                value={settings.abandonmentTimeoutMin}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    abandonmentTimeoutMin: Number(e.target.value) || 60,
                  })
                }
                className="w-20 px-2.5 py-1 rounded-lg border border-slate-300 text-right font-bold"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="font-bold text-[#071B35]">Data Retention (days)</span>
              <input
                type="number"
                min={7}
                max={365}
                value={settings.dataRetentionDays}
                onChange={(e) =>
                  updateSettings({ ...settings, dataRetentionDays: Number(e.target.value) || 90 })
                }
                className="w-20 px-2.5 py-1 rounded-lg border border-slate-300 text-right font-bold"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                const removed = enforceDataRetention();
                refreshNow();
                showToast(`Retention policy applied (${removed} expired records removed).`, 'info');
              }}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
            >
              Run Retention Purge Now
            </button>
            <button
              type="button"
              onClick={() => {
                clearAllAnalyticsData();
                refreshNow();
                showToast('All analytics records cleared.', 'success');
              }}
              className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All Analytics Data</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
