import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, Lock, ArrowRight, User as UserIcon, CheckCircle2, Truck } from 'lucide-react';
import * as api from '../lib/api';

interface AuthProps {
  onLogin: (user: api.ApiUser) => void;
}

export const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [step, setStep] = useState<'phone' | 'otp' | 'profile' | 'driver-docs'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [name, setName] = useState('');
  const [role, setRole] = useState<'client' | 'livreur'>('client');
  const [district, setDistrict] = useState('');
  const [vehicleType, setVehicleType] = useState<'moto' | 'velo' | 'voiture'>('moto');
  const [cniFile, setCniFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [timer, setTimer] = useState(300);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [districts, setDistricts] = useState<string[]>([]);
  // Stored after OTP verification succeeds — used in profile submit
  const [verifiedToken, setVerifiedToken] = useState('');
  const [verifiedUser, setVerifiedUser] = useState<api.ApiUser | null>(null);

  useEffect(() => {
    api.getDistricts().then(r => setDistricts(r.data.map(d => d.name))).catch(() => {});
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (step === 'otp' && timer > 0) {
      interval = setInterval(() => setTimer(t => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  const fullPhone = `+227${phone}`;

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.sendOtp(fullPhone);
      setStep('otp');
      setTimer(300);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setLoading(true);
    try {
      await api.sendOtp(fullPhone);
      setTimer(300);
      setOtp(['', '', '', '']);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value) || value.length > 1) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (value && index < 3) {
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
    // Auto-verify when 4 digits are complete
    if (newOtp.every(v => v !== '') && index === 3) {
      setTimeout(() => verifyOtpNow(newOtp.join('')), 300);
    }
  };

  // Verifies OTP with the backend. On success:
  // - existing user → login directly
  // - new user → go to profile step
  const verifyOtpNow = async (code: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.verifyOtp(fullPhone, code);
      setVerifiedToken(res.token);
      setVerifiedUser(res.user);

      if (res.user.isNewUser) {
        // New user: collect name + role before finalising
        setStep('profile');
      } else {
        // Returning user: login immediately
        api.token.set(res.token);
        onLogin(res.user);
      }
    } catch (err: any) {
      setError(err.message);
      // Clear digits so user can re-enter
      setOtp(['', '', '', '']);
      document.getElementById('otp-0')?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      api.token.set(verifiedToken);

      if (role === 'livreur') {
        setStep('driver-docs');
        setLoading(false);
        return;
      }

      const res = await api.updateProfile(name);
      onLogin(res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDriverDocsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cniFile || !selfieFile) {
      setError('Photos CNI et selfie obligatoires');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const form = new FormData();
      form.append('name', name);
      form.append('district', district);
      form.append('vehicleType', vehicleType);
      form.append('cni', cniFile);
      form.append('selfie', selfieFile);
      const res = await api.registerDriver(form);
      onLogin(res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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
              {step === 'driver-docs' && <Truck key="driver" className="text-white w-8 h-8" />}
            </AnimatePresence>
          </div>
          <h1 className="text-3xl mb-2">Alfajar Soft</h1>
          <p className="text-secondary/60 font-medium">Livraison Express à Niamey</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border-2 border-red-200 rounded-xl text-red-600 text-sm font-bold">
            {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* ── PHONE ── */}
          {step === 'phone' && (
            <motion.form
              key="phone-form"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              onSubmit={handlePhoneSubmit}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Numéro de téléphone</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-secondary/40">+227</span>
                  <input
                    type="tel" placeholder="XX XX XX XX"
                    className="w-full pl-16 pr-4 py-4 bg-surface border-2 border-secondary rounded-xl focus:outline-none focus:border-primary transition-colors font-bold text-lg"
                    value={phone}
                    onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 8))}
                    required
                  />
                </div>
              </div>
              <button
                disabled={phone.length < 8 || loading}
                className="w-full py-4 bg-primary text-white rounded-xl font-bold brutal-shadow-hover flex items-center justify-center gap-2 group disabled:opacity-50"
              >
                {loading ? 'Envoi...' : 'Continuer'} <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </motion.form>
          )}

          {/* ── OTP ── */}
          {step === 'otp' && (
            <motion.div
              key="otp-form"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center">
                <p className="text-sm font-medium mb-4">Code envoyé au <span className="font-bold">+227 {phone}</span></p>
                <div className="flex justify-center gap-3">
                  {otp.map((digit, i) => (
                    <input
                      key={i} id={`otp-${i}`} type="tel" maxLength={1}
                      className="w-14 h-16 text-center text-2xl font-bold bg-surface border-2 border-secondary rounded-xl focus:outline-none focus:border-primary"
                      value={digit}
                      onChange={e => handleOtpChange(i, e.target.value)}
                      onKeyDown={e => { if (e.key === 'Backspace' && !digit && i > 0) document.getElementById(`otp-${i - 1}`)?.focus(); }}
                    />
                  ))}
                </div>
              </div>
              <div className="text-center">
                <p className="text-xs font-bold opacity-50 uppercase tracking-widest">
                  Expire dans {Math.floor(timer / 60)}:{(timer % 60).toString().padStart(2, '0')}
                </p>
                <button
                  type="button" disabled={loading}
                  className="mt-4 text-primary font-bold text-sm hover:underline disabled:opacity-50"
                  onClick={handleResendOtp}
                >
                  {loading ? 'Envoi...' : 'Renvoyer le code'}
                </button>
              </div>
            </motion.div>
          )}

          {/* ── PROFILE ── */}
          {step === 'profile' && (
            <motion.form
              key="profile-form"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              onSubmit={handleProfileSubmit}
              className="space-y-6"
            >
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Nom complet</label>
                  <input
                    type="text" placeholder="Votre nom"
                    className="w-full px-4 py-4 bg-surface border-2 border-secondary rounded-xl focus:outline-none focus:border-primary font-bold"
                    value={name} onChange={e => setName(e.target.value)} required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Je suis un</label>
                  <div className="grid grid-cols-2 gap-3">
                    {(['client', 'livreur'] as const).map(r => (
                      <button key={r} type="button" onClick={() => setRole(r)}
                        className={`py-3 rounded-xl border-2 font-bold transition-all ${role === r ? 'bg-secondary text-white border-secondary' : 'bg-white border-secondary/10 hover:border-secondary'}`}
                      >
                        {r === 'client' ? 'Client' : 'Livreur'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <button
                disabled={!name || loading}
                className="w-full py-4 bg-primary text-white rounded-xl font-bold brutal-shadow-hover flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? 'Connexion...' : "Commencer l'aventure"} <CheckCircle2 className="w-5 h-5" />
              </button>
            </motion.form>
          )}

          {/* ── DRIVER DOCS ── */}
          {step === 'driver-docs' && (
            <motion.form
              key="driver-docs"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              onSubmit={handleDriverDocsSubmit}
              className="space-y-4"
            >
              <p className="text-xs font-bold uppercase tracking-widest opacity-50 mb-2">Informations livreur</p>
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Quartier habituel</label>
                <select className="w-full px-4 py-3 bg-surface border-2 border-secondary rounded-xl font-bold"
                  value={district} onChange={e => setDistrict(e.target.value)} required>
                  <option value="">Sélectionner...</option>
                  {(districts.length ? districts : ['Plateau', 'Terminus', 'Yantala', 'Boukoki', 'Lazaret']).map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Véhicule</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['moto', 'velo', 'voiture'] as const).map(v => (
                    <button key={v} type="button" onClick={() => setVehicleType(v)}
                      className={`py-3 rounded-xl border-2 font-bold text-sm ${vehicleType === v ? 'bg-secondary text-white' : 'bg-white border-secondary/10'}`}
                    >{v}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Photo CNI (recto) *</label>
                <input type="file" accept="image/jpeg,image/png" required
                  onChange={e => setCniFile(e.target.files?.[0] || null)}
                  className="w-full text-sm p-3 bg-surface border-2 border-secondary rounded-xl font-bold" />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Selfie *</label>
                <input type="file" accept="image/jpeg,image/png" required
                  onChange={e => setSelfieFile(e.target.files?.[0] || null)}
                  className="w-full text-sm p-3 bg-surface border-2 border-secondary rounded-xl font-bold" />
              </div>
              <button disabled={!district || !cniFile || !selfieFile || loading}
                className="w-full py-4 bg-primary text-white rounded-xl font-bold brutal-shadow-hover disabled:opacity-50"
              >
                {loading ? 'Envoi...' : 'Soumettre mon dossier'}
              </button>
              <p className="text-[10px] text-center font-bold opacity-40">Votre compte sera validé manuellement par l'admin.</p>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
