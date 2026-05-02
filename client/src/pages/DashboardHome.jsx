import { useState, useEffect } from 'react';
import api from '../api';
import { Package, AlertTriangle, TrendingUp, DollarSign, Cloud, Calendar, BrainCircuit } from 'lucide-react';
import { format } from 'date-fns';

export default function DashboardHome() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSummary() {
      try {
        const { data } = await api.get('/dashboard/summary');
        setSummary(data.summary);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchSummary();
  }, []);

  if (loading) return <div className="p-8 flex justify-center"><div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin"></div></div>;
  if (!summary) return <div className="p-8 text-white/50">Error loading dashboard</div>;

  const { context_tags, weather, sales_7d, alerts } = summary;

  return (
    <div className="p-6 max-w-7xl mx-auto flex flex-col gap-6">
      <div className="flex justify-between items-end">
        <div>
           <h1 className="text-2xl font-bold text-white mb-1">Store Overview</h1>
           <p className="text-white/50 text-sm">{format(new Date(), 'EEEE, dd MMMM yyyy')}</p>
        </div>
        
        {/* Context Tag Pills */}
        <div className="flex gap-2">
           {context_tags.is_salary_week && (
              <div className="glass-card px-3 py-1.5 flex items-center gap-2 border-brand/30 bg-brand/10">
                 <DollarSign size={14} className="text-brand" />
                 <span className="text-xs font-bold text-brand uppercase tracking-wider">Salary Week</span>
              </div>
           )}
           {context_tags.is_weekend && (
              <div className="glass-card px-3 py-1.5 flex items-center gap-2 border-purple-500/30 bg-purple-500/10">
                 <Calendar size={14} className="text-purple-400" />
                 <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">Weekend</span>
              </div>
           )}
           {context_tags.festival_name && context_tags.festival_proximity_days <= 14 && (
              <div className="glass-card px-3 py-1.5 flex items-center gap-2 border-orange/30 bg-orange/10">
                 <span className="text-orange text-sm leading-none">🎉</span>
                 <span className="text-xs font-bold text-orange uppercase tracking-wider">
                    {context_tags.festival_name}
                    {context_tags.festival_proximity_days === 0 ? ' (Today!)' : ` in ${context_tags.festival_proximity_days}d`}
                 </span>
              </div>
           )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Sales Stats */}
        <div className="glass-panel p-5 flex flex-col justify-between">
           <div className="flex justify-between items-start mb-4">
              <div className="bg-white/5 p-2 rounded-lg"><TrendingUp size={20} className="text-white/70" /></div>
              <span className="text-xs font-medium text-white/40 uppercase">Past 7 Days</span>
           </div>
           <div>
              <p className="text-3xl font-black text-white">₹{sales_7d.total_revenue.toLocaleString('en-IN')}</p>
              <p className="text-white/50 text-sm mt-1">{sales_7d.total_sold} units sold</p>
           </div>
        </div>

        {/* Expiry At Risk */}
        <div className="glass-panel p-5 flex flex-col justify-between border-t-2 border-t-red">
           <div className="flex justify-between items-start mb-4">
              <div className="bg-red/10 p-2 rounded-lg"><AlertTriangle size={20} className="text-red" /></div>
              <span className="text-xs font-medium text-white/40 uppercase">At Risk</span>
           </div>
           <div>
              <p className="text-3xl font-black text-white">{summary.total_at_risk}</p>
              <p className="text-white/50 text-sm mt-1">Batches expiring soon</p>
           </div>
        </div>

        {/* Inventory */}
        <div className="glass-panel p-5 flex flex-col justify-between border-t-2 border-t-brand">
           <div className="flex justify-between items-start mb-4">
              <div className="bg-brand/10 p-2 rounded-lg"><Package size={20} className="text-brand" /></div>
              <span className="text-xs font-medium text-white/40 uppercase">Active Stock</span>
           </div>
           <div>
              <p className="text-3xl font-black text-white">{summary.active_batches}</p>
              <p className="text-white/50 text-sm mt-1">Across {summary.total_products} SKUs</p>
           </div>
        </div>

        {/* Weather API Connect */}
        <div className="glass-panel p-5 flex flex-col justify-between relative overflow-hidden">
           <div className="absolute right-[-20px] top-[-20px] opacity-10">
              <Cloud size={120} />
           </div>
           <div className="flex justify-between items-start mb-2 relative z-10">
              <div className="bg-blue-400/10 p-2 rounded-lg"><Cloud size={20} className="text-blue-400" /></div>
              <span className="text-xs font-medium text-white/40 uppercase">Weather Impact</span>
           </div>
           <div className="relative z-10">
              {weather ? (
                 <>
                    <p className="text-3xl font-black text-white">{weather.temp_max}°C</p>
                    <p className="text-white/70 text-sm mt-1 truncate">{weather.city}</p>
                    {weather.is_heatwave && <p className="text-xs text-orange font-bold mt-1">HEATWAVE ACTIVE</p>}
                    {weather.is_rainy && <p className="text-xs text-blue-400 font-bold mt-1">RAIN EXPECTED</p>}
                 </>
              ) : (
                 <p className="text-white/50 text-sm">Weather data unavailable</p>
              )}
           </div>
        </div>
      </div>
      
      {/* Active Alerts Teaser */}
      <div className="glass-panel overflow-hidden">
         <div className="p-4 border-b border-white/5 bg-white/5 flex justify-between items-center">
            <h2 className="font-bold text-lg text-white">Critical Expiry Risk</h2>
            <button className="text-xs text-brand hover:text-white uppercase tracking-wider font-bold">View Pipeline</button>
         </div>
         <div className="p-6 flex flex-col items-center justify-center text-center">
             <BrainCircuit size={48} className="text-white/20 mb-4" />
             <p className="text-white/70 mb-2">The IntelliStock ML engine runs daily predictions on batch sell-through probability.</p>
             <p className="text-brand text-sm">Navigate to Expiry Alerts to review action plans.</p>
         </div>
      </div>
    </div>
  );
}
