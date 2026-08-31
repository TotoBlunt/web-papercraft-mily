'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { signIn, user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace('/admin');
    }
  }, [user, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      await signIn(email.trim(), password);
      router.replace('/admin');
    } catch (err: any) {
      console.error('Login error:', err);
      let message = 'No se pudo iniciar sesión. Verifica tus credenciales.';
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        message = 'Correo o contraseña incorrectos.';
      } else if (err.code === 'auth/too-many-requests') {
        message = 'Demasiados intentos fallidos. Por favor espera unos minutos.';
      } else if (err.code === 'auth/network-request-failed') {
        message = 'Error de conexión. Revisa tu acceso a internet.';
      }
      setErrorMsg(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-stone-100 via-rose-50/40 to-stone-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center space-x-2 group mb-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-rose-400 via-pink-300 to-amber-200 flex items-center justify-center text-white font-bold text-2xl shadow-md group-hover:scale-105 transition-transform">
            ✨
          </div>
        </Link>
        <h2 className="font-serif text-3xl font-bold tracking-tight text-stone-900">
          Acceso Administrador
        </h2>
        <p className="mt-2 text-sm text-stone-600">
          Mily Vall — Art & Details
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 shadow-xl shadow-stone-200/60 rounded-3xl border border-stone-100 sm:px-10">
          
          {errorMsg && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-3">
              <span className="text-red-500 font-bold">⚠️</span>
              <p className="flex-1">{errorMsg}</p>
            </div>
          )}

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-stone-700">
                Correo Electrónico
              </label>
              <div className="mt-1">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@milyvall.com"
                  className="appearance-none block w-full px-3.5 py-2.5 border border-stone-300 rounded-xl shadow-sm placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-rose-400 focus:border-rose-400 text-sm text-stone-800"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-stone-700">
                Contraseña
              </label>
              <div className="mt-1">
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="appearance-none block w-full px-3.5 py-2.5 border border-stone-300 rounded-xl shadow-sm placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-rose-400 focus:border-rose-400 text-sm text-stone-800"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-semibold text-white bg-rose-500 hover:bg-rose-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {isSubmitting ? (
                  <span className="inline-flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                    </svg>
                    Validando...
                  </span>
                ) : (
                  'Ingresar al Panel'
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 border-t border-stone-100 pt-4 text-center">
            <Link
              href="/"
              className="text-xs text-stone-500 hover:text-rose-600 transition-colors font-medium"
            >
              ← Volver a la tienda pública
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
