const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:8000/api'
  : '/api';

function getAuthHeader(): HeadersInit {
  const token = localStorage.getItem('ot_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const api = {
  // Auth
  async login(email: string, password: string) {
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
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { ...getAuthHeader() }
    });
    if (!res.ok) throw new Error('Session expired');
    return res.json();
  },

  // Offers
  async getOffers() {
    const res = await fetch(`${API_BASE}/offers`, {
      headers: { ...getAuthHeader() }
    });
    if (!res.ok) throw new Error('Failed to fetch offers');
    return res.json();
  },

  async getOfferDetails(offertrustId: string) {
    const res = await fetch(`${API_BASE}/offers/${offertrustId}`, {
      headers: { ...getAuthHeader() }
    });
    if (!res.ok) throw new Error('Failed to fetch offer details');
    return res.json();
  },

  async uploadOffer(formData: FormData) {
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
  async getConsents() {
    const res = await fetch(`${API_BASE}/consents`, {
      headers: { ...getAuthHeader() }
    });
    if (!res.ok) throw new Error('Failed to fetch consents');
    return res.json();
  },

  async requestConsent(offerId: number, purpose: string) {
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
    const res = await fetch(`${API_BASE}/fraud/reports`, {
      headers: { ...getAuthHeader() }
    });
    if (!res.ok) throw new Error('Failed to fetch reports');
    return res.json();
  },

  async submitFraudReport(data: any) {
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
    const res = await fetch(`${API_BASE}/fraud/blacklist`);
    if (!res.ok) throw new Error('Failed to fetch blacklist');
    return res.json();
  },

  async addBlacklistEntry(data: any) {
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

  // Analytics & Audit & Notifications
  async getAnalytics() {
    const res = await fetch(`${API_BASE}/analytics/summary`, {
      headers: { ...getAuthHeader() }
    });
    if (!res.ok) throw new Error('Failed to fetch analytics');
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
    const res = await fetch(`${API_BASE}/public/verify/${offertrustId}`);
    if (!res.ok) throw new Error('Verification query failed');
    return res.json();
  }
};
