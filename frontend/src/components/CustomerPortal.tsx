import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ShoppingBag, History, CreditCard, RotateCcw, AlertCircle, CheckCircle2, ShoppingCart, Loader } from 'lucide-react';
import { Product, Booking, Invoice } from '../types';

// Mock Catalog Products that the database contains or can seed
const CATALOG_PRODUCTS: Product[] = [
  { sku: 'PROD100', name: 'Quantum Laptop X1', description: 'Next-gen silicon with holographic display', price: 2499.99, quantity: 25 },
  { sku: 'PROD200', name: 'HoloLens VR Goggles', description: 'Immersive spatial computing system', price: 899.00, quantity: 40 },
  { sku: 'PROD300', name: 'Cybernetic Keyboard', description: 'Opto-mechanical keys with liquid RGB glow', price: 189.50, quantity: 80 },
  { sku: 'PROD400', name: 'AI Co-Processor Core', description: 'Local neural accelerator with 500 TOPS', price: 349.00, quantity: 50 },
  { sku: 'PROD500', name: 'Biometric Security Key', description: 'Quantum encrypted cryptographic physical key', price: 79.99, quantity: 150 },
];

export default function CustomerPortal() {
  const [products, setProducts] = useState<Product[]>(CATALOG_PRODUCTS);
  const [cart, setCart] = useState<{ [sku: string]: number }>({});
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [invoices, setInvoices] = useState<{ [bookingId: number]: Invoice }>({});
  const [loading, setLoading] = useState(false);
  const [bookingLoading, setBookingLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  // Refund Request Modal State
  const [showRefundModal, setShowRefundModal] = useState<Booking | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [refundAmount, setRefundAmount] = useState<number>(0);

  useEffect(() => {
    fetchBookings();
    syncLiveStock();
  }, []);

  const syncLiveStock = async () => {
    const updated = [...products];
    for (let i = 0; i < updated.length; i++) {
      try {
        const res = await axios.get(`/api/inventory/${updated[i].sku}`);
        if (res.data) {
          updated[i] = { ...updated[i], price: res.data.price, quantity: res.data.quantity };
        }
      } catch (err) {
        // Stock not yet seeded or API offline, fallback to mock catalog defaults
      }
    }
    setProducts(updated);
  };

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/bookings');
      setBookings(res.data.reverse()); // latest first
      // Fetch associated invoices
      res.data.forEach((booking: Booking) => {
        fetchInvoice(booking.id);
      });
    } catch (err) {
      console.error("Failed to fetch bookings", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchInvoice = async (bookingId: number) => {
    try {
      const res = await axios.get(`/api/invoices/booking/${bookingId}`);
      if (res.data) {
        setInvoices(prev => ({ ...prev, [bookingId]: res.data }));
      }
    } catch (err) {
      // Invoice may not be generated yet or Kafka consumer has delay
    }
  };

  const addToCart = (sku: string, maxQty: number) => {
    const current = cart[sku] || 0;
    if (current < maxQty) {
      setCart({ ...cart, [sku]: current + 1 });
      showNotification('success', `Added to cart.`);
    } else {
      showNotification('error', `Cannot exceed available stock.`);
    }
  };

  const updateCartQty = (sku: string, qty: number, maxQty: number) => {
    if (qty <= 0) {
      const updated = { ...cart };
      delete updated[sku];
      setCart(updated);
      return;
    }
    if (qty > maxQty) {
      showNotification('error', `Cannot exceed available stock.`);
      return;
    }
    setCart({ ...cart, [sku]: qty });
  };

  const checkout = async (sku: string) => {
    const qty = cart[sku];
    if (!qty) return;

    setBookingLoading(sku);
    setMessage(null);

    try {
      const res = await axios.post('/api/bookings', { sku, quantity: qty });
      if (res.data) {
        showNotification('success', `Booking successful! Booking ID: ${res.data.id}`);
        // Clear item from cart
        const updatedCart = { ...cart };
        delete updatedCart[sku];
        setCart(updatedCart);
        // Refresh bookings list
        fetchBookings();
        // Sync product stock
        setTimeout(syncLiveStock, 800);
      }
    } catch (err: any) {
      const errMsg = err.response?.data?.message || err.message || "Reservation failed.";
      showNotification('error', `Booking failed: ${errMsg}`);
    } finally {
      setBookingLoading(null);
    }
  };

  const showNotification = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const openRefundModal = (booking: Booking) => {
    const invoice = invoices[booking.id];
    const totalAmount = invoice ? invoice.amount : 0;
    setShowRefundModal(booking);
    setRefundAmount(totalAmount);
    setRefundReason('');
  };

  const handleRequestRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showRefundModal) return;

    try {
      const res = await axios.post('/api/refunds', {
        bookingId: showRefundModal.id,
        amount: refundAmount,
        reason: refundReason
      });
      if (res.data) {
        showNotification('success', `Refund request submitted successfully.`);
        setShowRefundModal(null);
        // Refresh bookings and invoice records (status changes to refund pending status check)
        fetchBookings();
      }
    } catch (err: any) {
      const errMsg = err.response?.data?.message || err.message || "Failed to request refund.";
      showNotification('error', errMsg);
    }
  };

  return (
    <div className="space-y-10 animate-fade-in">
      {/* Global Alert Notification */}
      {message && (
        <div className={`fixed bottom-5 right-5 flex items-center gap-3 px-6 py-4 rounded-xl shadow-2xl z-50 transition-all duration-300 transform translate-y-0 ${
          message.type === 'success' ? 'bg-emerald-950/80 border border-emerald-500/30 text-emerald-300' : 'bg-rose-950/80 border border-rose-500/30 text-rose-300'
        }`}>
          {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <span className="font-medium text-sm">{message.text}</span>
        </div>
      )}

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl glass-panel p-8 md:p-10 flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl -z-10"></div>
        <div className="space-y-2 max-w-xl text-center md:text-left">
          <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            Developer Cyber Store
          </h2>
          <p className="text-gray-400 text-sm md:text-base leading-relaxed">
            Order next-generation cyber components directly linked to our real-time inventory system with optimistic database locking.
          </p>
        </div>
        <button onClick={syncLiveStock} className="px-5 py-2.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 font-medium hover:bg-indigo-500/20 active:scale-95 transition-all text-sm flex items-center gap-2">
          <RotateCcw className="w-4 h-4" /> Sync Live Stock
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Product Catalog - 2 Cols */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-indigo-400" />
            <h3 className="text-xl font-bold">Hardware Components</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {products.map((product) => (
              <div key={product.sku} className="rounded-2xl glass-card p-6 flex flex-col justify-between hover:border-indigo-500/30 hover:shadow-[0_0_20px_rgba(99,102,241,0.08)] transition-all duration-300 relative group">
                {product.quantity === 0 && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] rounded-2xl flex items-center justify-center z-10">
                    <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider">Out Of Stock</span>
                  </div>
                )}
                
                <div className="space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="font-bold text-lg text-gray-200 group-hover:text-indigo-400 transition-colors">{product.name}</h4>
                    <span className="font-mono text-xs text-gray-500 select-all">{product.sku}</span>
                  </div>
                  <p className="text-gray-400 text-xs leading-relaxed">{product.description}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-gray-800/40 flex justify-between items-center">
                  <div className="space-y-1">
                    <span className="text-2xl font-extrabold text-white">${product.price.toFixed(2)}</span>
                    <p className="text-[10px] text-gray-500">Stock: <span className="font-mono text-gray-300 font-semibold">{product.quantity} units</span></p>
                  </div>
                  <button 
                    onClick={() => addToCart(product.sku, product.quantity)}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-medium text-xs hover:bg-indigo-500 active:scale-95 transition-all"
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Shopping Cart Sidebar */}
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-purple-400" />
            <h3 className="text-xl font-bold">Your Booking Cart</h3>
          </div>

          <div className="rounded-2xl glass-panel p-6 space-y-6">
            {Object.keys(cart).length === 0 ? (
              <div className="py-12 text-center text-gray-500 space-y-2">
                <ShoppingCart className="w-12 h-12 stroke-[1] mx-auto text-gray-700" />
                <p className="text-sm">Your cart is currently empty</p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="divide-y divide-gray-800/60 max-h-96 overflow-y-auto pr-2">
                  {Object.entries(cart).map(([sku, qty]) => {
                    const product = products.find(p => p.sku === sku);
                    if (!product) return null;
                    const itemTotal = product.price * qty;

                    return (
                      <div key={sku} className="py-4 first:pt-0 last:pb-0 space-y-3">
                        <div className="flex justify-between items-start gap-3">
                          <div>
                            <h5 className="font-semibold text-sm text-gray-200">{product.name}</h5>
                            <span className="text-[10px] text-gray-500 font-mono">${product.price} / unit</span>
                          </div>
                          <span className="font-bold text-sm text-white">${itemTotal.toFixed(2)}</span>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => updateCartQty(sku, qty - 1, product.quantity)}
                              className="w-7 h-7 rounded-lg bg-gray-800 flex items-center justify-center font-bold hover:bg-gray-700 text-gray-300"
                            >
                              -
                            </button>
                            <span className="font-mono text-sm font-bold text-white w-6 text-center">{qty}</span>
                            <button 
                              onClick={() => updateCartQty(sku, qty + 1, product.quantity)}
                              className="w-7 h-7 rounded-lg bg-gray-800 flex items-center justify-center font-bold hover:bg-gray-700 text-gray-300"
                            >
                              +
                            </button>
                          </div>
                          
                          <button
                            onClick={() => checkout(sku)}
                            disabled={bookingLoading === sku}
                            className="px-4 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg font-medium text-xs hover:from-indigo-500 hover:to-purple-500 active:scale-95 transition-all flex items-center gap-1.5 disabled:opacity-50"
                          >
                            {bookingLoading === sku ? <Loader className="w-3.5 h-3.5 animate-spin" /> : 'Confirm Booking'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Order & Booking History */}
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-indigo-400" />
          <h3 className="text-xl font-bold">Booking & Order History</h3>
        </div>

        <div className="rounded-2xl glass-panel overflow-hidden border border-gray-800/40">
          {loading ? (
            <div className="py-24 text-center">
              <Loader className="w-8 h-8 text-indigo-500 animate-spin mx-auto mb-2" />
              <p className="text-sm text-gray-400">Fetching order history...</p>
            </div>
          ) : bookings.length === 0 ? (
            <div className="py-24 text-center text-gray-500">
              <History className="w-12 h-12 stroke-[1] mx-auto text-gray-700 mb-2" />
              <p className="text-sm">No historical bookings found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-900/50 border-b border-gray-800/60 text-gray-400 text-xs font-bold uppercase tracking-wider">
                    <th className="py-4 px-6">Booking Details</th>
                    <th className="py-4 px-6">Quantity</th>
                    <th className="py-4 px-6">Financial Invoice</th>
                    <th className="py-4 px-6">Kafka Event State</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/30 text-sm">
                  {bookings.map((booking) => {
                    const invoice = invoices[booking.id];
                    return (
                      <tr key={booking.id} className="hover:bg-gray-800/20 transition-colors">
                        <td className="py-4 px-6">
                          <div className="space-y-1">
                            <span className="font-semibold text-gray-200">#Booking {booking.id}</span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs text-gray-400">{booking.sku}</span>
                              <span className="text-gray-600">&bull;</span>
                              <span className="text-[11px] text-gray-500">{new Date(booking.createdAt).toLocaleString()}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 font-mono font-medium text-gray-300">{booking.quantity} units</td>
                        <td className="py-4 px-6">
                          {invoice ? (
                            <div className="space-y-1">
                              <span className="font-bold text-white">${invoice.amount.toFixed(2)}</span>
                              <div className="flex items-center gap-1.5">
                                <CreditCard className="w-3 h-3 text-indigo-400" />
                                <span className={`text-[10px] font-semibold uppercase tracking-wider ${
                                  invoice.status === 'REFUNDED' ? 'text-rose-400' : 'text-emerald-400'
                                }`}>
                                  {invoice.status}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-500 italic text-xs">Generating...</span>
                          )}
                        </td>
                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                            booking.bookingStatus === 'CONFIRMED' ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/20' : 'bg-rose-950/60 text-rose-400 border border-rose-500/20'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${booking.bookingStatus === 'CONFIRMED' ? 'bg-emerald-400' : 'bg-rose-400'}`}></span>
                            {booking.bookingStatus}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => openRefundModal(booking)}
                            disabled={!invoice || invoice.status === 'REFUNDED' || booking.bookingStatus !== 'CONFIRMED'}
                            className="px-3.5 py-1.5 border border-rose-500/30 text-rose-400 rounded-xl hover:bg-rose-500/10 active:scale-95 transition-all text-xs font-semibold flex items-center gap-1 ml-auto disabled:opacity-30 disabled:pointer-events-none"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Request Refund
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Refund Request Modal */}
      {showRefundModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
          <div className="glass-panel w-full max-w-lg rounded-2xl p-6 relative border border-gray-800/60 shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-4">Request Booking Refund</h3>
            
            <form onSubmit={handleRequestRefund} className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Booking ID</label>
                <input 
                  type="text" 
                  disabled 
                  value={`#${showRefundModal.id} - ${showRefundModal.sku}`} 
                  className="w-full px-4 py-2.5 rounded-xl bg-gray-900 border border-gray-800 text-gray-400 font-mono text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Refund Amount ($)</label>
                <input 
                  type="number" 
                  required
                  step="0.01"
                  min="0.01"
                  max={invoices[showRefundModal.id]?.amount}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(parseFloat(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-xl glass-input text-white font-mono text-sm"
                />
                <p className="text-[10px] text-gray-500">Max refundable amount is: ${invoices[showRefundModal.id]?.amount?.toFixed(2)}</p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Reason for Refund</label>
                <textarea 
                  required
                  rows={3}
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Explain why you are requesting a refund..."
                  className="w-full px-4 py-2.5 rounded-xl glass-input text-white text-sm"
                />
              </div>

              <div className="flex gap-3 justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setShowRefundModal(null)}
                  className="px-5 py-2 rounded-xl bg-gray-800 text-gray-300 font-semibold text-xs hover:bg-gray-700 active:scale-95 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 text-white rounded-xl font-semibold text-xs hover:bg-rose-500 active:scale-95 transition-all"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
