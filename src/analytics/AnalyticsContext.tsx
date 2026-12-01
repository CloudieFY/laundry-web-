import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useApp } from '../context/AppContext';
import {
  ANALYTICS_CHANNEL_NAME,
  endSession,
  enforceDataRetention,
  getAnalyticsSettings,
  heartbeatSession,
  recordEvent,
  saveAnalyticsSettings,
  startSession,
  syncCartSnapshot,
} from './analyticsStore';
import { AnalyticsEventName, AnalyticsSettings } from './analyticsTypes';

interface AnalyticsContextValue {
  analyticsVersion: number;
  settings: AnalyticsSettings;
  updateSettings: (next: AnalyticsSettings) => void;
  trackEvent: (
    eventName: AnalyticsEventName,
    options?: {
      pageUrl?: string;
      serviceId?: string;
      serviceName?: string;
      bookingId?: string;
      eventProperties?: Record<string, string | number | boolean | undefined>;
      idempotencyKey?: string;
    }
  ) => void;
  refreshNow: () => void;
}

const AnalyticsContext = createContext<AnalyticsContextValue | undefined>(undefined);

export const AnalyticsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentView, cart } = useApp();
  const [analyticsVersion, setAnalyticsVersion] = useState(0);
  const [settings, setSettings] = useState<AnalyticsSettings>(() => getAnalyticsSettings());
  const lastTrackedViewRef = useRef<string | null>(null);

  const refreshNow = useCallback(() => {
    setAnalyticsVersion((v) => v + 1);
  }, []);

  const updateSettings = useCallback(
    (next: AnalyticsSettings) => {
      saveAnalyticsSettings(next);
      setSettings(next);
      refreshNow();
    },
    [refreshNow]
  );

  const trackEvent = useCallback(
    (
      eventName: AnalyticsEventName,
      options?: {
        pageUrl?: string;
        serviceId?: string;
        serviceName?: string;
        bookingId?: string;
        eventProperties?: Record<string, string | number | boolean | undefined>;
        idempotencyKey?: string;
      }
    ) => {
      recordEvent(eventName, {
        ...options,
        pageUrl: options?.pageUrl || currentView,
      });
      refreshNow();
    },
    [currentView, refreshNow]
  );

  // Enforce retention & start session on mount
  useEffect(() => {
    enforceDataRetention();
    startSession(currentView);

    const handlePageHide = () => {
      endSession(currentView);
    };
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);

    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
    };
  }, []);

  // Heartbeat timer (default 25s)
  useEffect(() => {
    const intervalMs = Math.max(10, settings.heartbeatIntervalSec) * 1000;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        heartbeatSession(currentView);
        refreshNow();
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [currentView, settings.heartbeatIntervalSec, refreshNow]);

  // Live cross-tab updates via BroadcastChannel + storage event + 10s fallback poll
  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(ANALYTICS_CHANNEL_NAME);
        channel.onmessage = () => {
          setSettings(getAnalyticsSettings());
          refreshNow();
        };
      }
    } catch {
      // Fallback to storage + polling
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key && e.key.startsWith('tll_analytics_')) {
        setSettings(getAnalyticsSettings());
        refreshNow();
      }
    };
    window.addEventListener('storage', handleStorage);

    const fallbackPoll = window.setInterval(() => {
      refreshNow();
    }, 10000);

    return () => {
      if (channel) channel.close();
      window.removeEventListener('storage', handleStorage);
      window.clearInterval(fallbackPoll);
    };
  }, [refreshNow]);

  // Automatic page_view tracking when currentView changes
  useEffect(() => {
    if (lastTrackedViewRef.current !== currentView) {
      lastTrackedViewRef.current = currentView;
      heartbeatSession(currentView);
      recordEvent('page_view', { pageUrl: currentView });
      refreshNow();
    }
  }, [currentView, refreshNow]);

  // Automatic cart snapshot sync
  useEffect(() => {
    syncCartSnapshot(cart, currentView);
  }, [cart, currentView]);

  return (
    <AnalyticsContext.Provider
      value={{
        analyticsVersion,
        settings,
        updateSettings,
        trackEvent,
        refreshNow,
      }}
    >
      {children}

      {/* Privacy Consent Banner (shown only when requireConsent is enabled & not yet granted) */}
      {settings.requireConsent && !settings.consentGranted && (
        <div className="fixed bottom-20 sm:bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50 bg-[#071B35] text-white rounded-2xl p-4 shadow-2xl border border-white/15">
          <p className="text-xs font-bold text-[#EBCB91]">Privacy &amp; Analytics Consent</p>
          <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
            We use anonymous session analytics to improve service speed and cart recovery. No personal contact details or payment data are stored.
          </p>
          <div className="flex items-center gap-2 mt-3">
            <button
              type="button"
              onClick={() =>
                updateSettings({ ...settings, consentGranted: true, trackingEnabled: true })
              }
              className="flex-1 py-2 px-3 rounded-xl bg-[#EBCB91] text-[#071B35] text-xs font-bold hover:bg-[#dfbd7f]"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() =>
                updateSettings({ ...settings, consentGranted: false, trackingEnabled: false })
              }
              className="py-2 px-3 rounded-xl border border-white/25 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              Decline
            </button>
          </div>
        </div>
      )}
    </AnalyticsContext.Provider>
  );
};

export const useAnalytics = () => {
  const ctx = useContext(AnalyticsContext);
  if (!ctx) {
    throw new Error('useAnalytics must be used within AnalyticsProvider');
  }
  return ctx;
};
