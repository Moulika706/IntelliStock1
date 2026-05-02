import { useState, useEffect } from 'react';
import api from '../api';
import AlertPanel from '../components/AlertPanel';
import { AlertOctagon, TrendingUp, DollarSign, Package } from 'lucide-react';

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = async () => {
    try {
      const [alertsRes, summaryRes] = await Promise.all([
        api.get('/alerts/expiry'),
        api.get('/alerts/expiry/summary')
      ]);
      setAlerts(alertsRes.data.alerts);
      setSummary(summaryRes.data.summary);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  if (loading) return <div className="p-8 flex justify-center"><div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="p-6 h-full flex flex-col gap-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-white mb-2">Expiry Pipeline Alerts</h1>
        <p className="text-white/50 text-sm">Proactive actions to minimise waste and recover revenue.</p>
      </div>

      {/* Top Banner Stats */}
      {summary && (
        <div className="grid grid-cols-5 gap-4">
          <div className="glass-card p-4 border-t-2 border-t-critical bg-critical/5 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-16 h-16 bg-critical/10 rounded-bl-full"></div>
            <p className="text-white/40 text-xs uppercase font-bold tracking-wider mb-1">Critical</p>
            <p className="text-3xl font-black text-critical">{summary.critical}</p>
          </div>
          <div className="glass-card p-4 border-t-2 border-t-red bg-red/5">
            <p className="text-white/40 text-xs uppercase font-bold tracking-wider mb-1">Red (1-6d)</p>
            <p className="text-3xl font-black text-red">{summary.red}</p>
          </div>
          <div className="glass-card p-4 border-t-2 border-t-orange bg-orange/5">
            <p className="text-white/40 text-xs uppercase font-bold tracking-wider mb-1">Orange (7-14d)</p>
            <p className="text-3xl font-black text-orange">{summary.orange}</p>
          </div>
          <div className="glass-card p-4 border-t-2 border-t-yellow bg-yellow/5">
            <p className="text-white/40 text-xs uppercase font-bold tracking-wider mb-1">Yellow (15-30d)</p>
            <p className="text-3xl font-black text-yellow">{summary.yellow}</p>
          </div>
          <div className="glass-card p-4 flex items-center justify-center bg-gradient-to-br from-brand/20 to-transparent">
            <div className="text-center">
              <p className="text-white/40 text-xs uppercase font-bold tracking-wider mb-1">Total At Risk</p>
              <p className="text-3xl font-black text-white">{summary.total_at_risk}</p>
            </div>
          </div>
        </div>
      )}

      {/* Main Alert Panel */}
      <div className="flex-1 min-h-0">
        <AlertPanel alerts={alerts} onActionLogged={fetchAlerts} />
      </div>
    </div>
  );
}
