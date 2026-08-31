'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  ProductCategory, 
  OrderStatus, 
  OrderComplexity, 
  OrderDocument 
} from '@/types';
import { ImageUploader } from '@/components/ImageUploader';
import { PaymentQRModal } from '@/components/PaymentQRModal';
import { 
  quoteOrder, 
  confirmPayment, 
  startProduction, 
  markDelivered,
  ALLOWED_TRANSITIONS 
} from '@/services/orderStatus';
import { generateWhatsAppLink } from '@/utils/whatsapp';

// Mock inicial de pedidos para visualizar el tablero Kanban
const INITIAL_ORDERS: OrderDocument[] = [
  {
    id: 'ord_001',
    orderNumber: 'ORD-2026-1042',
    customerContact: {
      fullName: 'Valeria Morales',
      email: 'valeria@example.com',
      phoneWhatsApp: '+525544332211',
      contactPreference: 'whatsapp',
    },
    shippingDetails: {
      deliveryMethod: 'delivery',
      shippingAddress: 'Calle Nogales 12, Col. Roma',
      deliveryCity: 'CDMX',
    },
    items: [
      {
        title: 'Cajitas de Cumpleaños Shaker Princesas (x15)',
        category: 'cajitas_cumpleanos',
        quantity: 1,
        unitBasePrice: 22.00,
        customizationNotes: 'Nombre: Sofía (4 años). Paleta lila pastel y dorado.',
      },
    ],
    referenceImages: [
      {
        url: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=800&q=80',
        storagePath: 'orders/ord_001/ref1.jpg',
      },
    ],
    status: 'solicitado',
    statusHistory: [],
    currency: 'USD',
    createdAt: '2026-08-30T10:00:00.000Z',
    updatedAt: '2026-08-30T10:00:00.000Z',
  },
  {
    id: 'ord_002',
    orderNumber: 'ORD-2026-1040',
    customerContact: {
      fullName: 'Carlos Mendoza',
      email: 'carlos@example.com',
      phoneWhatsApp: '+525599887766',
      contactPreference: 'whatsapp',
    },
    shippingDetails: {
      deliveryMethod: 'pickup',
    },
    items: [
      {
        title: 'Ramo de Rosas Eternas con Corona',
        category: 'flores_eternas',
        quantity: 1,
        unitBasePrice: 45.00,
        customizationNotes: 'Rosas rojas intensas y mini corona plateada.',
      },
    ],
    referenceImages: [],
    status: 'cotizado',
    complexity: 'media',
    quotedPrice: 52.00,
    estimatedDeliveryDate: '2026-09-04',
    statusHistory: [],
    currency: 'USD',
    createdAt: '2026-08-29T10:00:00.000Z',
    updatedAt: '2026-08-29T10:00:00.000Z',
  },
  {
    id: 'ord_003',
    orderNumber: 'ORD-2026-1035',
    customerContact: {
      fullName: 'Gabriela Ruiz',
      email: 'gaby@example.com',
      phoneWhatsApp: '+525511223344',
      contactPreference: 'whatsapp',
    },
    shippingDetails: {
      deliveryMethod: 'delivery',
      shippingAddress: 'Av. Insurgentes Sur 800',
    },
    items: [
      {
        title: 'Cake Topper Graduación Medicina',
        category: 'papeleria_creativa',
        quantity: 1,
        unitBasePrice: 18.00,
        customizationNotes: 'Dra. Daniela, colores azul marino y glitter plateado.',
      },
    ],
    referenceImages: [],
    status: 'en_produccion',
    complexity: 'baja',
    quotedPrice: 20.00,
    statusHistory: [],
    currency: 'USD',
    createdAt: '2026-08-28T10:00:00.000Z',
    updatedAt: '2026-08-28T10:00:00.000Z',
  },
];

