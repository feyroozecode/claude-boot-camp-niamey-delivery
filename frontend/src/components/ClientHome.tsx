import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, MapPin, Package, Clock, Phone, ChevronRight, X, Star, CheckCircle, Truck, CreditCard, Banknote } from 'lucide-react';
import { NIAMEY_DISTRICTS, TIME_SLOTS, calculatePrice, Order, User } from '../types';

interface ClientHomeProps {
  user: User;
  orders: Order[];
  onCreateOrder: (order: Partial<Order>) => void;
  onRateDriver: (orderId: string, rating: number) => void;
}

export const ClientHome: React.FC<ClientHomeProps> = ({ user, orders, onCreateOrder, onRateDriver }) => {
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({
    description: '',
    fromDistrict: '',
    toDistrict: '',
    fromAddress: '',
    toAddress: '',
    recipientPhone: '',
    timeSlot: '',
    paymentMethod: 'cash' as 'cash' | 'mobile_money'
  });
  const [step, setStep] = useState(1);

  const priceInfo = formData.fromDistrict && formData.toDistrict 
    ? calculatePrice(formData.fromDistrict, formData.toDistrict)
    : { price: 0, distance: 0 };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateOrder({
      ...formData,
      price: priceInfo.price,
      distance: priceInfo.distance,
      clientId: user.id,
      status: 'pending',
      confirmationCode: Math.floor(1000 + Math.random() * 9000).toString(),
      createdAt: new Date().toISOString()
    });
    setIsCreating(false);
    setStep(1);
    setFormData({
      description: '',
      fromDistrict: '',
      toDistrict: '',
      fromAddress: '',
      toAddress: '',
      recipientPhone: '',
      timeSlot: '',
      paymentMethod: 'cash'
    });
  };

  const isFormValid = formData.description && formData.fromDistrict && formData.toDistrict && formData.recipientPhone && formData.timeSlot;

  return (
    <div className="max-w-2xl mx-auto p-6 pb-24">
      <header className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl">Bonjour, {user.name} 👋</h2>
          <p className="text-secondary/60">Où envoyons-nous votre colis aujourd'hui ?</p>
        </div>
        <div className="w-12 h-12 bg-white border-2 border-secondary rounded-2xl flex items-center justify-center brutal-shadow">
          <UserIcon className="w-6 h-6" />
        </div>
      </header>

      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-xl">Vos livraisons</h3>
          <button 
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-xl font-bold brutal-shadow-hover"
          >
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
            {orders.map(order => (
              <motion.div 
                key={order.id}
                layoutId={order.id}
                className="bg-white p-5 rounded-2xl border-2 border-secondary brutal-shadow"
              >
                <div className="flex justify-between items-start mb-4">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border-2 ${
                    order.status === 'delivered' ? 'bg-accent/20 border-accent text-accent-dark' :
                    order.status === 'pending' ? 'bg-yellow-100 border-yellow-500 text-yellow-700' :
                    'bg-primary/20 border-primary text-primary'
                  }`}>
                    {order.status}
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
                </div>
                
                {order.status === 'delivered' && (
                  <div className="mt-4 pt-4 border-t-2 border-secondary/5">
                    <p className="text-xs font-bold uppercase opacity-50 mb-2">Noter le livreur</p>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map(s => (
                        <button 
                          key={s} 
                          onClick={() => onRateDriver(order.id, s)}
                          className="hover:scale-110 transition-transform"
                        >
                          <Star className="w-6 h-6 text-yellow-400 fill-yellow-400" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {order.status !== 'delivered' && (
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-surface rounded-lg flex items-center justify-center">
                        <Truck className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-bold">Code: {order.confirmationCode}</span>
                    </div>
                    <button className="text-primary font-bold text-sm flex items-center gap-1">
                      Suivre <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Create Order Modal */}
      <AnimatePresence>
        {isCreating && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCreating(false)}
              className="absolute inset-0 bg-secondary/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="relative w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border-t-4 sm:border-2 border-secondary p-8 brutal-shadow overflow-y-auto max-h-[90vh]"
            >
              <button 
                onClick={() => setIsCreating(false)}
                className="absolute top-6 right-6 p-2 hover:bg-surface rounded-xl transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <h2 className="text-2xl mb-6">Nouvelle livraison</h2>

              <div className="flex gap-2 mb-8">
                {[1, 2, 3].map(i => (
                  <div key={i} className={`h-1.5 flex-1 rounded-full ${step >= i ? 'bg-primary' : 'bg-surface'}`} />
                ))}
              </div>

              <form onSubmit={handleSubmit}>
                {step === 1 && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Description du colis</label>
                      <textarea 
                        className="w-full p-4 bg-surface border-2 border-secondary rounded-xl focus:outline-none focus:border-primary font-bold resize-none"
                        rows={3}
                        placeholder="Ex: Documents importants, Repas chaud..."
                        value={formData.description}
                        onChange={e => setFormData({...formData, description: e.target.value})}
                        maxLength={200}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Départ</label>
                        <select 
                          className="w-full p-4 bg-surface border-2 border-secondary rounded-xl font-bold"
                          value={formData.fromDistrict}
                          onChange={e => setFormData({...formData, fromDistrict: e.target.value})}
                        >
                          <option value="">Quartier</option>
                          {NIAMEY_DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Arrivée</label>
                        <select 
                          className="w-full p-4 bg-surface border-2 border-secondary rounded-xl font-bold"
                          value={formData.toDistrict}
                          onChange={e => setFormData({...formData, toDistrict: e.target.value})}
                        >
                          <option value="">Quartier</option>
                          {NIAMEY_DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                    </div>
                    <button 
                      type="button"
                      onClick={() => setStep(2)}
                      disabled={!formData.description || !formData.fromDistrict || !formData.toDistrict}
                      className="w-full py-4 bg-secondary text-white rounded-xl font-bold disabled:opacity-50"
                    >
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
                        <input 
                          type="tel" 
                          className="w-full pl-16 pr-4 py-4 bg-surface border-2 border-secondary rounded-xl font-bold"
                          value={formData.recipientPhone}
                          onChange={e => setFormData({...formData, recipientPhone: e.target.value})}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Créneau horaire</label>
                      <div className="grid grid-cols-2 gap-2">
                        {TIME_SLOTS.map(slot => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setFormData({...formData, timeSlot: slot})}
                            className={`py-3 rounded-xl border-2 font-bold ${formData.timeSlot === slot ? 'bg-primary text-white border-primary' : 'bg-white border-secondary/10'}`}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <button type="button" onClick={() => setStep(1)} className="flex-1 py-4 border-2 border-secondary rounded-xl font-bold">Retour</button>
                      <button 
                        type="button" 
                        onClick={() => setStep(3)}
                        disabled={!formData.recipientPhone || !formData.timeSlot}
                        className="flex-[2] py-4 bg-secondary text-white rounded-xl font-bold disabled:opacity-50"
                      >
                        Voir le prix
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                    <div className="bg-primary/5 p-6 rounded-3xl border-2 border-primary border-dashed text-center">
                      <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">Tarif estimé</p>
                      <h4 className="text-5xl text-primary mb-2">{priceInfo.price} FCFA</h4>
                      <p className="text-sm font-bold opacity-60">{priceInfo.distance} km • {formData.timeSlot}</p>
                    </div>

                    <div className="space-y-3 bg-surface p-4 rounded-2xl border-2 border-secondary/5">
                      <div className="flex justify-between text-sm">
                        <span className="opacity-50">Colis</span>
                        <span className="font-bold truncate max-w-[150px]">{formData.description}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="opacity-50">Trajet</span>
                        <span className="font-bold">{formData.fromDistrict} → {formData.toDistrict}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="opacity-50">Destinataire</span>
                        <span className="font-bold">+227 {formData.recipientPhone}</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest mb-3 opacity-50">Mode de paiement</label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setFormData({...formData, paymentMethod: 'cash'})}
                          className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all ${formData.paymentMethod === 'cash' ? 'bg-secondary text-white border-secondary' : 'bg-white border-secondary/10'}`}
                        >
                          <Banknote className="w-6 h-6" />
                          <span className="text-xs font-bold">Cash</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({...formData, paymentMethod: 'mobile_money'})}
                          className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all ${formData.paymentMethod === 'mobile_money' ? 'bg-secondary text-white border-secondary' : 'bg-white border-secondary/10'}`}
                        >
                          <CreditCard className="w-6 h-6" />
                          <span className="text-xs font-bold">Mobile Money</span>
                        </button>
                      </div>
                      {formData.paymentMethod === 'mobile_money' && (
                        <div className="mt-3 p-3 bg-accent/10 border-2 border-accent/20 rounded-xl text-[10px] font-bold text-accent-dark">
                          Dépôt au +227 90 00 00 00. Upload du reçu après confirmation.
                        </div>
                      )}
                    </div>

                    <div className="flex gap-3">
                      <button type="button" onClick={() => setStep(2)} className="flex-1 py-4 border-2 border-secondary rounded-xl font-bold">Retour</button>
                      <button type="submit" className="flex-[2] py-4 bg-primary text-white rounded-xl font-bold brutal-shadow-hover">
                        Confirmer la livraison
                      </button>
                    </div>
                  </motion.div>
                )}
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const UserIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);
