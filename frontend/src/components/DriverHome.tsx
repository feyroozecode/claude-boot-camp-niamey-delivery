import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Power, MapPin, Package, Clock, Phone, CheckCircle, XCircle, AlertTriangle, TrendingUp, History, Star } from 'lucide-react';
import { Order, User, NIAMEY_DISTRICTS } from '../types';

interface DriverHomeProps {
  user: User;
  orders: Order[];
  onUpdateStatus: (orderId: string, status: Order['status']) => void;
  onToggleAvailability: () => void;
  onUpdateDistrict: (district: string) => void;
}

export const DriverHome: React.FC<DriverHomeProps> = ({ user, orders, onUpdateStatus, onToggleAvailability, onUpdateDistrict }) => {
  const [activeTab, setActiveTab] = useState<'missions' | 'history'>('missions');
  const availableMissions = orders.filter(o => o.status === 'pending');
  const myMissions = orders.filter(o => o.driverId === user.id && o.status !== 'delivered');
  const completedMissions = orders.filter(o => o.driverId === user.id && o.status === 'delivered');

  const dailyGains = completedMissions.reduce((acc, curr) => acc + (curr.price * 0.85), 0);

  return (
    <div className="max-w-2xl mx-auto p-6 pb-24">
      <header className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl">Livreur: {user.name}</h2>
          <div className="flex items-center gap-2 mt-1">
            <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
            <span className="font-bold text-sm">{user.rating || 4.8}</span>
            <span className="text-secondary/40 text-sm">• {user.totalDeliveries || 12} courses</span>
          </div>
        </div>
        <button 
          onClick={onToggleAvailability}
          className={`w-14 h-8 rounded-full relative transition-colors ${user.isAvailable ? 'bg-accent' : 'bg-secondary/20'}`}
        >
          <motion.div 
            animate={{ x: user.isAvailable ? 24 : 4 }}
            className="absolute top-1 w-6 h-6 bg-white rounded-full brutal-shadow"
          />
        </button>
      </header>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-white p-4 rounded-2xl border-2 border-secondary brutal-shadow">
          <TrendingUp className="w-5 h-5 text-primary mb-2" />
          <p className="text-[10px] font-bold uppercase opacity-50">Gains Jour</p>
          <p className="text-lg font-display">{dailyGains} F</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border-2 border-secondary brutal-shadow">
          <CheckCircle className="w-5 h-5 text-accent mb-2" />
          <p className="text-[10px] font-bold uppercase opacity-50">Missions</p>
          <p className="text-lg font-display">{completedMissions.length}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border-2 border-secondary brutal-shadow">
          <MapPin className="w-5 h-5 text-blue-500 mb-2" />
          <p className="text-[10px] font-bold uppercase opacity-50">Quartier</p>
          <select 
            className="text-xs font-bold bg-transparent focus:outline-none w-full"
            value={user.district}
            onChange={(e) => onUpdateDistrict(e.target.value)}
          >
            {NIAMEY_DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      </div>

      <div className="flex gap-4 mb-6 border-b-2 border-secondary/5">
        <button 
          onClick={() => setActiveTab('missions')}
          className={`pb-4 px-2 font-bold transition-all relative ${activeTab === 'missions' ? 'text-primary' : 'opacity-40'}`}
        >
          Missions
          {activeTab === 'missions' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-full" />}
        </button>
        <button 
          onClick={() => setActiveTab('history')}
          className={`pb-4 px-2 font-bold transition-all relative ${activeTab === 'history' ? 'text-primary' : 'opacity-40'}`}
        >
          Historique
          {activeTab === 'history' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-full" />}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'missions' ? (
          <motion.div 
            key="missions"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {myMissions.length > 0 && (
              <div className="space-y-4 mb-8">
                <h4 className="text-xs font-black uppercase tracking-widest text-primary">Mission en cours</h4>
                {myMissions.map(order => (
                  <div key={order.id} className="bg-secondary text-white p-6 rounded-3xl brutal-shadow">
                    <div className="flex justify-between mb-4">
                      <span className="text-xs font-bold bg-white/10 px-3 py-1 rounded-full uppercase tracking-widest">{order.status}</span>
                      <span className="text-xl font-display">{order.price * 0.85} FCFA (Net)</span>
                    </div>
                    <div className="space-y-3 mb-6">
                      <div className="flex items-center gap-3">
                        <MapPin className="w-4 h-4 text-primary" />
                        <span className="text-sm font-bold">{order.fromDistrict} → {order.toDistrict}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Package className="w-4 h-4 text-primary" />
                        <span className="text-sm opacity-80">{order.description}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <a href={`tel:${order.recipientPhone}`} className="flex items-center justify-center gap-2 py-3 bg-white/10 rounded-xl font-bold hover:bg-white/20 transition-colors">
                        <Phone className="w-4 h-4" /> Appeler
                      </a>
                      {order.status === 'assigned' && (
                        <button 
                          onClick={() => onUpdateStatus(order.id, 'picked')}
                          className="py-3 bg-primary text-white rounded-xl font-bold brutal-shadow-hover"
                        >
                          Pickup
                        </button>
                      )}
                      {order.status === 'picked' && (
                        <button 
                          onClick={() => {
                            const code = prompt("Entrez le code de confirmation (4 chiffres)");
                            if (code === order.confirmationCode) {
                              onUpdateStatus(order.id, 'delivered');
                            } else {
                              alert("Code incorrect !");
                            }
                          }}
                          className="py-3 bg-accent text-white rounded-xl font-bold brutal-shadow-hover"
                        >
                          Livrer
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <h4 className="text-xs font-black uppercase tracking-widest opacity-40">Missions disponibles ({availableMissions.length})</h4>
            {availableMissions.length === 0 ? (
              <div className="bg-white p-12 rounded-3xl border-2 border-secondary border-dashed text-center">
                <Clock className="w-12 h-12 mx-auto mb-4 opacity-10" />
                <p className="font-bold opacity-30">En attente de nouvelles missions...</p>
              </div>
            ) : (
              availableMissions.map(order => (
                <div key={order.id} className="bg-white p-5 rounded-2xl border-2 border-secondary brutal-shadow relative overflow-hidden">
                  <div className="absolute top-0 left-0 h-1 bg-primary animate-[shrink_60s_linear_forwards]" style={{ width: '100%' }} />
                  <div className="flex justify-between mb-4">
                    <span className="text-lg font-display">{order.price * 0.85} FCFA</span>
                    <span className="text-xs font-bold opacity-40">{order.distance} km</span>
                  </div>
                  <div className="flex items-center gap-4 mb-6">
                    <div className="flex-1 text-sm font-bold">
                      <p className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-primary" /> {order.fromDistrict}</p>
                      <p className="flex items-center gap-2 mt-2"><div className="w-2 h-2 rounded-full bg-secondary" /> {order.toDistrict}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => onUpdateStatus(order.id, 'assigned')}
                      className="flex-[3] py-4 bg-secondary text-white rounded-xl font-bold brutal-shadow-hover"
                    >
                      Accepter
                    </button>
                    <button className="flex-1 py-4 border-2 border-secondary/10 rounded-xl font-bold text-xs">Refuser</button>
                  </div>
                </div>
              ))
            )}
            
            <button className="w-full py-4 mt-8 border-2 border-red-500/20 text-red-500 rounded-xl font-bold flex items-center justify-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Signaler un problème
            </button>
          </motion.div>
        ) : (
          <motion.div 
            key="history"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {completedMissions.map(order => (
              <div key={order.id} className="bg-white p-4 rounded-2xl border-2 border-secondary/10 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold">{order.fromDistrict} → {order.toDistrict}</p>
                  <p className="text-[10px] font-bold opacity-40 uppercase">{new Date(order.createdAt).toLocaleDateString()}</p>
                </div>
                <p className="font-display font-bold text-accent">+{order.price * 0.85} F</p>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
