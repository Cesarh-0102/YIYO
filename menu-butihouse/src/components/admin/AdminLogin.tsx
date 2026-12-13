import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ButiHouseLogo } from '../common/ButiHouseLogo';
import { Lock, Mail, ArrowRight, AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';

export const AdminLogin: React.FC = () => {
  const { login } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoverySent, setRecoverySent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = login(email, password);
    if (!result.success) {
      setError(result.message || 'Credenciales incorrectas');
    }
  };

  const handleRecovery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail || !recoveryEmail.includes('@')) {
      setError('Por favor ingresa un correo electrónico válido');
      return;
    }
    setRecoverySent(true);
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl shadow-xl border border-neutral-200/80 dark:border-neutral-800 overflow-hidden">
        
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-neutral-900 to-neutral-800 dark:from-neutral-950 dark:to-neutral-900 p-6 sm:p-8 text-white text-center border-b border-neutral-800">
          <div className="w-fit mx-auto mb-3">
            <ButiHouseLogo size="md" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight">
            Acceso Administrativo
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Plataforma de Gestión y Control de Pedidos
          </p>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8">
          
          {error && (
            <div className="mb-5 p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {!showRecovery ? (
            /* Login Form (RF-11) */
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Correo Electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-neutral-400 dark:text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    className="w-full pl-10 pr-3 py-2.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:bg-white dark:focus:bg-neutral-750 focus:outline-hidden focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    Contraseña
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setShowRecovery(true);
                    }}
                    className="text-xs text-amber-600 dark:text-amber-400 hover:underline font-medium cursor-pointer"
                  >
                    ¿Olvidaste tu clave?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-neutral-400 dark:text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3 py-2.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:bg-white dark:focus:bg-neutral-750 focus:outline-hidden focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-2 flex items-center justify-center gap-2 bg-neutral-900 dark:bg-orange-600 hover:bg-black dark:hover:bg-orange-700 text-white font-bold py-3 rounded-xl shadow-md transition-all active:scale-95 text-sm cursor-pointer"
              >
                <span>Ingresar al Sistema</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            /* Password Recovery (RF-13) */
            <div className="space-y-4 animate-in fade-in">
              {!recoverySent ? (
                <form onSubmit={handleRecovery} className="space-y-4">
                  <div className="text-left space-y-1">
                    <h3 className="font-bold text-neutral-900 dark:text-white text-sm">
                      Recuperación de Contraseña
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Te enviaremos un enlace seguro a tu correo para restablecer el acceso.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      Correo Electrónico Registrado
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-neutral-400 dark:text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={recoveryEmail}
                        onChange={(e) => setRecoveryEmail(e.target.value)}
                        placeholder="tu@correo.com"
                        className="w-full pl-10 pr-3 py-2.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:bg-white dark:focus:bg-neutral-750 focus:outline-hidden focus:border-amber-600"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRecovery(false)}
                      className="w-1/2 py-2.5 text-xs font-bold text-neutral-600 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-xl transition-colors cursor-pointer"
                    >
                      Volver al Login
                    </button>
                    <button
                      type="submit"
                      className="w-1/2 py-2.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Enviar Enlace</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-4 text-center space-y-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
                  <h4 className="font-bold text-emerald-900 dark:text-emerald-200 text-sm">
                    Enlace Seguro Generado
                  </h4>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300">
                    Se ha simulado el envío de un enlace de recuperación seguro a <strong>{recoveryEmail}</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowRecovery(false);
                      setRecoverySent(false);
                    }}
                    className="text-xs font-bold text-emerald-800 dark:text-emerald-300 underline block mx-auto pt-2 cursor-pointer"
                  >
                    Regresar al inicio de sesión
                  </button>
                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
