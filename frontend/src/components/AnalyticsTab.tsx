import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { DollarSign, ShoppingCart, RefreshCw, Undo2, Coins, ArrowUpRight } from 'lucide-react';
import { AnalyticsSnapshot, AnalyticsSummary } from '../types';

// Sample mock data in case the databases are not yet seeded or events haven't run
const SAMPLE_SNAPSHOTS: AnalyticsSnapshot[] = [
  { id: 1, date: '2026-06-25', totalBookings: 8, totalBookingRevenue: 4899.50, refundCount: 1, totalRefundAmount: 189.50, updatedAt: '' },
  { id: 2, date: '2026-06-26', totalBookings: 12, totalBookingRevenue: 7890.00, refundCount: 2, totalRefundAmount: 1088.50, updatedAt: '' },
  { id: 3, date: '2026-06-27', totalBookings: 15, totalBookingRevenue: 12400.00, refundCount: 0, totalRefundAmount: 0, updatedAt: '' },
  { id: 4, date: '2026-06-28', totalBookings: 10, totalBookingRevenue: 5900.00, refundCount: 1, totalRefundAmount: 349.00, updatedAt: '' },
  { id: 5, date: '2026-06-29', totalBookings: 18, totalBookingRevenue: 16800.00, refundCount: 3, totalRefundAmount: 2499.99, updatedAt: '' },
  { id: 6, date: '2026-06-30', totalBookings: 22, totalBookingRevenue: 24500.00, refundCount: 1, totalRefundAmount: 899.00, updatedAt: '' },
  { id: 7, date: '2026-07-01', totalBookings: 25, totalBookingRevenue: 32000.00, refundCount: 2, totalRefundAmount: 1798.00, updatedAt: '' },
];

const SAMPLE_SUMMARY: AnalyticsSummary = {
  totalBookings: 110,
  grossRevenue: 104389.50,
  totalRefunds: 10,
  refundAmount: 6824.99,
  netRevenue: 97564.51
};

