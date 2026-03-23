import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, MapPin, Package, Clock, Phone, ChevronRight, X, Star, Truck, CreditCard, Banknote, RefreshCw } from 'lucide-react';
import { TIME_SLOTS, Order, User } from '../types';
import * as api from '../lib/api';

interface ClientHomeProps {
  user: User;
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente',
  assigned: 'Livreur assigné',
  picked: 'Colis récupéré',
  delivered: 'Livré',
  cancelled: 'Annulé',
  no_driver: 'Aucun livreur',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 border-yellow-500 text-yellow-700',
  assigned: 'bg-blue-100 border-blue-500 text-blue-700',
  picked: 'bg-primary/20 border-primary text-primary',
  delivered: 'bg-accent/20 border-accent text-green-800',
  cancelled: 'bg-gray-100 border-gray-400 text-gray-600',
  no_driver: 'bg-red-100 border-red-400 text-red-600',
};

function mapApiOrder(o: api.ApiOrder): Order {
  const driverId = typeof o.driverId === 'object' && o.driverId ? (o.driverId as any)._id : o.driverId as string | undefined;
  const driverInfo = typeof o.driverId === 'object' && o.driverId ? o.driverId as any : undefined;
  return {
    id: o._id,
    clientId: typeof o.clientId === 'object' ? (o.clientId as any)._id : o.clientId as string,
    description: o.description,
    fromDistrict: o.fromDistrict,
    toDistrict: o.toDistrict,
    fromAddress: o.fromAddress,
    toAddress: o.toAddress,
    recipientPhone: o.recipientPhone,
    timeSlot: o.timeSlot,
    price: o.price,
    distance: o.distance,
    status: o.status,
    driverId,
    driverInfo,
    confirmationCode: o.confirmationCode,
    statusTimeline: o.statusTimeline,
    createdAt: o.createdAt,
  };
}

