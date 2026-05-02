import { useState, useEffect } from 'react';
import api from '../api';
import { ShoppingCart, Calendar, MapPin, Truck, ExternalLink, Activity } from 'lucide-react';

export default function ProcurementPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const fetchReports = async () => {
    try {
      const { data } = await api.get('/procurement/reports');
      setReports(data.reports);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const generateNew = async () => {
    setGenerating(true);
    try {
      await api.get('/procurement/report'); // Triggers generation
      // Save it automatically in demo
      const { data } = await api.post('/procurement/report/save');
      setReports([data.report, ...reports]);
    } catch (err) {
      alert('Failed to generate report');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <div className="p-8 flex justify-center"><div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="p-6 max-w-7xl mx-auto h-full flex flex-col gap-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Automated Procurement AI</h1>
          <p className="text-white/50 text-sm">Generates exact reorder volumes dynamically adapted to upcoming context tags (Weekends, Weather, Festivals).</p>
        </div>
        <button 
          onClick={generateNew} 
          disabled={generating}
          className="btn-primary flex items-center gap-2"
        >
          {generating ? <Activity className="animate-pulse" /> : <ShoppingCart size={18} />}
          {generating ? 'Calculating Vectors...' : 'Generate Reorder Plan'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-6">
        {reports.length === 0 ? (
          <div className="glass-panel p-10 flex flex-col items-center justify-center text-white/30 text-center">
            <Truck size={48} className="mb-4 opacity-20" />
            <p>No procurement reports generated yet.</p>
          </div>
        ) : (
          reports.map(report => (
            <div key={report._id} className="glass-panel overflow-hidden">
              <div className="p-5 border-b border-white/5 bg-gradient-to-r from-brand/10 to-transparent flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-brand/20 border border-brand/30 flex items-center justify-center text-brand font-bold text-xs uppercase">Plan</div>
                  <div>
                    <h3 className="text-white font-bold text-lg">Purchase Order • {new Date(report.generated_at).toLocaleDateString()}</h3>
                    <p className="text-xs text-white/50 font-mono">ID: {report._id?.slice(-8).toUpperCase()}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-white/50 text-xs uppercase font-bold tracking-wider mb-1">Total Estimated Capital</p>
                  <p className="text-white text-xl font-bold font-mono text-green">₹{report.total_estimated_cost.toLocaleString('en-IN')}</p>
                </div>
              </div>
              
              {/* Context active during generation */}
              <div className="px-5 py-3 border-b border-white/5 bg-black/20 flex gap-6 text-sm text-white/60">
                 <div className="flex items-center gap-2"><MapPin size={14} className="text-brand"/> {report.weather_summary?.city || 'Store Location'}</div>
                 {report.context_tags?.is_salary_week && <div className="flex items-center gap-2 text-green"><Calendar size={14} /> Salary Week Target</div>}
                 {report.weather_summary?.is_heatwave && <div className="flex items-center gap-2 text-orange"><Activity size={14} /> Heatwave Buffers Applied</div>}
              </div>

              <div className="p-0 overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-surface/50 text-white/40 uppercase text-xs font-semibold">
                    <tr>
                      <th className="px-5 py-3">Product Name</th>
                      <th className="px-5 py-3 text-right">Current Stock</th>
                      <th className="px-5 py-3 text-right border-l border-white/5 bg-white/5 text-white/70">Suggested Order Qty</th>
                      <th className="px-5 py-3 text-right">Unit Capital</th>
                      <th className="px-5 py-3">AI Reasoning</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {(report.items || []).map((item, i) => (
                      <tr key={i} className="hover:bg-white/5">
                        <td className="px-5 py-4 font-medium text-white">{item.product_name}</td>
                        <td className="px-5 py-4 text-right font-mono text-white/60">{item.current_stock}</td>
                        <td className="px-5 py-4 text-right border-l border-white/5 bg-brand/5">
                          <span className="text-lg font-bold text-brand">{Math.round(item.recommended_order_qty)}</span>
                        </td>
                        <td className="px-5 py-4 text-right font-mono text-white/60">₹{Math.round(item.estimated_cost).toLocaleString('en-IN')}</td>
                        <td className="px-5 py-4">
                           <p className="text-xs text-white/50">{item.reason_text}</p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-4 bg-white/5 border-t border-white/5 flex justify-end">
                 <button className="flex items-center gap-2 text-sm font-medium text-brand hover:text-white transition-colors">
                   Export as EDI <ExternalLink size={14} />
                 </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
