import { useState, useEffect } from 'react';
import api from '../api';
import { Brain, Activity, Clock, Zap, Database } from 'lucide-react';
import { format } from 'date-fns';

export default function PredictionsPage() {
  const [logs, setLogs] = useState([]);
  const [modelInfo, setModelInfo] = useState(null);
  const [feedback, setFeedback] = useState([]);
  
  useEffect(() => {
    async function loadData() {
      try {
        const [infoRes, feedbackRes] = await Promise.all([
          api.get('/ml/model-info'),
          api.get('/ml/feedback')
        ]);
        setModelInfo(infoRes.data.model);
        setFeedback(feedbackRes.data.logs);
      } catch (e) {
        console.error(e);
      }
    }
    loadData();
  }, []);

  return (
    <div className="p-6 max-w-7xl mx-auto h-full flex flex-col gap-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Python ML Inference Engine</h1>
          <p className="text-white/50 text-sm">Status, model configuration, and reinforcement learning log via FastAPI microservice.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Connection Status Card */}
        <div className="glass-panel p-6 border-t-2 border-brand relative overflow-hidden">
           <Brain size={120} className="absolute right-[-20px] bottom-[-20px] text-white/5" />
           <div className="flex justify-between items-center mb-6">
              <h2 className="font-bold text-white uppercase tracking-widest text-sm">Engine Status</h2>
              <span className="flex items-center gap-2 text-green bg-green/10 px-2 py-0.5 rounded text-xs font-bold font-mono">
                 <div className="w-2 h-2 bg-green rounded-full animate-pulse"></div> ONLINE
              </span>
           </div>
           
           <div className="space-y-4 relative z-10">
              <div>
                <p className="text-white/40 text-xs">Model Pipeline</p>
                <p className="text-white font-medium">XGBRegressor (rapid-fuzz enabled)</p>
              </div>
              <div>
                <p className="text-white/40 text-xs">Framework</p>
                <p className="text-white font-medium">FastAPI Python 3.10+</p>
              </div>
              <div className="pt-4 border-t border-white/10 flex flex-col gap-2">
                 <button 
                  onClick={async () => {
                    const btn = document.getElementById('infer-btn');
                    if (btn) btn.disabled = true;
                    try {
                      const { data } = await api.post('/ml/trigger');
                      alert(data.message || 'Inference complete!');
                      window.location.reload(); // Refresh to see updated scores elsewhere
                    } catch (e) {
                      alert('Inference failed: ' + (e.response?.data?.message || e.message));
                    } finally {
                      if (btn) btn.disabled = false;
                    }
                  }}
                  id="infer-btn"
                  className="btn-primary w-full flex justify-center gap-2 disabled:opacity-50"
                 >
                   <Zap size={16}/> Run Engine Now
                 </button>
                 <p className="text-[10px] text-center text-white/30 italic">Calculates stockout & risk for all active batches</p>
              </div>
           </div>
        </div>

        {/* Reinforcement Learning Feedback Log */}
        <div className="glass-panel col-span-2 flex flex-col">
           <div className="p-4 border-b border-white/5 flex gap-2 items-center bg-white/5">
              <Database size={18} className="text-purple-400" />
              <h2 className="font-bold text-white text-lg">Feedback Log Buffer (Pre-Training)</h2>
           </div>
           <div className="flex-1 overflow-auto p-4">
              {feedback.length === 0 ? (
                 <div className="h-full flex flex-col justify-center items-center text-white/30">
                    <Activity size={32} className="mb-2" />
                    <p>No feedback recorded from cashiers yet.</p>
                    <p className="text-xs mt-1 text-center">Manager interventions and FIFO overrides<br/>will appear here for the weekly retrain cycle.</p>
                 </div>
              ) : (
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="text-white/40 uppercase text-[10px] font-semibold tracking-wider">
                    <tr>
                      <th className="pb-3 px-2 text-center">Trained</th>
                      <th className="pb-3 px-2">Recorded At</th>
                      <th className="pb-3 px-2">Batch Ref</th>
                      <th className="pb-3 px-2">Target Variable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {feedback.map(f => (
                      <tr key={f._id} className="font-mono text-xs hover:bg-white/5 transition-colors">
                        <td className="py-2 px-2 text-center">
                           {f.used_in_retraining ? <div className="w-2 h-2 rounded-full bg-green mx-auto"></div> : <div className="w-2 h-2 rounded-full bg-yellow animate-pulse mx-auto"></div>}
                        </td>
                        <td className="py-2 px-2 text-white/70">{format(new Date(f.timestamp), 'MM-dd HH:mm')}</td>
                        <td className="py-2 px-2 text-brand">{f.batch_id}</td>
                        <td className="py-2 px-2 text-orange">Stockout Days Offset = {f.actual_stockout_days}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
           </div>
        </div>

      </div>
    </div>
  );
}
