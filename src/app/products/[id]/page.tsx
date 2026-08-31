'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { MOCK_PRODUCTS } from '@/data/mockProducts';
import { ImageUploader } from '@/components/ImageUploader';
import { ImageMetadata, OrderDocument, OrderStatus, ProductDocument } from '@/types';
import { getPublishedProducts } from '@/services/productService';

interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  const resolvedParams = use(params);
  const productId = resolvedParams.id;
  
  const initialProduct = MOCK_PRODUCTS.find((p) => p.id === productId || p.slug === productId) || MOCK_PRODUCTS[0];
  const [product, setProduct] = useState<ProductDocument>(initialProduct);

  useEffect(() => {
    async function loadProduct() {
      try {
        const allProducts = await getPublishedProducts();
        const found = allProducts.find((p) => p.id === productId || p.slug === productId);
        if (found) {
          setProduct(found);
        }
      } catch (e) {
        console.warn('Error cargando producto:', e);
      }
    }
    loadProduct();
  }, [productId]);

  // Estado del formulario de personalización y pedido
  const [quantity, setQuantity] = useState(1);
  const [customizationNotes, setCustomizationNotes] = useState('');
  const [referenceImages, setReferenceImages] = useState<ImageMetadata[]>([]);
  
  // Datos de Contacto
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneWhatsApp, setPhoneWhatsApp] = useState('');
  const [contactPreference, setContactPreference] = useState<'whatsapp' | 'telegram' | 'phone'>('whatsapp');
  
  // Envío
  const [deliveryMethod, setDeliveryMethod] = useState<'delivery' | 'pickup'>('pickup');
  const [shippingAddress, setShippingAddress] = useState('');
  const [deliveryCity, setDeliveryCity] = useState('');

  // Estado de envío
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<OrderDocument | null>(null);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Estructura de pedido alineada al 100% con el esquema del Agente B
    const newOrder: OrderDocument = {
      id: `ord_${Date.now()}`,
      orderNumber: `ORD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      customerId: 'guest_user_demo',
      customerContact: {
        fullName,
        email,
        phoneWhatsApp,
        contactPreference,
      },
      shippingDetails: {
        deliveryMethod,
        shippingAddress: deliveryMethod === 'delivery' ? shippingAddress : undefined,
        deliveryCity: deliveryMethod === 'delivery' ? deliveryCity : undefined,
      },
      items: [
        {
          productId: product.id,
          title: product.title,
          category: product.category,
          quantity,
          unitBasePrice: product.basePrice,
          customizationNotes,
        },
      ],
      referenceImages,
      status: 'solicitado',
      statusHistory: [
        {
          status: 'solicitado',
          changedAt: new Date().toISOString(),
          changedBy: 'customer',
          notes: 'Pedido solicitado desde la web',
        },
      ],
      currency: product.currency || 'USD',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Simulación de guardado en Firestore
    await new Promise((resolve) => setTimeout(resolve, 800));
    setSubmittedOrder(newOrder);
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-stone-50 py-10 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center space-x-2 text-xs text-stone-500 font-medium">
        <Link href="/" className="hover:text-rose-600 transition-colors">Catálogo</Link>
        <span>/</span>
        <span className="text-stone-700 capitalize">{product.category.replace('_', ' ')}</span>
        <span>/</span>
        <span className="text-stone-900 font-semibold truncate max-w-xs">{product.title}</span>
      </nav>

      {/* Modal / Banner de Éxito al Enviar Pedido */}
      {submittedOrder ? (
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-emerald-100 shadow-xl text-center max-w-2xl mx-auto animate-fadeIn">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">
            🎉
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-800">
            ¡Solicitud de Pedido Recibida!
          </h2>
          <p className="text-sm font-mono text-emerald-700 font-semibold mt-1">
            Código: {submittedOrder.orderNumber}
          </p>
          
          <div className="mt-6 p-4 rounded-2xl bg-stone-50 text-left text-xs text-stone-600 space-y-2 border border-stone-200">
            <div className="flex justify-between">
              <span className="font-bold">Estado actual:</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold uppercase">
                {submittedOrder.status}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold">Cliente:</span>
              <span>{submittedOrder.customerContact.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold">WhatsApp:</span>
              <span>{submittedOrder.customerContact.phoneWhatsApp}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold">Referencias adjuntas:</span>
              <span>{submittedOrder.referenceImages.length} fotos</span>
            </div>
          </div>

          <p className="text-xs text-stone-500 mt-6 leading-relaxed">
            Nuestro equipo revisará los detalles de personalización y tiempos de elaboración. Te contactaremos vía WhatsApp/Telegram con la cotización final y el QR de pago.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/"
              className="px-6 py-2.5 rounded-full bg-rose-500 text-white text-xs font-semibold hover:bg-rose-600 transition-all shadow-md"
            >
              ← Seguir Explorando el Catálogo
            </Link>
          </div>
        </div>
      ) : (
        /* Vista Principal de Detalle y Formulario */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Columna Izquierda: Galería y Foto Principal */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative rounded-3xl overflow-hidden bg-white border border-stone-200 shadow-sm aspect-4/5">
              <img
                src={product.featuredImage.url}
                alt={product.title}
                className="w-full h-full object-cover"
              />
              {product.isCustomizable && (
                <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold bg-rose-500 text-white shadow-md">
                  ✨ Personalizable
                </span>
              )}
            </div>

            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-3">
              <h3 className="font-serif text-lg font-bold text-stone-800">Detalles de Fabricación</h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-stone-50 rounded-xl">
                  <span className="text-stone-400 block uppercase font-bold text-[10px]">Tiempo Estimado</span>
                  <span className="font-semibold text-stone-800">{product.estimatedProductionDays} a 5 días hábiles</span>
                </div>
                <div className="p-3 bg-stone-50 rounded-xl">
                  <span className="text-stone-400 block uppercase font-bold text-[10px]">Categoría</span>
                  <span className="font-semibold text-stone-800 capitalize">{product.category.replace('_', ' ')}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Columna Derecha: Información y Formulario de Pedido */}
          <div className="lg:col-span-6 bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-sm">
            <div className="border-b border-stone-100 pb-5 mb-6">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
                {product.title}
              </h1>
              <p className="text-xs text-stone-500 mt-2 leading-relaxed">
                {product.description}
              </p>
              
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-rose-600">
                  ${product.basePrice.toFixed(2)}
                </span>
                <span className="text-xs text-stone-400 font-medium">
                  {product.currency} (Precio Base de Referencia)
                </span>
              </div>
            </div>

            {/* Formulario de Pedido */}
            <form onSubmit={handleSubmitOrder} className="space-y-6">
              
              {/* Sección de Personalización (si aplica) */}
              {product.isCustomizable && (
                <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-100 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="text-base">🎨</span>
                    <h3 className="text-sm font-bold text-stone-800">
                      Personalización de la Pieza
                    </h3>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Instrucciones y detalles (Colores, nombres, fechas, frases):
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Ej: Rosas en tono lila y blanco, dedicatoria 'Feliz Cumpleaños Mamá', cinta dorada..."
                      value={customizationNotes}
                      onChange={(e) => setCustomizationNotes(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-rose-400"
                    />
                  </div>

                  {/* Componente Uploader para Firebase Storage */}
                  <ImageUploader
                    maxFiles={3}
                    onImagesChange={setReferenceImages}
                    label="Imágenes de referencia o inspiración"
                  />
                </div>
              )}

              {/* Cantidad */}
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-stone-700">Cantidad:</label>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-8 h-8 rounded-full border border-stone-300 flex items-center justify-center text-sm font-bold text-stone-600 hover:bg-stone-100"
                  >
                    -
                  </button>
                  <span className="text-sm font-bold text-stone-800 w-8 text-center">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-8 h-8 rounded-full border border-stone-300 flex items-center justify-center text-sm font-bold text-stone-600 hover:bg-stone-100"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Datos del Cliente */}
              <div className="space-y-3 pt-2 border-t border-stone-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  Datos de Contacto para Cotización
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">Nombre Completo *</label>
                    <input
                      type="text"
                      required
                      placeholder="María Gómez"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-rose-400 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">WhatsApp de Contacto *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+52 55 1234 5678"
                      value={phoneWhatsApp}
                      onChange={(e) => setPhoneWhatsApp(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-rose-400 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    placeholder="maria@ejemplo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-rose-400 outline-none"
                  />
                </div>
              </div>

              {/* Método de Entrega */}
              <div className="space-y-3 pt-2 border-t border-stone-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  Método de Entrega
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <label className={`p-3 rounded-xl border text-xs cursor-pointer flex items-center gap-2 ${deliveryMethod === 'pickup' ? 'border-rose-500 bg-rose-50/40 text-rose-900 font-semibold' : 'border-stone-200 bg-stone-50 text-stone-600'}`}>
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value="pickup"
                      checked={deliveryMethod === 'pickup'}
                      onChange={() => setDeliveryMethod('pickup')}
                      className="accent-rose-500"
                    />
                    Retiro en Taller
                  </label>

                  <label className={`p-3 rounded-xl border text-xs cursor-pointer flex items-center gap-2 ${deliveryMethod === 'delivery' ? 'border-rose-500 bg-rose-50/40 text-rose-900 font-semibold' : 'border-stone-200 bg-stone-50 text-stone-600'}`}>
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value="delivery"
                      checked={deliveryMethod === 'delivery'}
                      onChange={() => setDeliveryMethod('delivery')}
                      className="accent-rose-500"
                    />
                    Envío a Domicilio
                  </label>
                </div>

                {deliveryMethod === 'delivery' && (
                  <div className="space-y-2 pt-2">
                    <input
                      type="text"
                      placeholder="Dirección completa de entrega"
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 focus:ring-2 focus:ring-rose-400 outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Ciudad / Municipio"
                      value={deliveryCity}
                      onChange={(e) => setDeliveryCity(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 focus:ring-2 focus:ring-rose-400 outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Botón Principal CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-6 rounded-2xl bg-rose-500 hover:bg-rose-600 active:scale-[0.99] text-white font-bold text-sm shadow-lg shadow-rose-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Procesando solicitud...</span>
                ) : (
                  <>
                    <span>🌸 Solicitar Pedido Personalizado</span>
                  </>
                )}
              </button>

              <p className="text-[11px] text-center text-stone-400">
                🔒 No se realizará ningún cargo ahora. Recibirás tu presupuesto detallado con QR de pago tras evaluar el diseño.
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
