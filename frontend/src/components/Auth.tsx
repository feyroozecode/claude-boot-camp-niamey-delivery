import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, Lock, ArrowRight, User as UserIcon, CheckCircle2 } from 'lucide-react';

interface AuthProps {
  onLogin: (user: any) => void;
}

export const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [step, setStep] = useState<'phone' | 'otp' | 'profile'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [name, setName] = useState('');
  const [role, setRole] = useState<'client' | 'livreur'>('client');
  const [timer, setTimer] = useState(300); // 5 minutes

  useEffect(() => {
    let interval: any;
    if (step === 'otp' && timer > 0) {
      interval = setInterval(() => setTimer((t) => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  const handlePhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length >= 8) setStep('otp');
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    
    if (value && index < 3) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
    
    if (newOtp.every(v => v !== '') && index === 3) {
      setTimeout(() => setStep('profile'), 500);
    }
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin({
      id: Math.random().toString(36).substr(2, 9),
      phone,
      name,
      role,
      status: role === 'livreur' ? 'pending' : 'active'
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-surface relative overflow-hidden">
      <div className="grainy-bg" />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white p-8 rounded-3xl border-2 border-secondary brutal-shadow relative z-10"
      >
        <div className="mb-8 text-center">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-4 rotate-3 border-2 border-secondary">
            <AnimatePresence mode="wait">
              {step === 'phone' && <Phone key="phone" className="text-white w-8 h-8" />}
              {step === 'otp' && <Lock key="otp" className="text-white w-8 h-8" />}
              {step === 'profile' && <UserIcon key="profile" className="text-white w-8 h-8" />}
            </AnimatePresence>
          </div>
          <h1 className="text-3xl mb-2">Alfajar Soft</h1>
          <p className="text-secondary/60 font-medium">Livraison Express à Niamey</p>
        </div>

        <AnimatePresence mode="wait">
          {step === 'phone' && (
            <motion.form 
              key="phone-form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              onSubmit={handlePhoneSubmit}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Numéro de téléphone</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-secondary/40">+227</span>
                  <input 
                    type="tel" 
                    placeholder="XX XX XX XX"
                    className="w-full pl-16 pr-4 py-4 bg-surface border-2 border-secondary rounded-xl focus:outline-none focus:border-primary transition-colors font-bold text-lg"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
              </div>
              <button className="w-full py-4 bg-primary text-white rounded-xl font-bold brutal-shadow-hover flex items-center justify-center gap-2 group">
                Continuer <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </motion.form>
          )}

          {step === 'otp' && (
            <motion.div 
              key="otp-form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center">
                <p className="text-sm font-medium mb-4">Code envoyé au <span className="font-bold">+227 {phone}</span></p>
                <div className="flex justify-center gap-3">
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      id={`otp-${i}`}
                      type="number"
                      className="w-14 h-16 text-center text-2xl font-bold bg-surface border-2 border-secondary rounded-xl focus:outline-none focus:border-primary"
                      value={digit}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                    />
                  ))}
                </div>
              </div>
              <div className="text-center">
                <p className="text-xs font-bold opacity-50 uppercase tracking-widest">
                  Expire dans {Math.floor(timer / 60)}:{(timer % 60).toString().padStart(2, '0')}
                </p>
                <button 
                  type="button"
                  className="mt-4 text-primary font-bold text-sm hover:underline"
                  onClick={() => setTimer(300)}
                >
                  Renvoyer le code
                </button>
              </div>
            </motion.div>
          )}

          {step === 'profile' && (
            <motion.form 
              key="profile-form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              onSubmit={handleProfileSubmit}
              className="space-y-6"
            >
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Nom complet</label>
                  <input 
                    type="text" 
                    placeholder="Votre nom"
                    className="w-full px-4 py-4 bg-surface border-2 border-secondary rounded-xl focus:outline-none focus:border-primary transition-colors font-bold"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Je suis un</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRole('client')}
                      className={`py-3 rounded-xl border-2 font-bold transition-all ${role === 'client' ? 'bg-secondary text-white border-secondary' : 'bg-white border-secondary/10 hover:border-secondary'}`}
                    >
                      Client
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('livreur')}
                      className={`py-3 rounded-xl border-2 font-bold transition-all ${role === 'livreur' ? 'bg-secondary text-white border-secondary' : 'bg-white border-secondary/10 hover:border-secondary'}`}
                    >
                      Livreur
                    </button>
                  </div>
                </div>
              </div>
              <button className="w-full py-4 bg-primary text-white rounded-xl font-bold brutal-shadow-hover flex items-center justify-center gap-2">
                Commencer l'aventure <CheckCircle2 className="w-5 h-5" />
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
