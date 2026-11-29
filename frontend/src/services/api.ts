const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:8000/api'
  : '/api';

function getAuthHeader(): HeadersInit {
  const token = localStorage.getItem('ot_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// In-memory response cache and in-flight request deduplication
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}
const requestCache = new Map<string, CacheEntry<any>>();
const inFlightRequests = new Map<string, Promise<any>>();

async function cachedFetch<T>(key: string, fetcher: () => Promise<T>, ttlMs = 15000): Promise<T> {
  const cached = requestCache.get(key);
  if (cached && Date.now() - cached.timestamp < ttlMs) {
    return cached.data;
  }
  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key)!;
  }
  const promise = fetcher()
    .then((data) => {
      requestCache.set(key, { data, timestamp: Date.now() });
      inFlightRequests.delete(key);
      return data;
    })
    .catch((err) => {
      inFlightRequests.delete(key);
      throw err;
    });
  inFlightRequests.set(key, promise);
  return promise;
}

export function invalidateApiCache(prefix?: string) {
  if (!prefix) {
    requestCache.clear();
  } else {
    for (const key of requestCache.keys()) {
      if (key.startsWith(prefix)) requestCache.delete(key);
    }
  }
}

export const api = {
  // Auth
  async login(email: string, password: string) {
    invalidateApiCache();
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Login failed');
    }
    return res.json();
  },

  async register(data: any) {
    invalidateApiCache();
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Registration failed');
    }
    return res.json();
  },

  async getMe() {
    return cachedFetch('auth_me', async () => {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: { ...getAuthHeader() }
      });
      if (!res.ok) throw new Error('Session expired');
      return res.json();
    }, 5000);
  },

  // Offers
  async getOffers(skip = 0, limit = 50) {
    return cachedFetch(`offers_${skip}_${limit}`, async () => {
      const res = await fetch(`${API_BASE}/offers?skip=${skip}&limit=${limit}`, {
        headers: { ...getAuthHeader() }
      });
      if (!res.ok) throw new Error('Failed to fetch offers');
      return res.json();
    }, 8000);
  },

  async getOfferDetails(offertrustId: string) {
    return cachedFetch(`offer_${offertrustId}`, async () => {
      const res = await fetch(`${API_BASE}/offers/${offertrustId}`, {
        headers: { ...getAuthHeader() }
      });
      if (!res.ok) throw new Error('Failed to fetch offer details');
      return res.json();
    }, 10000);
  },

  async uploadOffer(formData: FormData) {
    invalidateApiCache('offers');
    invalidateApiCache('analytics');
    const res = await fetch(`${API_BASE}/offers/upload`, {
      method: 'POST',
      headers: { ...getAuthHeader() },
      body: formData
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to upload offer document');
    }
    return res.json();
  },

  async issueOffer(payload: any) {
    invalidateApiCache('offers');
    invalidateApiCache('analytics');
    const res = await fetch(`${API_BASE}/offers/issue`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to issue offer');
    }
    return res.json();
  },

  async updateOfferStatus(offertrustId: string, offerStatus: string) {
    invalidateApiCache('offers');
    invalidateApiCache('analytics');
    const res = await fetch(`${API_BASE}/offers/${offertrustId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify({ offer_status: offerStatus })
    });
    if (!res.ok) throw new Error('Failed to update offer status');
    return res.json();
  },

  async submitVerificationDecision(offertrustId: string, status: string, notes?: string) {
    invalidateApiCache('offers');
    invalidateApiCache('analytics');
    const res = await fetch(`${API_BASE}/offers/${offertrustId}/verify-decision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify({ verification_status: status, notes })
    });
    if (!res.ok) throw new Error('Failed to submit verification decision');
    return res.json();
  },

  // Consents
  async getConsents(skip = 0, limit = 50) {
    return cachedFetch(`consents_${skip}_${limit}`, async () => {
      const res = await fetch(`${API_BASE}/consents?skip=${skip}&limit=${limit}`, {
        headers: { ...getAuthHeader() }
      });
      if (!res.ok) throw new Error('Failed to fetch consents');
      return res.json();
    }, 8000);
  },

  async requestConsent(offerId: number, purpose: string) {
    invalidateApiCache('consents');
    const res = await fetch(`${API_BASE}/consents/request`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify({ offer_id: offerId, purpose })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to request consent');
    }
    return res.json();
  },

  async updateConsent(consentId: number, payload: any) {
    invalidateApiCache('consents');
    const res = await fetch(`${API_BASE}/consents/${consentId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to update consent');
    return res.json();
  },

  // Fraud & Blacklist
  async getFraudReports() {
    return cachedFetch('fraud_reports', async () => {
      const res = await fetch(`${API_BASE}/fraud/reports`, {
        headers: { ...getAuthHeader() }
      });
      if (!res.ok) throw new Error('Failed to fetch reports');
      return res.json();
    }, 10000);
  },

  async submitFraudReport(data: any) {
    invalidateApiCache('fraud');
    const res = await fetch(`${API_BASE}/fraud/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to submit fraud report');
    return res.json();
  },

  async updateReportStatus(reportId: number, status: string, notes?: string) {
    invalidateApiCache('fraud');
    const res = await fetch(`${API_BASE}/fraud/reports/${reportId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify({ status, notes })
    });
    if (!res.ok) throw new Error('Failed to update report status');
    return res.json();
  },

  async getBlacklist() {
    return cachedFetch('fraud_blacklist', async () => {
      const res = await fetch(`${API_BASE}/fraud/blacklist`);
      if (!res.ok) throw new Error('Failed to fetch blacklist');
      return res.json();
    }, 30000);
  },

  async addBlacklistEntry(data: any) {
    invalidateApiCache('fraud');
    const res = await fetch(`${API_BASE}/fraud/blacklist`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to create blacklist record');
    return res.json();
  },

  async submitAppeal(data: any) {
    invalidateApiCache('fraud');
    const res = await fetch(`${API_BASE}/fraud/appeals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to submit appeal');
    return res.json();
  },

  // Analytics, Telemetry & Audit Verification
  async getAnalytics() {
    return cachedFetch('analytics_summary', async () => {
      const res = await fetch(`${API_BASE}/analytics/summary`, {
        headers: { ...getAuthHeader() }
      });
      if (!res.ok) throw new Error('Failed to fetch analytics');
      return res.json();
    }, 15000);
  },

  async getPerformanceTelemetry() {
    const res = await fetch(`${API_BASE}/analytics/metrics`, {
      headers: { ...getAuthHeader() }
    });
    if (!res.ok) throw new Error('Failed to fetch performance telemetry');
    return res.json();
  },

  async verifyAuditLedger() {
    const res = await fetch(`${API_BASE}/audit/verify`, {
      headers: { ...getAuthHeader() }
    });
    if (!res.ok) throw new Error('Failed to run audit ledger verification');
    return res.json();
  },

  async getAuditLogs() {
    const res = await fetch(`${API_BASE}/audit/logs`, {
      headers: { ...getAuthHeader() }
    });
    if (!res.ok) throw new Error('Failed to fetch audit logs');
    return res.json();
  },

  async getNotifications() {
    const res = await fetch(`${API_BASE}/notifications`, {
      headers: { ...getAuthHeader() }
    });
    if (!res.ok) throw new Error('Failed to fetch notifications');
    return res.json();
  },

  async markNotificationRead(id: number) {
    await fetch(`${API_BASE}/notifications/${id}/read`, {
      method: 'PATCH',
      headers: { ...getAuthHeader() }
    });
  },

  // Public Verification (No auth required)
  async publicVerify(offertrustId: string) {
    return cachedFetch(`public_verify_${offertrustId}`, async () => {
      const res = await fetch(`${API_BASE}/public/verify/${offertrustId}`);
      if (!res.ok) throw new Error('Verification query failed');
      return res.json();
    }, 30000);
  }
};
