import React, { useState, useEffect } from 'react';
import { Auth } from './components/Auth';
import { ClientHome } from './components/ClientHome';
import { DriverHome } from './components/DriverHome';
import { User } from './types';
import { ApiUser, token } from './lib/api';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, LayoutDashboard, User as UserIcon } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'home' | 'profile'>('home');

  // Restore session from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('alfajar_user');
    if (saved && token.get()) {
      try { setUser(JSON.parse(saved)); } catch { /* ignore */ }
    }
  }, []);

  const handleLogin = (apiUser: ApiUser) => {
    const u: User = {
      id: apiUser.id || (apiUser as any)._id,
      phone: apiUser.phone,
      name: apiUser.name,
      role: apiUser.role,
      status: apiUser.status,
      district: apiUser.district,
      vehicleType: apiUser.vehicleType,
      rating: apiUser.rating,
      totalDeliveries: apiUser.totalDeliveries,
      isAvailable: apiUser.isAvailable,
    };
    setUser(u);
    localStorage.setItem('alfajar_user', JSON.stringify(u));
  };

  const handleLogout = () => {
    setUser(null);
    token.clear();
    localStorage.removeItem('alfajar_user');
  };

  const handleUserUpdate = (update: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...update };
    setUser(updated);
    localStorage.setItem('alfajar_user', JSON.stringify(updated));
  };

  if (!user) return <Auth onLogin={handleLogin} />;

  return (
    <div className="min-h-screen bg-surface selection:bg-primary selection:text-white">
      <div className="grainy-bg" />

      <main className="relative z-10">
        <AnimatePresence mode="wait">
          {user.role === 'client' ? (
            <ClientHome key="client" user={user} />
          ) : (
            <DriverHome key="driver" user={user} onUserUpdate={handleUserUpdate} />
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-secondary p-4 flex justify-around items-center z-50">
        <button
          onClick={() => setView('home')}
          className={`flex flex-col items-center gap-1 ${view === 'home' ? 'text-primary' : 'opacity-40'}`}
        >
          <LayoutDashboard className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase">Accueil</span>
        </button>
        <button
          onClick={() => setView('profile')}
          className={`flex flex-col items-center gap-1 ${view === 'profile' ? 'text-primary' : 'opacity-40'}`}
        >
          <UserIcon className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase">Profil</span>
        </button>
        <button
          onClick={handleLogout}
          className="flex flex-col items-center gap-1 opacity-40 hover:opacity-100 transition-opacity"
        >
          <LogOut className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase">Quitter</span>
        </button>
      </nav>

      {/* Profile Overlay */}
      <AnimatePresence>
        {view === 'profile' && (
          <motion.div
            initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 100 }}
            className="fixed inset-0 z-[60] bg-white p-8"
          >
            <div className="flex justify-between items-center mb-12">
              <h2 className="text-4xl">Profil</h2>
              <button onClick={() => setView('home')} className="p-2 bg-surface rounded-xl border-2 border-secondary brutal-shadow">
                <XIcon className="w-6 h-6" />
              </button>
            </div>
            <div className="space-y-8">
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 bg-primary rounded-3xl border-2 border-secondary brutal-shadow flex items-center justify-center rotate-3">
                  <UserIcon className="w-12 h-12 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl">{user.name}</h3>
                  <p className="font-bold opacity-40">{user.phone}</p>
                  <span className="inline-block mt-2 px-3 py-1 bg-secondary text-white text-[10px] font-black uppercase tracking-widest rounded-full">
                    {user.role}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4">
                <div className="p-6 bg-surface rounded-2xl border-2 border-secondary brutal-shadow">
                  <p className="text-xs font-bold uppercase opacity-50 mb-1">Statut du compte</p>
                  <p className={`text-xl font-bold ${user.status === 'active' ? 'text-accent' : user.status === 'pending' ? 'text-yellow-600' : 'text-red-500'}`}>
                    {user.status === 'active' ? 'Actif & Vérifié' : user.status === 'pending' ? 'En attente de validation' : 'Rejeté'}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const XIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);
