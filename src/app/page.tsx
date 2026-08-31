'use client';

import React, { useState, useEffect } from 'react';
import { ProductGrid } from '@/components/ProductGrid';
import { ProductDocument } from '@/types';
import { MOCK_PRODUCTS } from '@/data/mockProducts';
import { subscribeToProducts } from '@/services/productService';

export default function HomePage() {
  const [products, setProducts] = useState<ProductDocument[]>(MOCK_PRODUCTS);

  useEffect(() => {
    const unsubscribe = subscribeToProducts((liveProducts) => {
      if (liveProducts && liveProducts.length > 0) {
        setProducts(liveProducts);
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <main className="min-h-screen bg-stone-50/50">
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-rose-100/60 via-pink-50/30 to-stone-50/50 pt-16 pb-20 px-4 sm:px-6 lg:px-8">
        
        {/* Marca de agua elegante de fondo con el logo */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.05] select-none">
          <img
            src="/logo.png"
            alt="Mily Vall Logo Watermark"
            className="w-[580px] h-[580px] object-contain transform -rotate-3 scale-110"
          />
        </div>

        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-100/80 text-rose-700 text-xs font-semibold tracking-wide shadow-sm">
            <span>✨</span> Creaciones hechas a mano con amor y detalle
          </div>
          
          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-extrabold text-stone-900 tracking-tight leading-tight">
            Papelería Creativa & <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-rose-500 via-pink-500 to-amber-500 bg-clip-text text-transparent">
              Flores Eternas Personalizadas
            </span>
          </h1>

          <p className="text-stone-600 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Descubre nuestro catálogo visual, añade tus detalles de personalización, sube tus fotos de referencia y recibe tu cotización directa para eventos y ocasiones especiales.
          </p>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <a
              href="#catalogo"
              className="px-6 py-3 rounded-full bg-rose-500 text-white font-semibold text-sm shadow-md hover:bg-rose-600 hover:shadow-lg transition-all"
            >
              Explorar Catálogo Visual 🌸
            </a>
            <a
              href="#como-funciona"
              className="px-6 py-3 rounded-full bg-white text-stone-700 border border-stone-200 font-semibold text-sm hover:bg-stone-50 transition-all shadow-sm"
            >
              ¿Cómo funciona?
            </a>
          </div>
        </div>
      </section>

      {/* Catálogo Principal (Masonry Grid) */}
      <ProductGrid products={products} />

      {/* Sección "¿Cómo Funciona el Pedido?" */}
      <section id="como-funciona" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-stone-200/60 mt-12">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-rose-500">Proceso Sencillo</span>
          <h2 className="font-serif text-3xl font-bold text-stone-900 mt-1">
            ¿Cómo ordenar tus piezas personalizadas?
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-stone-100 shadow-sm text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-rose-50 text-rose-500 text-xl font-bold flex items-center justify-center mb-4">
              1
            </div>
            <h4 className="font-semibold text-stone-800 text-sm">Elige & Personaliza</h4>
            <p className="text-xs text-stone-500 mt-2">
              Selecciona tu diseño y adjunta tus notas o fotos de inspiración.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-stone-100 shadow-sm text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-pink-50 text-pink-500 text-xl font-bold flex items-center justify-center mb-4">
              2
            </div>
            <h4 className="font-semibold text-stone-800 text-sm">Cotización & Tiempos</h4>
            <p className="text-xs text-stone-500 mt-2">
              Evaluamos la complejidad y te asignamos precio y fecha estimada de entrega.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-stone-100 shadow-sm text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-amber-50 text-amber-600 text-xl font-bold flex items-center justify-center mb-4">
              3
            </div>
            <h4 className="font-semibold text-stone-800 text-sm">Pago QR & WhatsApp</h4>
            <p className="text-xs text-stone-500 mt-2">
              Confirmas tu pedido de forma ágil mediante código QR y chat directo.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-stone-100 shadow-sm text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 text-emerald-600 text-xl font-bold flex items-center justify-center mb-4">
              4
            </div>
            <h4 className="font-semibold text-stone-800 text-sm">Creación & Entrega</h4>
            <p className="text-xs text-stone-500 mt-2">
              Fabricamos tu pedido artesanal y lo despachamos listo para sorprender.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-stone-900 text-stone-400 py-12 px-4 text-center text-xs space-y-4">
        <div className="w-16 h-16 mx-auto rounded-full overflow-hidden bg-white/95 p-1 shadow-md border border-rose-300/40 flex items-center justify-center">
          <img src="/logo.png" alt="Mily Vall Art & Details" className="w-full h-full object-contain" />
        </div>
        <div>
          <p className="font-serif text-white text-base font-semibold">Mily Vall</p>
          <p className="text-stone-400 text-xs mt-0.5">ART & DETAILS — Flores preservadas y papelería creativa</p>
        </div>
        <p className="text-stone-500 text-[11px] pt-2 border-t border-stone-800/80 max-w-xs mx-auto">
          © 2026 Mily Vall. Hecho a mano con amor y dedicación.
        </p>
      </footer>
    </main>
  );
}