export default function AnalyticsTab() {
  const [snapshots, setSnapshots] = useState<AnalyticsSnapshot[]>(SAMPLE_SNAPSHOTS);
  const [summary, setSummary] = useState<AnalyticsSummary>(SAMPLE_SUMMARY);
  const [loading, setLoading] = useState(false);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const dailyRes = await axios.get('/api/analytics/daily');
      const summaryRes = await axios.get('/api/analytics/summary');
      
      if (dailyRes.data && dailyRes.data.length > 0) {
        // Sort daily data by date
        const sorted = [...dailyRes.data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        setSnapshots(sorted);
        setIsLive(true);
      }
      if (summaryRes.data) {
        setSummary(summaryRes.data);
      }
    } catch (err) {
      console.warn("Analytics API offline or empty. Using placeholder sandbox data for preview.", err);
      // Fallback is already set
      setIsLive(false);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  return (
    <div className="space-y-8">
      {/* Top action bar */}
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <h3 className="text-xl font-bold flex items-center gap-2 text-white">
            Daily Financial Snapshots
          </h3>
          <p className="text-gray-400 text-xs">
            {isLive ? (
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Connected to live Analytics Database
              </span>
            ) : (
              <span className="text-purple-400">Sandbox Preview (Local databases uninitialized or empty)</span>
            )}
          </p>
        </div>
        <button
          onClick={fetchAnalytics}
          disabled={loading}
          className="px-4 py-2 border border-gray-800 bg-gray-900 text-gray-300 rounded-xl hover:bg-gray-800 text-xs font-semibold flex items-center gap-2 active:scale-95 disabled:opacity-50 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Metrics
        </button>
      </div>

      {/* Aggregate Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
        {/* Gross Revenue */}
        <div className="rounded-2xl glass-card p-6 space-y-4 border border-indigo-500/10">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Gross Bookings</span>
            <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400"><DollarSign className="w-4 h-4" /></div>
          </div>
          <div className="space-y-1">
            <h4 className="text-2xl font-extrabold text-white">{formatCurrency(summary.grossRevenue)}</h4>
            <p className="text-[10px] text-indigo-400/70 flex items-center gap-0.5"><ArrowUpRight className="w-3.5 h-3.5" /> Gross sales</p>
          </div>
        </div>

        {/* Total Bookings */}
        <div className="rounded-2xl glass-card p-6 space-y-4 border border-purple-500/10">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">Total Bookings</span>
            <div className="p-2 bg-purple-500/10 rounded-lg text-purple-400"><ShoppingCart className="w-4 h-4" /></div>
          </div>
          <div className="space-y-1">
            <h4 className="text-2xl font-extrabold text-white">{summary.totalBookings}</h4>
            <p className="text-[10px] text-purple-400/70">Orders created</p>
          </div>
        </div>

        {/* Refund Count */}
        <div className="rounded-2xl glass-card p-6 space-y-4 border border-rose-500/10">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-rose-300 uppercase tracking-wider">Refund Cases</span>
            <div className="p-2 bg-rose-500/10 rounded-lg text-rose-400"><Undo2 className="w-4 h-4" /></div>
          </div>
          <div className="space-y-1">
            <h4 className="text-2xl font-extrabold text-white">{summary.totalRefunds}</h4>
            <p className="text-[10px] text-rose-400/70">Refunds requested</p>
          </div>
        </div>

        {/* Refund Amount */}
        <div className="rounded-2xl glass-card p-6 space-y-4 border border-rose-500/10">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-rose-300 uppercase tracking-wider">Total Refunded</span>
            <div className="p-2 bg-rose-500/10 rounded-lg text-rose-400"><Coins className="w-4 h-4" /></div>
          </div>
          <div className="space-y-1">
            <h4 className="text-2xl font-extrabold text-white">{formatCurrency(summary.refundAmount)}</h4>
            <p className="text-[10px] text-rose-400/70">Capital returned</p>
          </div>
        </div>

        {/* Net Revenue */}
        <div className="rounded-2xl glass-card p-6 space-y-4 border border-emerald-500/15 bg-emerald-950/5">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">Net Daily Revenue</span>
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400"><DollarSign className="w-4 h-4" /></div>
          </div>
          <div className="space-y-1">
            <h4 className="text-2xl font-extrabold text-white">{formatCurrency(summary.netRevenue)}</h4>
            <p className="text-[10px] text-emerald-400/70">Bookings minus refunds</p>
          </div>
        </div>
      </div>

      {/* Recharts Graphical Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Revenue Time Series */}
        <div className="rounded-2xl glass-panel p-6 space-y-4">
          <div className="space-y-1">
            <h4 className="font-bold text-sm text-gray-300 uppercase tracking-wider">Daily Financial Performance</h4>
            <p className="text-[10px] text-gray-500">Gross revenue generated compared against admin approved refunds</p>
          </div>
          
          <div className="h-80 w-full font-mono text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={snapshots} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorRefunds" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.03)" />
                <XAxis dataKey="date" stroke="rgba(255, 255, 255, 0.3)" />
                <YAxis stroke="rgba(255, 255, 255, 0.3)" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '12px', color: '#F3F4F6' }}
                  formatter={(value: any) => [`$${value}`, '']}
                />
                <Legend wrapperStyle={{ paddingTop: '10px' }} />
                <Area name="Gross Revenue" type="monotone" dataKey="totalBookingRevenue" stroke="#6366F1" fillOpacity={1} fill="url(#colorRevenue)" strokeWidth={2} />
                <Area name="Refund Amount" type="monotone" dataKey="totalRefundAmount" stroke="#F43F5E" fillOpacity={1} fill="url(#colorRefunds)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Daily counts (Bookings vs Refunds) */}
        <div className="rounded-2xl glass-panel p-6 space-y-4">
          <div className="space-y-1">
            <h4 className="font-bold text-sm text-gray-300 uppercase tracking-wider">Transaction Activity Frequency</h4>
            <p className="text-[10px] text-gray-500">Volumetric ratio of order placements compared to refund approvals</p>
          </div>

          <div className="h-80 w-full font-mono text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={snapshots} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.03)" />
                <XAxis dataKey="date" stroke="rgba(255, 255, 255, 0.3)" />
                <YAxis stroke="rgba(255, 255, 255, 0.3)" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '12px', color: '#F3F4F6' }}
                />
                <Legend wrapperStyle={{ paddingTop: '10px' }} />
                <Bar name="Bookings Placed" dataKey="totalBookings" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                <Bar name="Refunds Handled" dataKey="refundCount" fill="#EC4899" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
