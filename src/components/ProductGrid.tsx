'use client';

import React, { useState, useMemo } from 'react';
import { ProductDocument, ProductCategory } from '@/types';
import { ProductCard } from './ProductCard';

interface ProductGridProps {
  products: ProductDocument[];
}

const CATEGORIES: { key: ProductCategory | 'all'; label: string; icon: string }[] = [
  { key: 'all', label: 'Todos', icon: '🌟' },
  { key: 'flores_eternas', label: 'Flores Eternas', icon: '🌹' },
  { key: 'papeleria_creativa', label: 'Papelería Creativa', icon: '🎨' },
  { key: 'papercraft', label: 'Papercraft 3D', icon: '✂️' },
  { key: 'cajitas_cumpleanos', label: 'Cajitas de Cumpleaños', icon: '🎁' },
  { key: 'tarjeteria_eventos', label: 'Tarjetería & Eventos', icon: '💌' },
];

export const ProductGrid: React.FC<ProductGridProps> = ({ products }) => {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyCustomizable, setOnlyCustomizable] = useState(false);

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      const matchCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const matchSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCustom = !onlyCustomizable || item.isCustomizable;
      return matchCategory && matchSearch && matchCustom;
    });
  }, [products, selectedCategory, searchQuery, onlyCustomizable]);

  return (
    <section id="catalogo" className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Controles de Filtros y Búsqueda */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        
        {/* Barra de Búsqueda */}
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder="Buscar ramos, cajitas, cake toppers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-full border border-stone-200 bg-white text-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400 focus:border-transparent shadow-sm"
          />
          <span className="absolute left-3.5 top-3 text-stone-400 text-sm">
            🔍
          </span>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-2.5 text-xs text-stone-400 hover:text-stone-600"
            >
              ✕
            </button>
          )}
        </div>

        {/* Toggle Personalizables */}
        <div className="flex items-center space-x-2">
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={onlyCustomizable}
              onChange={(e) => setOnlyCustomizable(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-10 h-5 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-rose-500"></div>
            <span className="ml-2.5 text-xs font-semibold text-stone-700 select-none">
              ✨ Solo personalizables
            </span>
          </label>
        </div>
      </div>

      {/* Pill Filters (Categorías) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 no-scrollbar scroll-smooth">
        {CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat.key;
          return (
            <button
              key={cat.key}
              onClick={() => setSelectedCategory(cat.key)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all shadow-sm ${
                isActive
                  ? 'bg-rose-500 text-white shadow-rose-200 scale-105'
                  : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Masonry Grid estilo Pinterest */}
      {filteredProducts.length > 0 ? (
        <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-6 space-y-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-stone-50 rounded-3xl border border-dashed border-stone-200">
          <div className="text-4xl mb-3">🌸</div>
          <h3 className="font-serif text-lg font-semibold text-stone-700">No encontramos creaciones</h3>
          <p className="text-sm text-stone-500 mt-1 max-w-sm mx-auto">
            Prueba ajustando el término de búsqueda o cambiando el filtro de categoría.
          </p>
          <button
            onClick={() => {
              setSelectedCategory('all');
              setSearchQuery('');
              setOnlyCustomizable(false);
            }}
            className="mt-4 px-4 py-2 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-full transition-colors"
          >
            Restablecer filtros
          </button>
        </div>
      )}
    </section>
  );
};
