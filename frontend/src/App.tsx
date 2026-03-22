import React, { useState, useEffect } from 'react';
import { Auth } from './components/Auth';
import { ClientHome } from './components/ClientHome';
import { DriverHome } from './components/DriverHome';
import { User, Order } from './types';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, LayoutDashboard, Package, User as UserIcon } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [view, setView] = useState<'home' | 'profile'>('home');

  // Load mock data or persistence
  useEffect(() => {
    const savedUser = localStorage.getItem('alfajar_user');
    const savedOrders = localStorage.getItem('alfajar_orders');
    if (savedUser) setUser(JSON.parse(savedUser));
    if (savedOrders) setOrders(JSON.parse(savedOrders));
  }, []);

  useEffect(() => {
    if (user) localStorage.setItem('alfajar_user', JSON.stringify(user));
    localStorage.setItem('alfajar_orders', JSON.stringify(orders));
  }, [user, orders]);

  const handleLogin = (userData: User) => {
    setUser(userData);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('alfajar_user');
  };

  const handleCreateOrder = (orderData: Partial<Order>) => {
    const newOrder: Order = {
      id: Math.random().toString(36).substr(2, 9),
      ...orderData as any
    };
    setOrders([newOrder, ...orders]);
  };

  const handleUpdateStatus = (orderId: string, status: Order['status']) => {
    setOrders(orders.map(o => {
      if (o.id === orderId) {
        return { 
          ...o, 
          status, 
          driverId: status === 'assigned' ? user?.id : o.driverId 
        };
      }
      return o;
    }));
  };

  const handleToggleAvailability = () => {
    if (user) setUser({ ...user, isAvailable: !user.isAvailable });
  };

  const handleUpdateDistrict = (district: string) => {
    if (user) setUser({ ...user, district });
  };

  const handleRateDriver = (orderId: string, rating: number) => {
    // In a real app, this would update the driver's average
    setOrders(orders.map(o => o.id === orderId ? { ...o, status: 'delivered' } : o));
    alert(`Merci pour votre note de ${rating} étoiles !`);
  };

  if (!user) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-surface selection:bg-primary selection:text-white">
      <div className="grainy-bg" />
      
      <main className="relative z-10">
        <AnimatePresence mode="wait">
          {user.role === 'client' ? (
            <ClientHome 
              key="client"
              user={user} 
              orders={orders.filter(o => o.clientId === user.id)}
              onCreateOrder={handleCreateOrder}
              onRateDriver={handleRateDriver}
            />
          ) : (
            <DriverHome 
              key="driver"
              user={user}
              orders={orders} // Drivers see all pending or their own
              onUpdateStatus={handleUpdateStatus}
              onToggleAvailability={handleToggleAvailability}
              onUpdateDistrict={handleUpdateDistrict}
            />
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

      {/* Profile View Overlay */}
      <AnimatePresence>
        {view === 'profile' && (
          <motion.div 
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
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
                  <p className="font-bold opacity-40">+227 {user.phone}</p>
                  <span className="inline-block mt-2 px-3 py-1 bg-secondary text-white text-[10px] font-black uppercase tracking-widest rounded-full">
                    {user.role}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div className="p-6 bg-surface rounded-2xl border-2 border-secondary brutal-shadow">
                  <p className="text-xs font-bold uppercase opacity-50 mb-1">Statut du compte</p>
                  <p className="text-xl font-bold text-accent">Actif & Vérifié</p>
                </div>
                <div className="p-6 bg-surface rounded-2xl border-2 border-secondary brutal-shadow">
                  <p className="text-xs font-bold uppercase opacity-50 mb-1">Paramètres</p>
                  <p className="text-xl font-bold">Notifications Push: Activées</p>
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
