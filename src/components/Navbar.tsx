'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAdmin, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-rose-100 shadow-sm transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          
          {/* Logo & Marca */}
          <Link href="/" className="flex items-center space-x-3 group">
            <div className="w-11 h-11 rounded-full overflow-hidden bg-white/90 shadow-sm border border-rose-200/70 flex items-center justify-center group-hover:scale-105 transition-transform p-1">
              <img
                src="/logo.png"
                alt="Logo Mily Vall"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-xl font-bold tracking-tight text-stone-800 group-hover:text-rose-600 transition-colors">
                Mily Vall
              </span>
              <span className="text-[10px] uppercase tracking-widest text-rose-500 font-bold -mt-0.5">
                ART & DETAILS
              </span>
            </div>
          </Link>

          {/* Navegación Desktop */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link href="/" className="text-sm font-medium text-stone-700 hover:text-rose-600 transition-colors">
              Catálogo
            </Link>
            <Link href="/#categorias" className="text-sm font-medium text-stone-700 hover:text-rose-600 transition-colors">
              Categorías
            </Link>
            <Link href="/#como-funciona" className="text-sm font-medium text-stone-700 hover:text-rose-600 transition-colors">
              ¿Cómo pedir?
            </Link>
            
            {isAdmin && (
              <div className="flex items-center gap-2 pl-2 border-l border-stone-200">
                <Link 
                  href="/admin" 
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 transition-all border border-rose-200"
                >
                  ⚙️ Panel Admin
                </Link>
                <button
                  onClick={() => signOut()}
                  className="text-xs text-stone-500 hover:text-red-600 transition-colors underline"
                >
                  Salir
                </button>
              </div>
            )}
          </nav>

          {/* Botón CTA y Menú Móvil */}
          <div className="flex items-center space-x-3">
            <Link
              href="/#catalogo"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-rose-500 hover:bg-rose-600 rounded-full shadow-sm hover:shadow transition-all"
            >
              🌸 Pedir Personalizado
            </Link>

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              type="button"
              className="md:hidden inline-flex items-center justify-center p-2 rounded-lg text-stone-600 hover:text-stone-900 hover:bg-stone-100 focus:outline-none"
              aria-label="Abrir menú"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Menú Móvil Desplegable */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-rose-100 px-4 pt-2 pb-6 space-y-3 shadow-lg animate-fadeIn">
          <Link 
            href="/" 
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-medium text-stone-700 hover:bg-rose-50 hover:text-rose-600"
          >
            Catálogo
          </Link>
          <Link 
            href="/#categorias" 
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-medium text-stone-700 hover:bg-rose-50 hover:text-rose-600"
          >
            Categorías
          </Link>
          <Link 
            href="/#como-funciona" 
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-medium text-stone-700 hover:bg-rose-50 hover:text-rose-600"
          >
            ¿Cómo pedir?
          </Link>
          
          {isAdmin && (
            <div className="pt-2 border-t border-stone-100 space-y-2">
              <Link 
                href="/admin" 
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-md text-base font-medium text-rose-700 bg-rose-50 hover:bg-rose-100"
              >
                ⚙️ Panel de Administración
              </Link>
              <button 
                onClick={() => {
                  signOut();
                  setMobileMenuOpen(false);
                }}
                className="block w-full text-left px-3 py-2 rounded-md text-sm font-medium text-red-600 hover:bg-red-50"
              >
                Cerrar Sesión Admin
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
