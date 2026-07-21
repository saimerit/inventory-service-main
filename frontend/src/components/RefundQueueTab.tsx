import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Check, X, RefreshCw, AlertCircle, Sparkles, Loader } from 'lucide-react';
import { Refund } from '../types';

// Mock refunds in case database is empty or not running
const MOCK_REFUNDS: Refund[] = [
  { id: 1, bookingId: 101, amount: 899.00, reason: 'Accidental purchase, headset is incompatible with my graphics card', status: 'PENDING', createdAt: '2026-07-01T10:15:30Z', updatedAt: '2026-07-01T10:15:30Z' },
  { id: 2, bookingId: 102, amount: 79.99, reason: 'Duplicate transaction charged twice on card', status: 'APPROVED', createdAt: '2026-06-30T14:22:00Z', updatedAt: '2026-06-30T15:00:10Z' },
  { id: 3, bookingId: 103, amount: 2499.99, reason: 'Changed mind, laptop was too expensive', status: 'REJECTED', createdAt: '2026-06-29T11:45:00Z', updatedAt: '2026-06-29T12:30:15Z' },
  { id: 4, bookingId: 104, amount: 189.50, reason: 'RGB glow flickers on cybernetic keyboard, want refund', status: 'PENDING', createdAt: '2026-07-01T12:00:00Z', updatedAt: '2026-07-01T12:00:00Z' },
];

export default function RefundQueueTab() {
  const [refunds, setRefunds] = useState<Refund[]>(MOCK_REFUNDS);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    fetchRefunds();
  }, []);

  const fetchRefunds = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/refunds');
      if (res.data && res.data.length > 0) {
        setRefunds(res.data.reverse()); // latest first
        setIsLive(true);
      }
    } catch (err) {
      console.warn("Refund Service offline. Displaying sandbox demo queue.", err);
      setIsLive(false);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: number) => {
    setActionLoading(id);
    setMessage(null);
    try {
      await axios.post(`/api/refunds/${id}/approve`);
      showNotification('success', `Refund approved. Booking stock replenished and Invoice refunded.`);
      if (isLive) {
        fetchRefunds();
      } else {
        // Fallback local modification for mock data
        setRefunds(prev => prev.map(r => r.id === id ? { ...r, status: 'APPROVED', updatedAt: new Date().toISOString() } : r));
      }
    } catch (err: any) {
      const errMsg = err.response?.data?.message || err.message || "Failed to approve refund.";
      showNotification('error', `Error approving refund: ${errMsg}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: number) => {
    setActionLoading(id);
    setMessage(null);
    try {
      await axios.post(`/api/refunds/${id}/reject`);
      showNotification('success', `Refund request rejected.`);
      if (isLive) {
        fetchRefunds();
      } else {
        // Fallback local modification for mock data
        setRefunds(prev => prev.map(r => r.id === id ? { ...r, status: 'REJECTED', updatedAt: new Date().toISOString() } : r));
      }
    } catch (err: any) {
      const errMsg = err.response?.data?.message || err.message || "Failed to reject refund.";
      showNotification('error', `Error rejecting refund: ${errMsg}`);
    } finally {
      setActionLoading(null);
    }
  };

  const showNotification = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  return (
    <div className="space-y-6">
      {/* Alert Notification */}
      {message && (
        <div className={`fixed bottom-5 right-5 flex items-center gap-3 px-6 py-4 rounded-xl shadow-2xl z-50 transition-all duration-300 transform translate-y-0 ${
          message.type === 'success' ? 'bg-emerald-950/80 border border-emerald-500/30 text-emerald-300' : 'bg-rose-950/80 border border-rose-500/30 text-rose-300'
        }`}>
          {message.type === 'success' ? <Check className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <span className="font-medium text-sm">{message.text}</span>
        </div>
      )}

      {/* Header bar */}
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            Refund Request Administration
          </h3>
          <p className="text-gray-400 text-xs">
            {isLive ? (
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Connected to live Refund Service
              </span>
            ) : (
              <span className="text-purple-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Sandbox Mode (Mock queue preview)
              </span>
            )}
          </p>
        </div>
        <button
          onClick={fetchRefunds}
          disabled={loading}
          className="px-4 py-2 border border-gray-800 bg-gray-900 text-gray-300 rounded-xl hover:bg-gray-800 text-xs font-semibold flex items-center gap-2 active:scale-95 disabled:opacity-50 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Queue
        </button>
      </div>

      {/* Queue Table */}
      <div className="rounded-2xl glass-panel overflow-hidden border border-gray-800/40">
        {loading ? (
          <div className="py-24 text-center">
            <Loader className="w-8 h-8 text-indigo-500 animate-spin mx-auto mb-2" />
            <p className="text-sm text-gray-400">Fetching refund requests...</p>
          </div>
        ) : refunds.length === 0 ? (
          <div className="py-24 text-center text-gray-500">
            <X className="w-12 h-12 stroke-[1] mx-auto text-gray-700 mb-2" />
            <p className="text-sm">Refund queue is completely clear.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-900/50 border-b border-gray-800/60 text-gray-400 text-xs font-bold uppercase tracking-wider">
                  <th className="py-4 px-6">Refund ID</th>
                  <th className="py-4 px-6">Booking Context</th>
                  <th className="py-4 px-6">Refund Amount</th>
                  <th className="py-4 px-6 max-w-xs">Customer Reason</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/30 text-sm">
                {refunds.map((refund) => (
                  <tr key={refund.id} className="hover:bg-gray-800/20 transition-colors">
                    <td className="py-4 px-6 font-mono text-xs text-gray-400">#{refund.id}</td>
                    <td className="py-4 px-6">
                      <div className="space-y-0.5">
                        <span className="font-semibold text-gray-200">#Booking {refund.bookingId}</span>
                        <p className="text-[10px] text-gray-500">{new Date(refund.createdAt).toLocaleString()}</p>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-mono font-bold text-white">${refund.amount.toFixed(2)}</td>
                    <td className="py-4 px-6 max-w-xs text-xs text-gray-400 leading-relaxed truncate hover:text-clip hover:whitespace-normal" title={refund.reason}>
                      {refund.reason}
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                        refund.status === 'PENDING' ? 'bg-amber-950/60 text-amber-400 border border-amber-500/20' :
                        refund.status === 'APPROVED' ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/20' :
                        'bg-rose-950/60 text-rose-400 border border-rose-500/20'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          refund.status === 'PENDING' ? 'bg-amber-400' :
                          refund.status === 'APPROVED' ? 'bg-emerald-400' :
                          'bg-rose-400'
                        }`}></span>
                        {refund.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      {refund.status === 'PENDING' ? (
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => handleReject(refund.id)}
                            disabled={actionLoading !== null}
                            className="p-1.5 bg-rose-950/60 text-rose-400 hover:bg-rose-950 border border-rose-500/20 rounded-lg transition-all active:scale-95 disabled:opacity-40"
                            title="Reject Request"
                          >
                            {actionLoading === refund.id ? <Loader className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => handleApprove(refund.id)}
                            disabled={actionLoading !== null}
                            className="p-1.5 bg-emerald-950/60 text-emerald-400 hover:bg-emerald-950 border border-emerald-500/20 rounded-lg transition-all active:scale-95 disabled:opacity-40"
                            title="Approve & Publish to Kafka"
                          >
                            {actionLoading === refund.id ? <Loader className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-gray-500 italic">
                          Resolved {new Date(refund.updatedAt).toLocaleDateString()}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
