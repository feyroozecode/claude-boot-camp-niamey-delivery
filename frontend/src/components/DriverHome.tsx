import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { Power, MapPin, Package, Phone, CheckCircle, XCircle, AlertTriangle, TrendingUp, Star, RefreshCw, Bell } from 'lucide-react';
import { Order, User } from '../types';
import * as api from '../lib/api';

interface DriverHomeProps {
  user: User;
  onUserUpdate: (update: Partial<User>) => void;
}

function mapApiOrder(o: api.ApiOrder): Order {
  return {
    id: o._id,
    clientId: typeof o.clientId === 'object' ? (o.clientId as any)._id : o.clientId as string,
    description: o.description,
    fromDistrict: o.fromDistrict,
    toDistrict: o.toDistrict,
    recipientPhone: o.recipientPhone,
    timeSlot: o.timeSlot,
    price: o.price,
    distance: o.distance,
    status: o.status,
    driverId: typeof o.driverId === 'object' && o.driverId ? (o.driverId as any)._id : o.driverId as string | undefined,
    statusTimeline: o.statusTimeline,
    createdAt: o.createdAt,
  };
}

export const DriverHome: React.FC<DriverHomeProps> = ({ user, onUserUpdate }) => {
  const [activeTab, setActiveTab] = useState<'missions' | 'history'>('missions');
  const [activeMissions, setActiveMissions] = useState<Order[]>([]);
  const [history, setHistory] = useState<Order[]>([]);
  const [dashboard, setDashboard] = useState<api.DriverDashboard | null>(null);
  const [confirmCode, setConfirmCode] = useState<Record<string, string>>({});
  const [confirmError, setConfirmError] = useState<Record<string, string>>({});
  const [loadingActions, setLoadingActions] = useState<Record<string, boolean>>({});

  const setLoading = (id: string, val: boolean) =>
    setLoadingActions(prev => ({ ...prev, [id]: val }));

  const fetchData = useCallback(async () => {
    try {
      const [ordersRes, dashRes] = await Promise.all([
        api.getMyOrders(),
        api.getDriverDashboard(),
      ]);
      const orders = ordersRes.data.map(mapApiOrder);
      setActiveMissions(orders.filter(o => ['assigned', 'picked'].includes(o.status)));
      setHistory(orders.filter(o => o.status === 'delivered'));
      setDashboard(dashRes.data);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleToggleAvailability = async () => {
    const next = !user.isAvailable;
    setLoading('avail', true);
    try {
      await api.updateAvailability(next, user.district);
      onUserUpdate({ isAvailable: next });
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading('avail', false);
    }
  };

  const handleUpdateDistrict = async (district: string) => {
    setLoading('district', true);
    try {
      await api.updateAvailability(user.isAvailable ?? false, district);
      onUserUpdate({ district });
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading('district', false);
    }
  };

  const handlePickup = async (orderId: string) => {
    setLoading(orderId, true);
    try {
      await api.updateOrderStatus(orderId, 'picked');
      await fetchData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(orderId, false);
    }
  };

  const handleDeliver = async (orderId: string) => {
    const code = confirmCode[orderId]?.trim();
    if (!code || code.length !== 4) {
      setConfirmError(prev => ({ ...prev, [orderId]: 'Entrez le code 4 chiffres' }));
      return;
    }
    setConfirmError(prev => ({ ...prev, [orderId]: '' }));
    setLoading(orderId, true);
    try {
      await api.confirmDelivery(orderId, code);
      await fetchData();
    } catch (err: any) {
      setConfirmError(prev => ({ ...prev, [orderId]: err.message }));
    } finally {
      setLoading(orderId, false);
    }
  };

  const handleReport = async (orderId: string) => {
    const note = window.prompt('Décrivez le problème:');
    if (!note) return;
    setLoading(orderId + '-report', true);
    try {
      await api.reportProblem(orderId, note);
      alert('Problème signalé à l\'admin');
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(orderId + '-report', false);
    }
  };

  const districtsList = dashboard?.district
    ? [dashboard.district]
    : ['Plateau', 'Terminus', 'Yantala', 'Boukoki', 'Lazaret', 'Saga', 'Dar Es Salam', 'Kirkissoye', 'Aéroport', 'Gamkallé', 'Talladjé', 'Pays Bas', 'Banizoumbou', 'Bassora', 'Kalley', 'Kouara Kano'];

  return (
    <div className="max-w-2xl mx-auto p-6 pb-24">
      <header className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl">Livreur: {user.name}</h2>
          <div className="flex items-center gap-2 mt-1">
            <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
            <span className="font-bold text-sm">{dashboard?.noteMoyenne?.toFixed(1) ?? user.rating?.toFixed(1) ?? '–'}</span>
            <span className="text-secondary/40 text-sm">• {dashboard?.totalMissions ?? user.totalDeliveries ?? 0} courses</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={fetchData} className="w-10 h-10 bg-white border-2 border-secondary rounded-xl flex items-center justify-center brutal-shadow">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleToggleAvailability}
            disabled={loadingActions['avail']}
            className={`w-14 h-8 rounded-full relative transition-colors ${user.isAvailable ? 'bg-accent' : 'bg-secondary/20'} disabled:opacity-50`}
          >
            <motion.div animate={{ x: user.isAvailable ? 24 : 4 }} className="absolute top-1 w-6 h-6 bg-white rounded-full brutal-shadow" />
          </button>
        </div>
      </header>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-white p-4 rounded-2xl border-2 border-secondary brutal-shadow">
          <TrendingUp className="w-5 h-5 text-primary mb-2" />
          <p className="text-[10px] font-bold uppercase opacity-50">Gains Jour</p>
          <p className="text-lg font-display">{dashboard?.gainsJour ?? 0} F</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border-2 border-secondary brutal-shadow">
          <CheckCircle className="w-5 h-5 text-accent mb-2" />
          <p className="text-[10px] font-bold uppercase opacity-50">Missions</p>
          <p className="text-lg font-display">{dashboard?.missionsJour ?? 0}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border-2 border-secondary brutal-shadow">
          <MapPin className="w-5 h-5 text-blue-500 mb-2" />
          <p className="text-[10px] font-bold uppercase opacity-50">Quartier</p>
          <select className="text-xs font-bold bg-transparent focus:outline-none w-full"
            value={user.district || ''}
            onChange={e => handleUpdateDistrict(e.target.value)}>
            <option value="">–</option>
            {districtsList.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-6 border-b-2 border-secondary/5">
        {(['missions', 'history'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`pb-4 px-2 font-bold transition-all relative ${activeTab === tab ? 'text-primary' : 'opacity-40'}`}>
            {tab === 'missions' ? 'Missions' : 'Historique'}
            {activeTab === tab && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-full" />}
          </button>
        ))}
      </div>

      {/* Missions tab */}
      {activeTab === 'missions' && (
        <div className="space-y-4">
          {/* Active missions */}
          {activeMissions.length > 0 ? (
            <div className="space-y-4 mb-8">
              <h4 className="text-xs font-black uppercase tracking-widest text-primary">Mission en cours</h4>
              {activeMissions.map(order => {
                const prixNet = Math.round(order.price * 0.85);
                return (
                  <div key={order.id} className="bg-secondary text-white p-6 rounded-3xl brutal-shadow">
                    <div className="flex justify-between mb-4">
                      <span className="text-xs font-bold bg-white/10 px-3 py-1 rounded-full uppercase tracking-widest">
                        {order.status === 'assigned' ? 'À récupérer' : 'En cours de livraison'}
                      </span>
                      <span className="text-xl font-display">{prixNet} FCFA (Net)</span>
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
                      <div className="flex items-center gap-3">
                        <Phone className="w-4 h-4 text-primary" />
                        <a href={`tel:${order.recipientPhone}`} className="text-sm font-bold underline">{order.recipientPhone}</a>
                      </div>
                    </div>

                    {/* Pickup button */}
                    {order.status === 'assigned' && (
                      <button onClick={() => handlePickup(order.id)} disabled={loadingActions[order.id]}
                        className="w-full py-3 bg-primary text-white rounded-xl font-bold brutal-shadow-hover disabled:opacity-50">
                        {loadingActions[order.id] ? 'Mise à jour...' : '✓ Confirmer pickup'}
                      </button>
                    )}

                    {/* Delivery confirmation */}
                    {order.status === 'picked' && (
                      <div className="space-y-3">
                        <label className="block text-xs font-bold uppercase tracking-widest opacity-70">Code de confirmation (4 chiffres)</label>
                        <input type="tel" maxLength={4} placeholder="XXXX"
                          value={confirmCode[order.id] || ''}
                          onChange={e => setConfirmCode(prev => ({ ...prev, [order.id]: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                          className="w-full py-3 px-4 bg-white/10 rounded-xl text-center text-2xl font-bold tracking-widest text-white border-2 border-white/20 focus:outline-none focus:border-white" />
                        {confirmError[order.id] && (
                          <p className="text-red-300 text-xs font-bold">{confirmError[order.id]}</p>
                        )}
                        <button onClick={() => handleDeliver(order.id)} disabled={loadingActions[order.id]}
                          className="w-full py-3 bg-accent text-white rounded-xl font-bold brutal-shadow-hover disabled:opacity-50">
                          {loadingActions[order.id] ? 'Vérification...' : '✓ Confirmer livraison'}
                        </button>
                      </div>
                    )}

                    <button onClick={() => handleReport(order.id)} disabled={loadingActions[order.id + '-report']}
                      className="w-full mt-3 py-2 border border-white/20 rounded-xl font-bold text-xs text-white/60 flex items-center justify-center gap-2">
                      <AlertTriangle className="w-4 h-4" /> Signaler un problème
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white p-10 rounded-3xl border-2 border-secondary border-dashed text-center">
              <Bell className="w-12 h-12 mx-auto mb-4 opacity-10" />
              <p className="font-bold opacity-40 mb-2">Aucune mission en cours</p>
              <p className="text-xs opacity-30">
                {user.isAvailable
                  ? 'Vous recevrez une notification push lorsqu\'une mission est disponible dans votre quartier.'
                  : 'Activez votre disponibilité pour recevoir des missions.'}
              </p>
            </div>
          )}

          {!user.isAvailable && (
            <div className="flex items-center gap-3 p-4 bg-yellow-50 border-2 border-yellow-200 rounded-2xl">
              <Power className="w-5 h-5 text-yellow-600 shrink-0" />
              <p className="text-sm font-bold text-yellow-700">Vous êtes hors ligne. Activez le toggle pour recevoir des missions.</p>
            </div>
          )}
        </div>
      )}

      {/* History tab */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {history.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border-2 border-secondary border-dashed text-center">
              <p className="font-bold opacity-30">Aucune mission complétée</p>
            </div>
          ) : (
            (dashboard?.historique ?? history.map(o => ({
              id: o.id,
              trajet: `${o.fromDistrict} → ${o.toDistrict}`,
              montant: o.price,
              date: o.createdAt,
              statut: o.status,
            }))).map(item => (
              <div key={item.id} className="bg-white p-4 rounded-2xl border-2 border-secondary/10 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold">{item.trajet}</p>
                  <p className="text-[10px] font-bold opacity-40 uppercase">{new Date(item.date).toLocaleDateString('fr-FR')}</p>
                </div>
                <p className="font-display font-bold text-accent">+{Math.round(item.montant * 0.85)} F</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
