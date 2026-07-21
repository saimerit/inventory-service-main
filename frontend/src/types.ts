export interface Product {
  id?: number;
  sku: string;
  name: string;
  description: string;
  price: number;
  quantity: number;
}

export interface Booking {
  id: number;
  sku: string;
  quantity: number;
  bookingStatus: 'CONFIRMED' | 'FAILED' | 'PENDING';
  createdAt: string;
}

export interface Invoice {
  id: number;
  bookingId: number;
  sku: string;
  quantity: number;
  amount: number;
  status: 'ISSUED' | 'REFUNDED';
  issuedAt: string;
}

export interface Refund {
  id: number;
  bookingId: number;
  amount: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsSnapshot {
  id: number;
  date: string;
  totalBookings: number;
  totalBookingRevenue: number;
  refundCount: number;
  totalRefundAmount: number;
  updatedAt: string;
}

export interface AnalyticsSummary {
  totalBookings: number;
  grossRevenue: number;
  totalRefunds: number;
  refundAmount: number;
  netRevenue: number;
}