export const ClientHome: React.FC<ClientHomeProps> = ({ user }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    description: '',
    fromDistrict: '',
    toDistrict: '',
    fromAddress: '',
    recipientPhone: '',
    timeSlot: '',
  });
  const [priceInfo, setPriceInfo] = useState<{ price: number; distance: number } | null>(null);
  const [loadingPrice, setLoadingPrice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Payment modal state
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'mobile_money'>('cash');
  const [mobileMoneyNumber, setMobileMoneyNumber] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [paymentDone, setPaymentDone] = useState<Record<string, boolean>>({});

  // Rating state
  const [ratedOrders, setRatedOrders] = useState<Record<string, boolean>>({});

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.getMyOrders();
      setOrders(res.data.map(mapApiOrder));
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    fetchOrders();
    api.getDistricts().then(r => setDistricts(r.data.map(d => d.name))).catch(() => {});
    api.getMobileMoneyNumber().then(r => setMobileMoneyNumber(r.number)).catch(() => {});

    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  // Fetch price when districts change
  useEffect(() => {
    if (!formData.fromDistrict || !formData.toDistrict || formData.fromDistrict === formData.toDistrict) {
      setPriceInfo(null);
      return;
    }
    setLoadingPrice(true);
    api.getDistrictPrice(formData.fromDistrict, formData.toDistrict)
      .then(r => setPriceInfo({ price: r.data.price, distance: r.data.distance }))
      .catch(() => setPriceInfo(null))
      .finally(() => setLoadingPrice(false));
  }, [formData.fromDistrict, formData.toDistrict]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!priceInfo) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await api.createOrder({
        description: formData.description,
        fromDistrict: formData.fromDistrict,
        toDistrict: formData.toDistrict,
        fromAddress: formData.fromAddress || undefined,
        recipientPhone: `+227${formData.recipientPhone}`,
        timeSlot: formData.timeSlot,
      });
      const newOrder = mapApiOrder(res.data);
      setOrders(prev => [newOrder, ...prev]);

      // Trigger matching in background
      api.assignOrder(newOrder.id).catch(() => {});

      setIsCreating(false);
      setStep(1);
      setFormData({ description: '', fromDistrict: '', toDistrict: '', fromAddress: '', recipientPhone: '', timeSlot: '' });
      setPriceInfo(null);

      // Refresh after a moment to pick up assignment
      setTimeout(fetchOrders, 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await api.cancelOrder(orderId);
      await fetchOrders();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handlePayment = async () => {
    if (!payingOrderId) return;
    setSubmitting(true);
    try {
      if (paymentMethod === 'cash') {
        await api.createCashPayment(payingOrderId);
      } else {
        if (!receiptFile) { alert('Reçu obligatoire'); setSubmitting(false); return; }
        await api.createMobileMoneyPayment(payingOrderId, receiptFile);
      }
      setPaymentDone(prev => ({ ...prev, [payingOrderId]: true }));
      setPayingOrderId(null);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRate = async (orderId: string, score: number) => {
    try {
      await api.createRating(orderId, score);
      setRatedOrders(prev => ({ ...prev, [orderId]: true }));
      await fetchOrders();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const activeOrders = orders.filter(o => !['delivered', 'cancelled'].includes(o.status));
  const pastOrders = orders.filter(o => ['delivered', 'cancelled'].includes(o.status));

  return (
    <div className="max-w-2xl mx-auto p-6 pb-24">
      <header className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl">Bonjour, {user.name} 👋</h2>
          <p className="text-secondary/60">Où envoyons-nous votre colis aujourd'hui ?</p>
        </div>
        <button onClick={fetchOrders} className="w-10 h-10 bg-white border-2 border-secondary rounded-xl flex items-center justify-center brutal-shadow">
          <RefreshCw className="w-4 h-4" />
        </button>
      </header>

      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-xl">Vos livraisons</h3>
          <button onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-xl font-bold brutal-shadow-hover">
            <Plus className="w-5 h-5" /> Nouveau
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl border-2 border-secondary border-dashed text-center">
            <Package className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p className="font-bold opacity-40">Aucune commande en cours</p>
          </div>
        ) : (
          <div className="space-y-4">
            {[...activeOrders, ...pastOrders].map(order => (
              <motion.div key={order.id} layoutId={order.id}
                className="bg-white p-5 rounded-2xl border-2 border-secondary brutal-shadow">
                <div className="flex justify-between items-start mb-4">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border-2 ${STATUS_COLORS[order.status] || STATUS_COLORS.pending}`}>
                    {STATUS_LABELS[order.status] || order.status}
                  </span>
                  <span className="font-display font-bold text-lg">{order.price} FCFA</span>
                </div>

                <div className="flex items-center gap-4 mb-4">
                  <div className="flex flex-col items-center gap-1">
                    <div className="w-3 h-3 rounded-full bg-primary" />
                    <div className="w-0.5 h-6 bg-secondary/10" />
                    <div className="w-3 h-3 rounded-full bg-secondary" />
                  </div>
                  <div className="flex-1 text-sm font-bold">
                    <p>{order.fromDistrict}</p>
                    <p className="mt-2">{order.toDistrict}</p>
                  </div>
                  {order.driverInfo && (
                    <div className="text-right text-xs">
                      <p className="font-bold">{order.driverInfo.name}</p>
                      <p className="opacity-50">{order.driverInfo.vehicleType} • ⭐ {order.driverInfo.rating?.toFixed(1)}</p>
                      <a href={`tel:${order.driverInfo.phone}`} className="text-primary font-bold flex items-center justify-end gap-1 mt-1">
                        <Phone className="w-3 h-3" /> Appeler
                      </a>
                    </div>
                  )}
                </div>

                {/* Code de confirmation */}
                {order.confirmationCode && !['delivered', 'cancelled'].includes(order.status) && (
                  <div className="mt-3 flex items-center gap-2">
                    <div className="w-8 h-8 bg-surface rounded-lg flex items-center justify-center">
                      <Truck className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold">Code de confirmation: <span className="font-black text-primary text-base tracking-widest">{order.confirmationCode}</span></span>
                  </div>
                )}

                {/* Timeline */}
                {order.statusTimeline && order.statusTimeline.length > 1 && (
                  <div className="mt-3 pt-3 border-t border-secondary/10 space-y-1">
                    {order.statusTimeline.map((ev, i) => (
                      <p key={i} className="text-[10px] text-secondary/50 font-bold">
                        {STATUS_LABELS[ev.status] || ev.status} — {new Date(ev.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div className="mt-4 flex gap-2">
                  {/* Cancel */}
                  {['pending', 'assigned'].includes(order.status) && (
                    <button onClick={() => handleCancelOrder(order.id)}
                      className="text-xs text-red-500 font-bold border border-red-200 px-3 py-1.5 rounded-lg hover:bg-red-50">
                      Annuler
                    </button>
                  )}
                  {/* Pay */}
                  {order.status === 'delivered' && !paymentDone[order.id] && (
                    <button onClick={() => { setPayingOrderId(order.id); setPaymentMethod('cash'); }}
                      className="text-xs bg-primary text-white font-bold px-3 py-1.5 rounded-lg">
                      Payer
                    </button>
                  )}
                  {/* Rate */}
                  {order.status === 'delivered' && paymentDone[order.id] && !ratedOrders[order.id] && (
                    <div className="flex gap-1 items-center">
                      <span className="text-xs font-bold opacity-50 mr-1">Noter:</span>
                      {[1, 2, 3, 4, 5].map(s => (
                        <button key={s} onClick={() => handleRate(order.id, s)} className="hover:scale-110 transition-transform">
                          <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* ── Create Order Modal ── */}
      <AnimatePresence>
        {isCreating && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsCreating(false)}
              className="absolute inset-0 bg-secondary/40 backdrop-blur-sm" />
            <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              className="relative w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border-t-4 sm:border-2 border-secondary p-8 brutal-shadow overflow-y-auto max-h-[90vh]">
              <button onClick={() => setIsCreating(false)} className="absolute top-6 right-6 p-2 hover:bg-surface rounded-xl">
                <X className="w-6 h-6" />
              </button>
              <h2 className="text-2xl mb-6">Nouvelle livraison</h2>
              <div className="flex gap-2 mb-8">
                {[1, 2, 3].map(i => (
                  <div key={i} className={`h-1.5 flex-1 rounded-full ${step >= i ? 'bg-primary' : 'bg-surface'}`} />
                ))}
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-50 border-2 border-red-200 rounded-xl text-red-600 text-sm font-bold">{error}</div>
              )}

              <form onSubmit={handleSubmit}>
                {step === 1 && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Description du colis</label>
                      <textarea className="w-full p-4 bg-surface border-2 border-secondary rounded-xl font-bold resize-none"
                        rows={3} placeholder="Ex: 4 terminaux Starlink" maxLength={200}
                        value={formData.description}
                        onChange={e => setFormData({ ...formData, description: e.target.value })} />
                      <p className="text-right text-xs opacity-40 mt-1">{formData.description.length}/200</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      {(['fromDistrict', 'toDistrict'] as const).map((field, idx) => (
                        <div key={field}>
                          <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">{idx === 0 ? 'Départ' : 'Arrivée'}</label>
                          <select className="w-full p-4 bg-surface border-2 border-secondary rounded-xl font-bold"
                            value={formData[field]} onChange={e => setFormData({ ...formData, [field]: e.target.value })}>
                            <option value="">Quartier</option>
                            {districts.map(d => <option key={d} value={d}>{d}</option>)}
                          </select>
                        </div>
                      ))}
                    </div>
                    {formData.fromDistrict && formData.toDistrict && formData.fromDistrict === formData.toDistrict && (
                      <p className="text-red-500 text-xs font-bold">Les quartiers doivent être différents</p>
                    )}
                    <button type="button" onClick={() => setStep(2)}
                      disabled={!formData.description || !formData.fromDistrict || !formData.toDistrict || formData.fromDistrict === formData.toDistrict}
                      className="w-full py-4 bg-secondary text-white rounded-xl font-bold disabled:opacity-50">
                      Suivant
                    </button>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Téléphone du destinataire</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-secondary/40">+227</span>
                        <input type="tel" className="w-full pl-16 pr-4 py-4 bg-surface border-2 border-secondary rounded-xl font-bold"
                          placeholder="XX XX XX XX" maxLength={8}
                          value={formData.recipientPhone}
                          onChange={e => setFormData({ ...formData, recipientPhone: e.target.value.replace(/\D/g, '').slice(0, 8) })} />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Créneau horaire</label>
                      <div className="grid grid-cols-2 gap-2">
                        {TIME_SLOTS.map(slot => (
                          <button key={slot} type="button" onClick={() => setFormData({ ...formData, timeSlot: slot })}
                            className={`py-3 rounded-xl border-2 font-bold ${formData.timeSlot === slot ? 'bg-primary text-white border-primary' : 'bg-white border-secondary/10'}`}>
                            {slot}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <button type="button" onClick={() => setStep(1)} className="flex-1 py-4 border-2 border-secondary rounded-xl font-bold">Retour</button>
                      <button type="button" onClick={() => setStep(3)}
                        disabled={formData.recipientPhone.length < 8 || !formData.timeSlot}
                        className="flex-[2] py-4 bg-secondary text-white rounded-xl font-bold disabled:opacity-50">
                        Voir le prix
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                    <div className="bg-primary/5 p-6 rounded-3xl border-2 border-primary border-dashed text-center">
                      <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">Tarif estimé</p>
                      {loadingPrice ? (
                        <p className="text-2xl opacity-40">Calcul...</p>
                      ) : priceInfo ? (
                        <>
                          <h4 className="text-5xl text-primary mb-2">{priceInfo.price} FCFA</h4>
                          <p className="text-sm font-bold opacity-60">{priceInfo.distance} km • {formData.timeSlot}</p>
                        </>
                      ) : (
                        <p className="text-red-500 font-bold text-sm">Distance introuvable</p>
                      )}
                    </div>
                    <div className="space-y-3 bg-surface p-4 rounded-2xl">
                      <div className="flex justify-between text-sm"><span className="opacity-50">Colis</span><span className="font-bold truncate max-w-[160px]">{formData.description}</span></div>
                      <div className="flex justify-between text-sm"><span className="opacity-50">Trajet</span><span className="font-bold">{formData.fromDistrict} → {formData.toDistrict}</span></div>
                      <div className="flex justify-between text-sm"><span className="opacity-50">Destinataire</span><span className="font-bold">+227 {formData.recipientPhone}</span></div>
                      <div className="flex justify-between text-sm"><span className="opacity-50">Créneau</span><span className="font-bold">{formData.timeSlot}</span></div>
                    </div>
                    <div className="flex gap-3">
                      <button type="button" onClick={() => setStep(2)} className="flex-1 py-4 border-2 border-secondary rounded-xl font-bold">Retour</button>
                      <button type="submit" disabled={!priceInfo || submitting}
                        className="flex-[2] py-4 bg-primary text-white rounded-xl font-bold brutal-shadow-hover disabled:opacity-50">
                        {submitting ? 'En cours...' : 'Confirmer la livraison'}
                      </button>
                    </div>
                  </motion.div>
                )}
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Payment Modal ── */}
      <AnimatePresence>
        {payingOrderId && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setPayingOrderId(null)}
              className="absolute inset-0 bg-secondary/40 backdrop-blur-sm" />
            <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              className="relative w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border-t-4 sm:border-2 border-secondary p-8 brutal-shadow">
              <h2 className="text-2xl mb-6">Paiement</h2>
              <div className="grid grid-cols-2 gap-3 mb-6">
                <button type="button" onClick={() => setPaymentMethod('cash')}
                  className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 ${paymentMethod === 'cash' ? 'bg-secondary text-white border-secondary' : 'bg-white border-secondary/10'}`}>
                  <Banknote className="w-6 h-6" />
                  <span className="text-xs font-bold">Cash</span>
                </button>
                <button type="button" onClick={() => setPaymentMethod('mobile_money')}
                  className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 ${paymentMethod === 'mobile_money' ? 'bg-secondary text-white border-secondary' : 'bg-white border-secondary/10'}`}>
                  <CreditCard className="w-6 h-6" />
                  <span className="text-xs font-bold">Mobile Money</span>
                </button>
              </div>
              {paymentMethod === 'mobile_money' && (
                <div className="space-y-4 mb-6">
                  <div className="p-3 bg-accent/10 border-2 border-accent/20 rounded-xl">
                    <p className="text-xs font-bold text-green-800">Numéro de dépôt: <span className="text-base">{mobileMoneyNumber}</span></p>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Upload reçu (JPG/PNG, max 5MB)</label>
                    <input type="file" accept="image/jpeg,image/png"
                      onChange={e => setReceiptFile(e.target.files?.[0] || null)}
                      className="w-full text-sm p-3 bg-surface border-2 border-secondary rounded-xl" />
                  </div>
                </div>
              )}
              <div className="flex gap-3">
                <button onClick={() => setPayingOrderId(null)} className="flex-1 py-4 border-2 border-secondary rounded-xl font-bold">Annuler</button>
                <button onClick={handlePayment} disabled={submitting}
                  className="flex-[2] py-4 bg-primary text-white rounded-xl font-bold disabled:opacity-50">
                  {submitting ? 'Envoi...' : paymentMethod === 'cash' ? "J'ai payé le livreur" : 'Envoyer le reçu'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