const STATUS_COLUMNS: { key: OrderStatus; label: string; badgeColor: string }[] = [
  { key: 'solicitado', label: '1. Solicitados', badgeColor: 'bg-amber-100 text-amber-800' },
  { key: 'cotizado', label: '2. Cotizados', badgeColor: 'bg-blue-100 text-blue-800' },
  { key: 'pagado', label: '3. Pagados (QR)', badgeColor: 'bg-purple-100 text-purple-800' },
  { key: 'en_produccion', label: '4. En Producción', badgeColor: 'bg-rose-100 text-rose-800' },
  { key: 'entregado', label: '5. Entregados', badgeColor: 'bg-emerald-100 text-emerald-800' },
];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<'kanban' | 'new-product'>('kanban');
  const [orders, setOrders] = useState<OrderDocument[]>(INITIAL_ORDERS);
  
  // Estado para modal de evaluación y cotización
  const [evaluatingOrder, setEvaluatingOrder] = useState<OrderDocument | null>(null);
  const [quotedPriceInput, setQuotedPriceInput] = useState<number>(0);
  const [complexityInput, setComplexityInput] = useState<OrderComplexity>('media');
  const [deliveryDateInput, setDeliveryDateInput] = useState<string>('');
  const [evaluationNotesInput, setEvaluationNotesInput] = useState<string>('');

  // Estado para Modal de QR
  const [qrModalOrder, setQrModalOrder] = useState<OrderDocument | null>(null);

  // Estado del Formulario de Alta de Producto
  const [productTitle, setProductTitle] = useState('');
  const [productCategory, setProductCategory] = useState<ProductCategory>('flores_eternas');
  const [productPrice, setProductPrice] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [productCustomizable, setProductCustomizable] = useState(true);
  const [productionDays, setProductionDays] = useState('3');
  const [productImages, setProductImages] = useState<{ url: string; storagePath: string }[]>([]);
  const [productSavedAlert, setProductSavedAlert] = useState(false);

  // Ejecución de Cotización mediante orderStatus service
  const handleExecuteQuote = () => {
    if (!evaluatingOrder) return;

    try {
      const updated = quoteOrder(evaluatingOrder, {
        quotedPrice: quotedPriceInput,
        complexity: complexityInput,
        estimatedDeliveryDate: deliveryDateInput || new Date(Date.now() + 86400000 * 4).toISOString(),
        evaluationNotes: evaluationNotesInput,
        adminUid: 'admin_panel',
      });

      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setEvaluatingOrder(null);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Confirmar Pago
  const handleConfirmPayment = (order: OrderDocument) => {
    try {
      const updated = confirmPayment(order, { adminUid: 'admin_panel' });
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Iniciar Producción
  const handleStartProduction = (order: OrderDocument) => {
    try {
      const updated = startProduction(order, 'admin_panel');
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Marcar Entregado
  const handleMarkDelivered = (order: OrderDocument) => {
    try {
      const updated = markDelivered(order, 'admin_panel');
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Guardar nuevo producto
  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    setProductSavedAlert(true);
    setTimeout(() => {
      setProductSavedAlert(false);
      setProductTitle('');
      setProductPrice('');
      setProductDescription('');
      setProductImages([]);
      setActiveTab('kanban');
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-stone-100 text-stone-800">
      {/* Header Admin */}
      <header className="bg-stone-900 text-white border-b border-stone-800 px-6 py-4 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">⚙️</span>
          <div>
            <h1 className="font-serif text-lg font-bold">Mily Creaciones — Panel Administrativo</h1>
            <p className="text-[11px] text-stone-400">Control de Workflow, Cotizaciones & Enlaces de Pago</p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-3">
          <div className="bg-stone-800 p-1 rounded-xl flex gap-1 text-xs">
            <button
              onClick={() => setActiveTab('kanban')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                activeTab === 'kanban' ? 'bg-rose-500 text-white shadow' : 'text-stone-300 hover:text-white'
              }`}
            >
              📋 Pedidos Kanban ({orders.length})
            </button>
            <button
              onClick={() => setActiveTab('new-product')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                activeTab === 'new-product' ? 'bg-rose-500 text-white shadow' : 'text-stone-300 hover:text-white'
              }`}
            >
              ➕ Nuevo Producto
            </button>
          </div>

          <Link
            href="/"
            className="text-xs text-stone-400 hover:text-white px-3 py-1.5 rounded-lg border border-stone-700 transition-colors"
          >
            Ir a la Web Pública ↗
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="p-6 max-w-7xl mx-auto">
        {/* PESTAÑA 1: TABLERO KANBAN DE PEDIDOS */}
        {activeTab === 'kanban' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="font-serif text-2xl font-bold text-stone-900">
                Flujo de Producción & Checkout Social
              </h2>
              <span className="text-xs text-stone-500">
                Motor de Estados Activo • {orders.length} pedidos
              </span>
            </div>

            {/* Columnas Kanban */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {STATUS_COLUMNS.map((col) => {
                const columnOrders = orders.filter((o) => o.status === col.key);

                return (
                  <div key={col.key} className="bg-stone-200/70 p-3 rounded-2xl flex flex-col min-h-[520px]">
                    <div className="flex items-center justify-between pb-3 border-b border-stone-300/80 mb-3">
                      <span className="text-xs font-bold text-stone-700">{col.label}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-stone-800 shadow-sm">
                        {columnOrders.length}
                      </span>
                    </div>

                    <div className="space-y-3 flex-grow overflow-y-auto">
                      {columnOrders.map((order) => {
                        const whatsappLink = generateWhatsAppLink(order, { senderRole: 'admin' });

                        return (
                          <div
                            key={order.id}
                            className="bg-white p-3.5 rounded-xl border border-stone-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between text-xs space-y-2.5"
                          >
                            <div className="flex justify-between items-start">
                              <span className="font-mono font-bold text-rose-600">{order.orderNumber}</span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${col.badgeColor}`}>
                                {order.status}
                              </span>
                            </div>

                            <div className="font-medium text-stone-800">
                              {order.customerContact.fullName}
                            </div>

                            <div className="text-[11px] text-stone-500 line-clamp-2">
                              {order.items[0]?.title}
                            </div>

                            {order.items[0]?.customizationNotes && (
                              <div className="p-2 rounded bg-rose-50 text-[11px] text-rose-900 border border-rose-100">
                                <span className="font-bold block text-[10px]">Detalle:</span>
                                {order.items[0].customizationNotes}
                              </div>
                            )}

                            {order.quotedPrice && (
                              <div className="text-right font-bold text-stone-900 text-xs">
                                Cotizado: ${order.quotedPrice.toFixed(2)} {order.currency}
                              </div>
                            )}

                            {/* Enlace de WhatsApp Rápido */}
                            <a
                              href={whatsappLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold text-[11px] flex items-center justify-center gap-1.5 transition-colors border border-emerald-200"
                            >
                              <span>💬 Contactar WhatsApp</span>
                            </a>

                            {/* Botones de Transición según Máquina de Estados */}
                            <div className="pt-2 border-t border-stone-100 space-y-1.5">
                              {order.status === 'solicitado' && (
                                <button
                                  onClick={() => {
                                    setEvaluatingOrder(order);
                                    setQuotedPriceInput(order.items[0]?.unitBasePrice || 30);
                                  }}
                                  className="w-full py-1.5 rounded-lg bg-rose-500 text-white font-bold text-[11px] hover:bg-rose-600 shadow-sm"
                                >
                                  ⚡ Evaluar & Cotizar
                                </button>
                              )}

                              {order.status === 'cotizado' && (
                                <div className="space-y-1">
                                  <button
                                    onClick={() => setQrModalOrder(order)}
                                    className="w-full py-1.5 rounded-lg bg-stone-100 text-stone-700 hover:bg-stone-200 font-medium text-[11px] border border-stone-300"
                                  >
                                    🔍 Ver QR & Comprobante
                                  </button>
                                  <button
                                    onClick={() => handleConfirmPayment(order)}
                                    className="w-full py-1.5 rounded-lg bg-purple-600 text-white font-bold text-[11px] hover:bg-purple-700 shadow-sm"
                                  >
                                    ✓ Confirmar Pago Recibido
                                  </button>
                                </div>
                              )}

                              {order.status === 'pagado' && (
                                <button
                                  onClick={() => handleStartProduction(order)}
                                  className="w-full py-1.5 rounded-lg bg-blue-600 text-white font-bold text-[11px] hover:bg-blue-700 shadow-sm"
                                >
                                  ✂️ Pasar a Confección
                                </button>
                              )}

                              {order.status === 'en_produccion' && (
                                <button
                                  onClick={() => handleMarkDelivered(order)}
                                  className="w-full py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-700 shadow-sm"
                                >
                                  📦 Marcar Entregado ✓
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* PESTAÑA 2: ALTA DE NUEVOS PRODUCTOS */}
        {activeTab === 'new-product' && (
          <div className="max-w-2xl mx-auto bg-white p-8 rounded-3xl border border-stone-200 shadow-sm">
            <div className="border-b border-stone-100 pb-4 mb-6">
              <h2 className="font-serif text-2xl font-bold text-stone-900">
                Dar de Alta Nuevo Producto
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                Completa los datos para publicar la pieza en el catálogo visual.
              </p>
            </div>

            {productSavedAlert && (
              <div className="p-4 mb-6 rounded-2xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                ✓ Producto guardado exitosamente en el catálogo.
              </div>
            )}

            <form onSubmit={handleCreateProduct} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Título del Producto *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Ramo de Rosas Eternas Pastel"
                  value={productTitle}
                  onChange={(e) => setProductTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-rose-400 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Categoría *</label>
                  <select
                    value={productCategory}
                    onChange={(e) => setProductCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-rose-400 outline-none bg-white"
                  >
                    <option value="flores_eternas">Flores Eternas</option>
                    <option value="papeleria_creativa">Papelería Creativa</option>
                    <option value="papercraft">Papercraft 3D</option>
                    <option value="cajitas_cumpleanos">Cajitas de Cumpleaños</option>
                    <option value="tarjeteria_eventos">Tarjetería & Eventos</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Precio Base ($ USD) *</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    placeholder="35.00"
                    value={productPrice}
                    onChange={(e) => setProductPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-rose-400 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Descripción detallada</label>
                <textarea
                  rows={3}
                  placeholder="Materiales, dimensiones, cuidados y detalles del acabado..."
                  value={productDescription}
                  onChange={(e) => setProductDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-rose-400 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Días de Fabricación</label>
                  <input
                    type="number"
                    value={productionDays}
                    onChange={(e) => setProductionDays(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-rose-400 outline-none"
                  />
                </div>

                <div className="pt-4">
                  <label className="inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={productCustomizable}
                      onChange={(e) => setProductCustomizable(e.target.checked)}
                      className="accent-rose-500 w-4 h-4 rounded"
                    />
                    <span className="ml-2 font-semibold text-stone-700">Admite personalización</span>
                  </label>
                </div>
              </div>

              {/* Subida de Fotos de Catálogo */}
              <div className="pt-2">
                <ImageUploader
                  maxFiles={4}
                  onImagesChange={setProductImages}
                  label="Fotografías del Producto (Catálogo)"
                  helperText="Formatos recomendados: WebP o JPG en alta calidad."
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-rose-500 text-white font-bold text-sm hover:bg-rose-600 transition-all shadow-md mt-4"
              >
                Guardar y Publicar en Catálogo
              </button>
            </form>
          </div>
        )}

        {/* MODAL DE EVALUACIÓN Y COTIZACIÓN RÁPIDA (SOLICITADO -> COTIZADO) */}
        {evaluatingOrder && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 text-xs animate-fadeIn">
              <div className="flex justify-between items-center border-b pb-3">
                <h3 className="font-serif text-lg font-bold text-stone-900">
                  Evaluar Complejidad: {evaluatingOrder.orderNumber}
                </h3>
                <button
                  onClick={() => setEvaluatingOrder(null)}
                  className="text-stone-400 hover:text-stone-600 text-sm"
                >
                  ✕
                </button>
              </div>

              <div className="p-3 bg-stone-50 rounded-xl space-y-1">
                <p><strong>Cliente:</strong> {evaluatingOrder.customerContact.fullName}</p>
                <p><strong>Detalle:</strong> {evaluatingOrder.items[0]?.customizationNotes || 'Sin notas'}</p>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Nivel de Complejidad</label>
                <select
                  value={complexityInput}
                  onChange={(e) => setComplexityInput(e.target.value as OrderComplexity)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
                >
                  <option value="baja">Baja (Diseño estándar)</option>
                  <option value="media">Media (Personalización moderada)</option>
                  <option value="alta">Alta (Materiales especiales / Urgente)</option>
                  <option value="muy_alta">Muy Alta (Escultura / Trabajo minucioso)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Precio Final Cotizado ($ USD) *</label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={quotedPriceInput}
                  onChange={(e) => setQuotedPriceInput(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Fecha Estimada de Entrega</label>
                <input
                  type="date"
                  value={deliveryDateInput}
                  onChange={(e) => setDeliveryDateInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Notas Internas de Evaluación</label>
                <input
                  type="text"
                  placeholder="Ej: Requiere 3 días de secado..."
                  value={evaluationNotesInput}
                  onChange={(e) => setEvaluationNotesInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setEvaluatingOrder(null)}
                  className="w-1/2 py-2.5 rounded-xl border border-stone-200 font-semibold text-stone-600 hover:bg-stone-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleExecuteQuote}
                  className="w-1/2 py-2.5 rounded-xl bg-rose-500 text-white font-bold hover:bg-rose-600 shadow"
                >
                  ✓ Cotizar & Generar WhatsApp
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL DE QR DE PAGO */}
        {qrModalOrder && (
          <PaymentQRModal
            order={qrModalOrder}
            isOpen={true}
            onClose={() => setQrModalOrder(null)}
            onPaymentReported={() => {
              handleConfirmPayment(qrModalOrder);
              setQrModalOrder(null);
            }}
          />
        )}
      </main>
    </div>
  );
}
