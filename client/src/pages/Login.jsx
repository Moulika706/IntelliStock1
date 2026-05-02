import { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';
import { PackageOpen, Lock, Mail, Loader2 } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('manager@intellistock.in');
  const [password, setPassword] = useState('Manager@123');
  const [error, setError] = useState('');
  
  const { login, loading } = useAuthStore();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    const res = await login(email, password);
    if (res.success) {
      const user = useAuthStore.getState().user;
      navigate(user?.role === 'manager' ? '/manager' : '/cashier');
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-background">
      {/* Dynamic Background Elements */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand/20 rounded-full blur-[120px] mix-blend-screen pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-orange/20 rounded-full blur-[120px] mix-blend-screen pointer-events-none animate-pulse" style={{ animationDelay: '1s' }}></div>

      <div className="w-full max-w-md glass-panel p-8 z-10 animate-slide-down">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-brand/20 rounded-2xl flex items-center justify-center mb-4 border border-brand/30 shadow-[0_0_15px_rgba(59,130,246,0.3)] text-brand">
            <PackageOpen size={36} strokeWidth={1.5} />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">IntelliStock</h1>
          <p className="text-white/50 text-sm mt-2">Intelligent Inventory & Retail OS</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          {error && (
            <div className="p-3 bg-critical/20 border border-critical/50 text-critical rounded-lg text-sm flex items-start">
              <span>{error}</span>
            </div>
          )}
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-white/80 pl-1 block">Work Email</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-white/40">
                <Mail size={18} />
              </div>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field pl-10"
                placeholder="name@store.com"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-white/80 pl-1 block">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-white/40">
                <Lock size={18} />
              </div>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field pl-10"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full btn-primary h-12 flex justify-center items-center mt-6 text-lg tracking-wide"
          >
            {loading ? <Loader2 className="animate-spin" size={24} /> : 'Sign In'}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-white/5 flex gap-4 text-xs text-center text-white/40 justify-center">
          <button onClick={() => { setEmail('manager@intellistock.in'); setPassword('Manager@123'); }} className="hover:text-brand transition-colors">Load Manager Demo</button>
          <span>•</span>
          <button onClick={() => { setEmail('cashier@intellistock.in'); setPassword('Cashier@123'); }} className="hover:text-brand transition-colors">Load Cashier Demo</button>
        </div>
      </div>
    </div>
  );
}
