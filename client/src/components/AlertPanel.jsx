import React, { useState } from 'react';
import { format } from 'date-fns';
import { Check, Info, TrendingDown, Clock, Search, Filter } from 'lucide-react';
import api from '../api';

const SeverityBadge = ({ severity }) => {
  const styles = {
    critical: 'bg-critical/20 text-critical border-critical/50 shadow-[0_0_10px_rgba(239,68,68,0.3)] animate-pulse',
    red: 'bg-red/20 text-red border-red/30',
    orange: 'bg-orange/20 text-orange border-orange/30',
    yellow: 'bg-yellow/20 text-yellow border-yellow/30',
    green: 'bg-green/20 text-green border-green/30'
  };

  return (
    <span className={`px-2.5 py-1 uppercase tracking-widest text-[10px] font-bold rounded-full border ${styles[severity] || styles.green}`}>
      {severity}
    </span>
  );
};

export default function AlertPanel({ alerts, onActionLogged }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [actionText, setActionText] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');

  const filteredAlerts = alerts.filter(a => {
    if (filter !== 'all' && a.suggestion.severity !== filter) return false;
    if (search && !a.batch.product_name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleAction = async (e) => {
    e.preventDefault();
    if (!selectedAlert) return;
    try {
      await api.post(`/alerts/expiry/${selectedAlert.batch._id}/action`, { action_taken: actionText });
      if (discountPrice) {
         await api.patch(`/batches/${selectedAlert.batch._id}/discount`, { discount_price: Number(discountPrice) });
      }
      onActionLogged();
      setSelectedAlert(null);
      setActionText('');
      setDiscountPrice('');
    } catch (err) {
      alert('Failed to log action');
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface border border-white/5 rounded-2xl overflow-hidden">
      <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/5">
        <h2 className="font-bold text-lg text-white">Active Expiry Alerts</h2>
        <div className="flex gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2 text-white/40" size={16} />
            <input 
              type="text" 
              placeholder="Search product..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-1.5 bg-black/20 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-brand w-48"
            />
          </div>
          <div className="relative">
             <Filter className="absolute left-3 top-2 text-white/40" size={16} />
             <select 
               value={filter} 
               onChange={(e) => setFilter(e.target.value)}
               className="pl-9 pr-8 py-1.5 bg-black/20 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-brand appearance-none"
             >
                <option value="all">All Severities</option>
                <option value="critical">Critical</option>
                <option value="red">Red</option>
                <option value="orange">Orange</option>
                <option value="yellow">Yellow</option>
             </select>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {filteredAlerts.length === 0 ? (
           <div className="flex flex-col items-center justify-center h-40 text-white/30">
               <Check size={32} className="mb-2" />
               <p>No alerts matching criteria</p>
           </div>
        ) : (
          filteredAlerts.map((alert, idx) => (
            <div key={idx} className="glass-card p-5 group flex flex-col gap-4">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <SeverityBadge severity={alert.suggestion.severity} />
                    <h3 className="font-bold text-white text-lg">{alert.batch.product_name}</h3>
                    <span className="text-white/40 text-sm font-mono">{alert.batch.batch_id}</span>
                  </div>
                  <p className="text-white/60 text-sm flex items-center gap-2">
                    <Clock size={14} /> 
                    Expires: {format(new Date(alert.batch.expiry_date), 'dd MMM yyyy')} 
                    <strong className="text-white">({alert.days_until_expiry} days left)</strong>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-white">{alert.batch.quantity_remaining}</p>
                  <p className="text-white/40 text-xs uppercase tracking-wider">Units Left</p>
                </div>
              </div>

              <div className="bg-black/20 p-4 rounded-xl border border-white/5 flex gap-4">
                <Info size={20} className="text-brand shrink-0 mt-0.5" />
                <div className="flex-1 text-sm text-white/80 leading-relaxed">
                  {alert.suggestion.message}
                </div>
              </div>

              <div className="flex justify-between items-center mt-2">
                <div className="flex items-center gap-4 text-xs text-white/50">
                  <span className="flex items-center gap-1"><TrendingDown size={14} /> Velocity: {alert.velocity?.avg_daily_velocity_7d?.toFixed(1)}/day</span>
                  {alert.suggestion.potential_loss > 0 && (
                    <span className="text-orange">Potential Loss: ₹{alert.suggestion.potential_loss.toFixed(0)}</span>
                  )}
                  {alert.batch.alert_action_taken && (
                    <span className="text-green flex items-center gap-1"><Check size={14} /> Action Logged</span>
                  )}
                </div>
                {!alert.batch.alert_action_taken && (
                  <button 
                    onClick={() => setSelectedAlert(alert)}
                    className="btn-outline text-xs"
                  >
                    Take Action
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {selectedAlert && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
             <div className="bg-surface border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl animate-slide-down">
                <h3 className="font-bold text-xl text-white mb-4">Log Action Taken</h3>
                <p className="text-sm text-white/60 mb-6 flex justify-between pr-4">
                    <span>{selectedAlert.batch.product_name}</span>
                    <span className="font-mono">{selectedAlert.batch.batch_id}</span>
                </p>
                
                <form onSubmit={handleAction} className="space-y-4">
                  <div className="space-y-2">
                     <label className="text-sm font-medium text-white/80">Action Taken</label>
                     <textarea 
                        required
                        value={actionText}
                        onChange={e => setActionText(e.target.value)}
                        placeholder="e.g. Applied 20% discount sticker and moved to front shelf..."
                        className="input-field h-24 pt-2 resize-none"
                     ></textarea>
                  </div>

                  {(selectedAlert.suggestion.severity === 'orange' || selectedAlert.suggestion.severity === 'red') && (
                      <div className="space-y-2 p-4 bg-brand/10 border border-brand/20 rounded-xl">
                         <label className="text-sm font-medium text-brand">Set POS Discount Price (Optional snippet)</label>
                         <p className="text-xs text-brand/70 mb-2">This overrides the regular price at the cashier checkout for this batch only.</p>
                         <div className="relative">
                            <span className="absolute left-3 top-2 text-white/50">₹</span>
                            <input 
                              type="number" 
                              min="0"
                              value={discountPrice}
                              onChange={e => setDiscountPrice(e.target.value)}
                              placeholder={`Original: ${selectedAlert.batch.selling_price}`}
                              className="input-field pl-8"
                            />
                         </div>
                      </div>
                  )}

                  <div className="flex gap-3 pt-4">
                     <button type="button" onClick={() => setSelectedAlert(null)} className="flex-1 btn-outline">Cancel</button>
                     <button type="submit" className="flex-1 btn-primary">Save Action</button>
                  </div>
                </form>
             </div>
          </div>
      )}
    </div>
  );
}
