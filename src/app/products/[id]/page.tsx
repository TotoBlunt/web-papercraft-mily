'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { MOCK_PRODUCTS } from '@/data/mockProducts';
import { ImageUploader } from '@/components/ImageUploader';
import { ImageMetadata, OrderDocument, ProductDocument } from '@/types';
import { getPublishedProducts, uploadProductImage } from '@/services/productService';
import { createOrder } from '@/services/orderService';
import { generateWhatsAppLink } from '@/utils/whatsapp';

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
  const [referenceRawFiles, setReferenceRawFiles] = useState<File[]>([]);
  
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
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // Validación de WhatsApp: solo números, +, y espacios
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const sanitized = val.replace(/[^0-9+ ]/g, '');
    setPhoneWhatsApp(sanitized);
    if (phoneError) setPhoneError(null);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError(null);

    // Validar longitud mínima de teléfono
    const digitsOnly = phoneWhatsApp.replace(/[^0-9]/g, '');
    if (digitsOnly.length < 8) {
      setPhoneError('Por favor ingresa un número de WhatsApp válido (mínimo 8 dígitos).');
      return;
    }

    setIsSubmitting(true);

    try {
      // Subir fotos de referencia si el cliente seleccionó alguna
      const uploadedRefImages: ImageMetadata[] = [];
      for (const file of referenceRawFiles) {
        const meta = await uploadProductImage(file, 'orders');
        uploadedRefImages.push(meta);
      }

      const orderNumber = `ORD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      const newOrderData: Omit<OrderDocument, 'id' | 'createdAt' | 'updatedAt'> = {
        orderNumber,
        customerId: 'guest_user',
        customerContact: {
          fullName: fullName.trim(),
          email: email.trim(),
          phoneWhatsApp: phoneWhatsApp.trim(),
          contactPreference,
        },
        shippingDetails: {
          deliveryMethod,
          shippingAddress: deliveryMethod === 'delivery' ? shippingAddress.trim() : undefined,
          deliveryCity: deliveryMethod === 'delivery' ? deliveryCity.trim() : undefined,
        },
        items: [
          {
            productId: product.id,
            title: product.title,
            category: product.category,
            quantity,
            unitBasePrice: product.basePrice,
            customizationNotes: customizationNotes.trim(),
          },
        ],
        referenceImages: uploadedRefImages,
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
      };

      // Guardar pedido real en Firestore
      const created = await createOrder(newOrderData);
      setSubmittedOrder(created);
    } catch (err: any) {
      console.error('Error al registrar pedido:', err);
      alert('Hubo un problema al registrar tu pedido. Por favor intenta nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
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
            Hemos registrado tu pedido en nuestro taller. Recibirás tu cotización formal con el precio final y enlace de pago directamente a tu WhatsApp.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={generateWhatsAppLink(submittedOrder, { senderRole: 'customer' })}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all shadow-md flex items-center justify-center gap-2"
            >
              <span>💬 Notificar por WhatsApp al Taller</span>
            </a>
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
                src={product.featuredImage?.url || product.images?.[0]?.url || 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?w=800&q=80'}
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
                  <span className="font-semibold text-stone-800">{product.estimatedProductionDays || 3} a 5 días hábiles</span>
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

                  {/* Subida de Fotos de Referencia */}
                  <ImageUploader
                    maxFiles={3}
                    onFilesChange={setReferenceRawFiles}
                    label="Fotos de referencia o inspiración (Opcional)"
                    helperText="Sube fotos de ideas que tengas para tu pedido."
                  />
                </div>
              )}

              {/* Cantidad */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-2">Cantidad de Piezas:</label>
                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-8 h-8 rounded-full border border-stone-300 flex items-center justify-center font-bold text-stone-600 hover:bg-stone-100"
                  >
                    -
                  </button>
                  <span className="font-mono text-sm font-bold w-6 text-center">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-8 h-8 rounded-full border border-stone-300 flex items-center justify-center font-bold text-stone-600 hover:bg-stone-100"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Datos de Contacto */}
              <div className="space-y-4 pt-2 border-t border-stone-100">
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
                      placeholder="+51 987 654 321"
                      value={phoneWhatsApp}
                      onChange={handlePhoneChange}
                      className={`w-full px-3 py-2 text-xs rounded-xl border ${phoneError ? 'border-red-400 bg-red-50/40' : 'border-stone-200 bg-stone-50/50'} focus:bg-white focus:ring-2 focus:ring-rose-400 outline-none`}
                    />
                    {phoneError && (
                      <p className="text-[10px] text-red-600 mt-1 font-medium">{phoneError}</p>
                    )}
                    <span className="text-[10px] text-stone-400 block mt-0.5">
                      Solo números o signo + (Ej: +51 987654321)
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Correo Electrónico (Opcional)</label>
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
                  <div className="space-y-3 pt-2 animate-fadeIn">
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">Dirección de Entrega *</label>
                      <input
                        type="text"
                        required={deliveryMethod === 'delivery'}
                        placeholder="Calle, número, urbanización / referencia"
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-rose-400 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">Ciudad / Distrito *</label>
                      <input
                        type="text"
                        required={deliveryMethod === 'delivery'}
                        placeholder="Lima, Miraflores, San Isidro..."
                        value={deliveryCity}
                        onChange={(e) => setDeliveryCity(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-rose-400 outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Botón CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 rounded-full bg-rose-500 hover:bg-rose-600 active:scale-[0.99] text-white font-bold text-sm shadow-lg shadow-rose-200 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Procesando Solicitud...</span>
                  </>
                ) : (
                  <>
                    <span>🌸 Solicitar Cotización de Pedido</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
