import { useState, useEffect } from 'react';
import api from '../api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area, CartesianGrid } from 'recharts';
import { TrendingUp, CreditCard, ShoppingBag, Brain } from 'lucide-react';

export default function AnalyticsPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const { data } = await api.get('/sales/history');
        setHistory(data.transactions || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) return <div className="p-8 flex justify-center"><div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin"></div></div>;

  // Process data for charts
  // Group by day for simple demonstration
  const chartDataMap = {};
  history.forEach(tx => {
     // Simplistic date grouping
     const d = new Date(tx.sold_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
     if(!chartDataMap[d]) {
        chartDataMap[d] = { date: d, revenue: 0, profit: 0, items_sold: 0 };
     }
     chartDataMap[d].revenue += tx.total_amount;
     chartDataMap[d].items_sold += tx.quantity_sold;
     // Rough profit margin approx of 25% if actual purchase_price isn't joined
     chartDataMap[d].profit += tx.total_amount * 0.25; 
  });
  
  // Sort naturally by parsing date rough
  const chartData = Object.values(chartDataMap).reverse(); 

  const totalRev = chartData.reduce((acc, c) => acc + c.revenue, 0);
  const totalItems = chartData.reduce((acc, c) => acc + c.items_sold, 0);

  return (
    <div className="p-6 max-w-7xl mx-auto h-full flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-2">Sales Analytics & Forecasts</h1>
        <p className="text-white/50 text-sm">Real-time point of sale visualization over the last 30 days.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="glass-card p-6 border-t-2 border-brand">
            <div className="flex items-center gap-3 mb-4">
               <div className="p-3 rounded-xl bg-brand/20 text-brand"><TrendingUp size={24} /></div>
               <p className="text-white/50 text-sm font-bold uppercase tracking-wider">Total Revenue</p>
            </div>
            <p className="text-4xl font-black text-white font-mono">₹{totalRev.toLocaleString('en-IN')}</p>
         </div>
         <div className="glass-card p-6 border-t-2 border-purple-500">
            <div className="flex items-center gap-3 mb-4">
               <div className="p-3 rounded-xl bg-purple-500/20 text-purple-400"><ShoppingBag size={24} /></div>
               <p className="text-white/50 text-sm font-bold uppercase tracking-wider">Items Sold</p>
            </div>
            <p className="text-4xl font-black text-white font-mono">{totalItems}</p>
         </div>
         <div className="glass-card p-6 border-t-2 border-green">
            <div className="flex items-center gap-3 mb-4">
               <div className="p-3 rounded-xl bg-green/20 text-green"><Brain size={24} /></div>
               <p className="text-white/50 text-sm font-bold uppercase tracking-wider">Transactions</p>
            </div>
            <p className="text-4xl font-black text-white font-mono">{history.length}</p>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-[400px]">
         {/* Chart 1: Revenue Timeline */}
         <div className="glass-panel p-6 flex flex-col">
            <h2 className="font-bold text-white mb-6">Revenue Trajectory</h2>
            <div className="flex-1 w-full h-full min-h-[300px]">
               {chartData.length > 0 ? (
                 <ResponsiveContainer width="100%" height="100%">
                   <AreaChart data={chartData}>
                     <defs>
                        <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                     </defs>
                     <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                     <XAxis dataKey="date" stroke="rgba(255,255,255,0.2)" tick={{fill: 'rgba(255,255,255,0.4)', fontSize: 12}} />
                     <YAxis stroke="rgba(255,255,255,0.2)" tick={{fill: 'rgba(255,255,255,0.4)', fontSize: 12}} tickFormatter={v => `₹${v/1000}k`} />
                     <Tooltip 
                       contentStyle={{backgroundColor: '#111827', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff'}}
                       itemStyle={{color: '#fff', fontWeight: 600}}
                     />
                     <Area type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                   </AreaChart>
                 </ResponsiveContainer>
               ) : (
                  <div className="h-full flex items-center justify-center text-white/30">No transaction data yet. Generate sales via Cashier POS.</div>
               )}
            </div>
         </div>

         {/* Chart 2: Items Sold Bar */}
         <div className="glass-panel p-6 flex flex-col">
            <h2 className="font-bold text-white mb-6">Volume Momentum</h2>
            <div className="flex-1 w-full h-full min-h-[300px]">
               {chartData.length > 0 ? (
                 <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={chartData}>
                     <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                     <XAxis dataKey="date" stroke="rgba(255,255,255,0.2)" tick={{fill: 'rgba(255,255,255,0.4)', fontSize: 12}} />
                     <YAxis stroke="rgba(255,255,255,0.2)" tick={{fill: 'rgba(255,255,255,0.4)', fontSize: 12}} />
                     <Tooltip 
                       cursor={{fill: 'rgba(255,255,255,0.05)'}}
                       contentStyle={{backgroundColor: '#111827', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff'}}
                       itemStyle={{color: '#fff', fontWeight: 600}}
                     />
                     <Bar dataKey="items_sold" fill="#8b5cf6" radius={[4, 4, 0, 0]} barSize={30} />
                   </BarChart>
                 </ResponsiveContainer>
               ) : (
                  <div className="h-full flex items-center justify-center text-white/30">No data available</div>
               )}
            </div>
         </div>
      </div>
      
      {/* Transaction Log Table */}
      <div className="glass-panel overflow-hidden mt-2 flex flex-col min-h-[300px]">
         <div className="p-4 border-b border-white/5 bg-white/5">
            <h2 className="font-bold text-white text-lg flex items-center gap-2"><CreditCard size={18} className="text-brand"/> Recent Point of Sale Activity</h2>
         </div>
         <div className="flex-1 overflow-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-surface/50 text-white/40 uppercase text-xs font-semibold tracking-wider sticky top-0">
                <tr>
                  <th className="px-6 py-4">Transaction ID</th>
                  <th className="px-6 py-4">Date & Time</th>
                  <th className="px-6 py-4">Product Name</th>
                  <th className="px-6 py-4 text-center">Type</th>
                  <th className="px-6 py-4 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {history.slice(0, 50).map((tx, idx) => (
                  <tr key={tx._id || idx} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-3 font-mono text-xs text-brand">{tx.transaction_id}</td>
                    <td className="px-6 py-3 text-white/60">{new Date(tx.sold_at).toLocaleString('en-IN')}</td>
                    <td className="px-6 py-3 text-white font-medium">{tx.product_name || 'N/A'} <span className="text-white/40 font-normal">x{tx.quantity_sold}</span></td>
                    <td className="px-6 py-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${tx.sell_type === 'discounted' ? 'bg-orange/20 text-orange' : 'bg-white/10 text-white/60'}`}>
                         {tx.sell_type}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-white font-bold">₹{tx.total_amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
         </div>
      </div>
    </div>
  );
}
