import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import api from '../api';
import { LogOut, Scan, AlertTriangle, AlertCircle, ShoppingCart, Trash2, Tag } from 'lucide-react';
import clsx from 'clsx';
import { format } from 'date-fns';

export default function CashierPOS() {
  const { user, logout } = useAuthStore();
  const [skuInput, setSkuInput] = useState('');
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Modals/Alerts
  const [fifoAlert, setFifoAlert] = useState(null);
  const [quickSellModal, setQuickSellModal] = useState(null);

  const formatCurrency = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);

  const handleScan = async (e) => {
    e.preventDefault();
    if (!skuInput.trim()) return;

    setLoading(true);
    try {
      // In a real app we'd search product by barcode/id first, 
      // but here we just pass the input as product_id or fetch products and match
      const { data: prodData } = await api.get('/products', { params: { search: skuInput, limit: 1 } });
      if (prodData.products.length === 0) {
        alert("Product not found");
        return;
      }
      const product = prodData.products[0];
      
      const { data } = await api.post('/sales/scan', { product_id: product._id });
      
      if (!data.fifo.compliant) {
        setFifoAlert(data.fifo.alert);
      } else if (data.expiry.suggest_quick_sell && data.batch.discount_price) {
        setQuickSellModal(data);
      } else {
        addToCart(data.product, data.batch, 'standard');
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Scan failed');
    } finally {
      setLoading(false);
      setSkuInput('');
    }
  };

  const addToCart = (product, batch, sellType) => {
    setCart((prev) => {
      const existing = prev.find(item => item.batch_id === batch._id);
      if (existing) {
        if (existing.quantity >= batch.quantity_remaining) {
          alert('Not enough stock in this batch');
          return prev;
        }
        return prev.map(item => item.batch_id === batch._id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, {
        product_id: product._id,
        batch_id: batch._id,
        name: product.name,
        price: sellType === 'discounted' ? batch.discount_price : batch.selling_price,
        original_price: batch.selling_price,
        quantity: 1,
        sell_type: sellType,
        expiry: batch.expiry_date
      }];
    });
    setQuickSellModal(null);
    setFifoAlert(null);
  };

  const completeSale = async () => {
    if (cart.length === 0) return;
    try {
      for (const item of cart) {
        await api.post('/sales/complete', {
          product_id: item.product_id,
          batch_id: item.batch_id,
          quantity_sold: item.quantity,
          sell_type: item.sell_type
        });
      }
      alert('Sale completed successfully!');
      setCart([]);
    } catch (error) {
      alert('Error completing sale');
    }
  };

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="h-screen flex flex-col bg-background selection:bg-brand selection:text-white relative">
      <header className="h-16 flex items-center justify-between px-6 bg-surface border-b border-white/5">
        <div className="flex items-center">
          <Scan className="text-brand mr-2" size={24} />
          <h1 className="font-bold text-xl text-white">IntelliStock POS</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm font-medium text-white">{user?.name}</p>
            <p className="text-xs text-brand font-medium">Lane 01</p>
          </div>
          <button onClick={logout} className="p-2 rounded hover:bg-white/10 text-white/70 hover:text-white transition-colors">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Scanning & Alerts Area */}
        <div className="flex-1 p-6 flex flex-col items-center justify-center relative border-r border-white/5">
          <div className="w-full max-w-md mx-auto">
            <form onSubmit={handleScan} className="relative">
              <input
                type="text"
                autoFocus
                value={skuInput}
                onChange={(e) => setSkuInput(e.target.value)}
                placeholder="Scan Barcode or Search Product..."
                disabled={loading || fifoAlert || quickSellModal}
                className="w-full bg-surface border-2 border-white/10 rounded-xl px-6 py-4 text-2xl text-center font-mono text-white placeholder-white/30 focus:border-brand focus:ring-0 outline-none transition-colors shadow-2xl"
              />
              {loading && <div className="absolute right-6 top-5 animate-pulse text-brand"><Scan /></div>}
            </form>
            <p className="text-center text-white/40 text-sm mt-4">Waiting for scan...</p>
          </div>

          {/* FIFO Alert Banner */}
          {fifoAlert && (
            <div className="absolute inset-x-6 top-6 bg-yellow/90 backdrop-blur-md text-white p-6 rounded-xl shadow-2xl animate-slide-down flex items-start gap-4 z-50 origin-top">
              <AlertTriangle size={32} className="shrink-0 mt-1" />
              <div className="flex-1">
                <h3 className="font-bold text-xl mb-1">FIFO Violation Detected</h3>
                <p className="text-yellow-50">{fifoAlert.message}</p>
                <div className="mt-4 flex gap-3">
                  <button onClick={() => setFifoAlert(null)} className="px-4 py-2 bg-black/20 hover:bg-black/30 rounded font-medium transition-colors cursor-pointer border border-white/10">Acknowledge & Cancel Item</button>
                </div>
              </div>
            </div>
          )}

          {/* Quick-Sell Modal Popup */}
          {quickSellModal && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-6">
              <div className="bg-surface border-2 border-orange/50 rounded-2xl w-full max-w-lg shadow-[0_0_50px_rgba(234,88,12,0.15)] animate-slide-down relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-orange to-red"></div>
                <div className="p-6">
                  <div className="flex items-center gap-3 text-orange mb-4">
                    <AlertCircle size={24} />
                    <h2 className="text-xl font-bold">Near-Expiry Item Scanned</h2>
                  </div>
                  
                  <div className="mb-6">
                    <p className="text-white text-lg font-medium">{quickSellModal.product.name}</p>
                    <p className="text-white/60">Expires in <strong className="text-orange">{quickSellModal.expiry.days_until_expiry} days</strong> ({format(new Date(quickSellModal.batch.expiry_date), 'dd MMM yyyy')})</p>
                  </div>

                  <div className="flex gap-4">
                    <button 
                      onClick={() => addToCart(quickSellModal.product, quickSellModal.batch, 'discounted')}
                      className="flex-1 bg-gradient-to-br from-orange to-red hover:to-orange rounded-xl p-4 text-left transition-transform active:scale-95 group relative overflow-hidden"
                    >
                      <Tag className="absolute right-4 top-4 text-white/20 group-hover:scale-110 transition-transform" size={48} />
                      <p className="text-white/80 font-medium text-sm mb-1 uppercase tracking-wider relative z-10">Discount Price</p>
                      <p className="text-3xl font-bold text-white relative z-10">{formatCurrency(quickSellModal.batch.discount_price)}</p>
                      <span className="inline-block mt-2 text-xs font-semibold bg-white/20 px-2 py-0.5 rounded text-white relative z-10">Manager Recommended</span>
                    </button>
                    
                    <button 
                      onClick={() => addToCart(quickSellModal.product, quickSellModal.batch, 'regular')}
                      className="flex-1 border border-white/10 hover:bg-white/5 rounded-xl p-4 text-left transition-transform active:scale-95"
                    >
                      <p className="text-white/50 font-medium text-sm mb-1 uppercase tracking-wider">Regular Price</p>
                      <p className="text-3xl font-bold text-white/80">{formatCurrency(quickSellModal.batch.selling_price)}</p>
                    </button>
                  </div>
                  
                  <button onClick={() => setQuickSellModal(null)} className="w-full mt-4 py-3 text-white/40 hover:text-white transition-colors uppercase tracking-widest text-xs font-bold font-sans">
                    Cancel Item
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Cart Area */}
        <div className="w-96 bg-black/20 flex flex-col relative z-20">
          <div className="p-4 border-b border-white/5 flex items-center justify-between bg-surface/50">
            <h2 className="font-semibold text-white flex items-center gap-2"><ShoppingCart size={18} className="text-brand" /> Current Cart</h2>
            <span className="bg-brand/20 text-brand text-xs px-2 py-1 rounded font-bold">{cart.length} items</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-white/20">
                <ShoppingCart size={48} className="mb-4 opacity-50" />
                <p>Cart is empty</p>
              </div>
            ) : (
              cart.map((item, i) => (
                <div key={i} className="bg-surface border border-white/5 p-3 rounded-lg flex items-start gap-3 fade-in">
                  <div className="mt-1 font-mono text-sm text-brand font-bold shrink-0">{item.quantity}x</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{item.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-sm text-white/80">{formatCurrency(item.price)}</p>
                      {item.sell_type === 'discounted' && (
                        <span className="text-[10px] bg-orange/20 text-orange border border-orange/20 px-1 rounded uppercase font-bold tracking-wider">Discounted</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-white">{formatCurrency(item.price * item.quantity)}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Total & Pay */}
          <div className="p-6 bg-surface border-t border-white/5 space-y-4">
            <div className="flex justify-between items-end">
              <span className="text-white/60 font-medium">Total</span>
              <span className="text-4xl font-bold tracking-tight text-white">{formatCurrency(total)}</span>
            </div>
            <button 
              onClick={completeSale}
              disabled={cart.length === 0}
              className="w-full btn-primary h-14 text-lg font-bold tracking-wide uppercase disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              Complete Sale
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
