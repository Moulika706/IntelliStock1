import { useState, useEffect } from 'react';
import api from '../api';
import { Package, Search, Filter, ArrowUpRight, Clock } from 'lucide-react';
import { format } from 'date-fns';

export default function InventoryPage() {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get('/batches');
        setBatches(data.batches);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div className="p-8 flex justify-center"><div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="p-6 max-w-7xl mx-auto flex flex-col h-full gap-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Inventory & FIFO Control</h1>
          <p className="text-white/50 text-sm">Real-time batch tracking and shelf rotation enforcement.</p>
        </div>
        <button className="btn-primary flex items-center gap-2"><Package size={16} /> Add New Batch</button>
      </div>

      <div className="glass-panel overflow-hidden flex flex-col flex-1">
        <div className="p-4 border-b border-white/5 flex gap-4 bg-white/5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 text-white/40" size={16} />
            <input type="text" placeholder="Search by product name or batch ID..." className="input-field pl-10" />
          </div>
          <button className="btn-outline flex items-center gap-2"><Filter size={16} /> Filter</button>
        </div>

        <div className="flex-1 overflow-auto bg-black/20">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-surface sticky top-0 z-10 text-white/50 uppercase text-xs font-semibold tracking-wider">
              <tr>
                <th className="px-6 py-4">Product Name</th>
                <th className="px-6 py-4">Batch ID</th>
                <th className="px-6 py-4 border-l border-white/5">FIFO Pos</th>
                <th className="px-6 py-4 text-right">Qty Left</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Expiry Date</th>
                <th className="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {batches.map(batch => (
                <tr key={batch._id} className="hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-4 text-white font-medium">{batch.product_name}</td>
                  <td className="px-6 py-4 text-white/60 font-mono text-xs">{batch.batch_id}</td>
                  <td className="px-6 py-4 border-l border-white/5">
                    {batch.fifo_position === 1 ? (
                      <span className="inline-flex items-center gap-1 text-green font-bold bg-green/10 px-2 py-0.5 rounded text-xs"><ArrowUpRight size={14} /> NEXT</span>
                    ) : (
                      <span className="text-white/40 font-mono">#{batch.fifo_position}</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="text-lg font-bold text-white">{batch.quantity_remaining}</span>
                    <span className="text-white/40 text-xs ml-1">/ {batch.quantity_received}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 uppercase tracking-wider text-[10px] font-bold rounded-full border ${
                      batch.status === 'active' ? 'bg-green/10 text-green border-green/20' : 
                      batch.status === 'near_expiry' ? 'bg-orange/10 text-orange border-orange/20' : 
                      'bg-white/10 text-white/60 border-white/20'
                    }`}>
                      {batch.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-white/60 font-medium">
                    <div className="flex items-center gap-2">
                       <Clock size={14} className={batch.days_until_expiry < 30 ? 'text-orange' : 'text-white/30'} />
                       {format(new Date(batch.expiry_date), 'dd MMM yyyy')}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                     <button className="text-brand hover:text-white transition-colors text-sm font-medium">Details</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
