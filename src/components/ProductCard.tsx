'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ProductDocument } from '@/types';

interface ProductCardProps {
  product: ProductDocument;
}

const categoryLabels: Record<string, string> = {
  papeleria_creativa: 'Papelería Creativa',
  papercraft: 'Papercraft 3D',
  cajitas_cumpleanos: 'Cajitas & Candy Bar',
  flores_eternas: 'Flores Eternas',
  tarjeteria_eventos: 'Tarjetería',
};

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  return (
    <div className="group break-inside-avoid mb-6 rounded-2xl overflow-hidden bg-white border border-stone-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col">
      {/* Contenedor de Imagen */}
      <div className="relative w-full overflow-hidden bg-stone-100">
        <Link href={`/products/${product.id}`} className="block relative aspect-auto">
          <img
            src={product.featuredImage?.url || 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800&q=80'}
            alt={product.featuredImage?.altText || product.title}
            loading="lazy"
            className="w-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          />
        </Link>

        {/* Badges Flotantes */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none">
          {product.isCustomizable && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/90 backdrop-blur-md text-white shadow-sm">
              ✨ Personalizable
            </span>
          )}
          {product.category && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-stone-900/60 backdrop-blur-md text-stone-100">
              {categoryLabels[product.category] || product.category}
            </span>
          )}
        </div>
      </div>

      {/* Info & Detalle */}
      <div className="p-4 flex flex-col justify-between flex-grow">
        <div>
          <Link href={`/products/${product.id}`}>
            <h3 className="font-serif text-lg font-semibold text-stone-800 group-hover:text-rose-600 transition-colors line-clamp-1">
              {product.title}
            </h3>
          </Link>
          <p className="mt-1 text-xs text-stone-500 line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-stone-400 block tracking-wider">
              Precio Base
            </span>
            <span className="text-base font-bold text-rose-600">
              ${product.basePrice.toFixed(2)} <span className="text-xs font-medium text-stone-500">{product.currency || 'USD'}</span>
            </span>
          </div>

          <Link
            href={`/products/${product.id}`}
            className="inline-flex items-center justify-center px-3.5 py-1.5 text-xs font-semibold rounded-full bg-stone-900 text-white group-hover:bg-rose-500 hover:scale-105 transition-all shadow-sm"
          >
            Ver & Pedir →
          </Link>
        </div>
      </div>
    </div>
  );
};
