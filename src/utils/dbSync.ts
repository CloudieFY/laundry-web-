let backendAvailable: boolean | null = null;
let healthCheckPromise: Promise<boolean> | null = null;

export async function isBackendDbConnected(): Promise<boolean> {
  if (backendAvailable !== null) return backendAvailable;
  if (healthCheckPromise) return healthCheckPromise;

  healthCheckPromise = fetch('/api/v1/health')
    .then((res) => (res.ok ? res.json() : { dbConnected: false }))
    .then((data) => {
      backendAvailable = Boolean(data?.dbConnected);
      return backendAvailable;
    })
    .catch(() => {
      backendAvailable = false;
      return false;
    })
    .finally(() => {
      // Re-check every 30s if not connected
      setTimeout(() => {
        backendAvailable = null;
        healthCheckPromise = null;
      }, 30000);
    });

  return healthCheckPromise;
}

export async function fetchNamespaceState(
  prefix: 'app' | 'business'
): Promise<Record<string, any> | null> {
  try {
    const ok = await isBackendDbConnected();
    if (!ok) return null;
    const res = await fetch(`/api/v1/state/${prefix}`);
    if (!res.ok) return null;
    const json = await res.json();
    return json?.ok ? json.data : null;
  } catch {
    return null;
  }
}

export function pushStateKey(prefix: 'app' | 'business', key: string, value: any): void {
  isBackendDbConnected().then((ok) => {
    if (!ok) return;
    fetch(`/api/v1/state/${prefix}/${encodeURIComponent(key)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value }),
    }).catch(() => {});
  });
}

export function pushAnalyticsPayload(path: string, payload: any): void {
  isBackendDbConnected().then((ok) => {
    if (!ok) return;
    fetch(`/api/v1/analytics/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {});
  });
}

export function wipeBackendDatabase(): void {
  isBackendDbConnected().then((ok) => {
    if (!ok) return;
    fetch('/api/v1/data/all', { method: 'DELETE' }).catch(() => {});
  });
}
