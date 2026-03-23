const BASE_URL = (import.meta as any).env?.VITE_API_URL || '/api';

const TOKEN_KEY = 'alfajar_token';

export const token = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const jwt = token.get();
  const headers: Record<string, string> = {
    ...(options.body && !(options.body instanceof FormData)
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
    ...(options.headers as Record<string, string> || {}),
  };

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || `Erreur ${res.status}`);
  return data as T;
}

// ── Auth ────────────────────────────────────────────────────────────────────

export const sendOtp = (phone: string) =>
  request<{ success: boolean; message: string }>('/auth/send-otp', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });

export const verifyOtp = (phone: string, code: string, name?: string) =>
  request<{ success: boolean; token: string; user: ApiUser }>('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ phone, code, ...(name ? { name } : {}) }),
  });

export const registerDriver = (form: FormData) =>
  request<{ success: boolean; user: ApiUser }>('/auth/register-driver', {
    method: 'POST',
    body: form,
  });

export const updateFcmToken = (fcmToken: string) =>
  request<{ success: boolean }>('/auth/fcm-token', {
    method: 'PATCH',
    body: JSON.stringify({ fcmToken }),
  });

export const updateProfile = (name: string) =>
  request<{ success: boolean; user: ApiUser }>('/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  });

// ── Districts ────────────────────────────────────────────────────────────────

export const getDistricts = () =>
  request<{ success: boolean; data: ApiDistrict[] }>('/districts');

export const getDistrictPrice = (from: string, to: string) =>
  request<{ success: boolean; data: PriceInfo }>(`/districts/price?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);

// ── Orders ───────────────────────────────────────────────────────────────────

export const createOrder = (body: CreateOrderBody) =>
  request<{ success: boolean; data: ApiOrder }>('/orders', {
    method: 'POST',
    body: JSON.stringify(body),
  });

export const assignOrder = (orderId: string) =>
  request<{ success: boolean; message: string }>(`/orders/${orderId}/assign`, { method: 'POST' });

export const getMyOrders = () =>
  request<{ success: boolean; data: ApiOrder[] }>('/orders/my');

export const getOrder = (orderId: string) =>
  request<{ success: boolean; data: ApiOrder }>(`/orders/${orderId}`);

export const respondToMission = (orderId: string, accepted: boolean) =>
  request<{ success: boolean; message: string }>(`/orders/${orderId}/respond`, {
    method: 'POST',
    body: JSON.stringify({ accepted }),
  });

export const updateOrderStatus = (orderId: string, status: 'picked') =>
  request<{ success: boolean; data: ApiOrder }>(`/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

export const confirmDelivery = (orderId: string, code: string) =>
  request<{ success: boolean; data: ApiOrder }>(`/orders/${orderId}/confirm`, {
    method: 'POST',
    body: JSON.stringify({ code }),
  });

export const cancelOrder = (orderId: string) =>
  request<{ success: boolean; message: string }>(`/orders/${orderId}`, { method: 'DELETE' });

export const reportProblem = (orderId: string, note: string) =>
  request<{ success: boolean; message: string }>(`/orders/${orderId}/report`, {
    method: 'POST',
    body: JSON.stringify({ note }),
  });

// ── Payments ─────────────────────────────────────────────────────────────────

export const getMobileMoneyNumber = () =>
  request<{ success: boolean; number: string }>('/payments/mobile-number');

export const createCashPayment = (orderId: string) =>
  request<{ success: boolean; data: ApiPayment }>('/payments', {
    method: 'POST',
    body: JSON.stringify({ orderId, method: 'cash' }),
  });

export const createMobileMoneyPayment = (orderId: string, receipt: File) => {
  const form = new FormData();
  form.append('orderId', orderId);
  form.append('method', 'mobile_money');
  form.append('receipt', receipt);
  return request<{ success: boolean; data: ApiPayment }>('/payments', { method: 'POST', body: form });
};

// ── Ratings ──────────────────────────────────────────────────────────────────

export const createRating = (orderId: string, score: number) =>
  request<{ success: boolean; data: unknown }>('/ratings', {
    method: 'POST',
    body: JSON.stringify({ orderId, score }),
  });

// ── Drivers ──────────────────────────────────────────────────────────────────

export const updateAvailability = (isAvailable: boolean, district?: string) =>
  request<{ success: boolean; data: unknown }>('/drivers/availability', {
    method: 'PATCH',
    body: JSON.stringify({ isAvailable, ...(district ? { district } : {}) }),
  });

export const getDriverDashboard = () =>
  request<{ success: boolean; data: DriverDashboard }>('/drivers/dashboard');

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ApiUser {
  id: string;
  _id?: string;
  phone: string;
  name: string;
  role: 'client' | 'livreur' | 'admin';
  status: 'pending' | 'active' | 'rejected';
  district?: string;
  vehicleType?: string;
  rating?: number;
  totalDeliveries?: number;
  isAvailable?: boolean;
}

export interface ApiDistrict {
  _id: string;
  name: string;
  adjacentDistricts: string[];
  distanceMatrix: Record<string, number>;
}

export interface PriceInfo {
  price: number;
  distance: number;
  baseFee: number;
  perKmFee: number;
  formula: string;
}

export interface ApiOrder {
  _id: string;
  clientId: { _id: string; name: string; phone: string } | string;
  driverId?: { _id: string; name: string; phone: string; rating: number; totalDeliveries: number; vehicleType: string } | string;
  description: string;
  fromDistrict: string;
  toDistrict: string;
  fromAddress?: string;
  toAddress?: string;
  recipientPhone: string;
  timeSlot: string;
  price: number;
  distance: number;
  status: 'pending' | 'assigned' | 'picked' | 'delivered' | 'cancelled' | 'no_driver';
  confirmationCode?: string;
  statusTimeline: { status: string; at: string }[];
  createdAt: string;
  hasProblem?: boolean;
}

export interface ApiPayment {
  _id: string;
  orderId: string;
  amount: number;
  method: 'cash' | 'mobile_money';
  status: 'pending' | 'confirmed';
  platformFee: number;
  driverAmount: number;
  receiptPhoto?: string;
}

export interface DriverDashboard {
  gainsJour: number;
  missionsJour: number;
  noteMoyenne: number;
  totalMissions: number;
  isAvailable: boolean;
  district: string;
  historique: { id: string; trajet: string; montant: number; date: string; statut: string }[];
}

export interface CreateOrderBody {
  description: string;
  fromDistrict: string;
  toDistrict: string;
  fromAddress?: string;
  toAddress?: string;
  recipientPhone: string;
  timeSlot: string;
}
