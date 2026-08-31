'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ProductCategory, 
  OrderStatus, 
  OrderComplexity, 
  OrderDocument,
  ProductDocument,
  ImageMetadata 
} from '@/types';
import { ImageUploader } from '@/components/ImageUploader';
import { PaymentQRModal } from '@/components/PaymentQRModal';
import { AdminAuthGuard } from '@/components/AdminAuthGuard';
import { useAuth } from '@/contexts/AuthContext';
import { 
  createProduct, 
  updateProduct,
  uploadProductImage, 
  subscribeToProducts, 
  deleteProduct 
} from '@/services/productService';
import { 
  quoteOrder, 
  confirmPayment, 
  startProduction, 
  markDelivered 
} from '@/services/orderStatus';
import { generateWhatsAppLink } from '@/utils/whatsapp';

// Mock inicial de pedidos para el tablero Kanban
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
    orderNumber: 'ORD-2026-1043',
    customerContact: {
      fullName: 'Carlos Mendoza',
      email: 'carlos.m@example.com',
      phoneWhatsApp: '+525599887766',
      contactPreference: 'whatsapp',
    },
    shippingDetails: {
      deliveryMethod: 'pickup',
    },
    items: [
      {
        title: 'Escultura Papercraft Casco Samurai 3D',
        category: 'papercraft',
        quantity: 1,
        unitBasePrice: 35.00,
        customizationNotes: 'Color negro mate con acentos en rojo carmesí.',
      },
    ],
    referenceImages: [],
    status: 'cotizado',
    quotedPrice: 38.00,
    complexity: 'alta',
    estimatedDeliveryDate: '2026-09-05',
    statusHistory: [],
    currency: 'USD',
    createdAt: '2026-08-29T14:30:00.000Z',
    updatedAt: '2026-08-30T09:15:00.000Z',
  },
  {
    id: 'ord_003',
    orderNumber: 'ORD-2026-1044',
    customerContact: {
      fullName: 'Mariana Silva',
      email: 'mariana.silva@example.com',
      phoneWhatsApp: '+525566778899',
      contactPreference: 'whatsapp',
    },
    shippingDetails: {
      deliveryMethod: 'delivery',
      shippingAddress: 'Av. Insurgentes Sur 1450',
      deliveryCity: 'CDMX',
    },
    items: [
      {
        title: 'Ramo 24 Rosas Eternas Rosa Pastel & Perlas',
        category: 'flores_eternas',
        quantity: 1,
        unitBasePrice: 55.00,
        customizationNotes: 'Dedicatoria impresa en tarjeta especial de cumpleaños.',
      },
    ],
    referenceImages: [],
    status: 'pagado',
    quotedPrice: 55.00,
    complexity: 'media',
    statusHistory: [],
    currency: 'USD',
    createdAt: '2026-08-28T18:00:00.000Z',
    updatedAt: '2026-08-30T11:00:00.000Z',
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
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<'kanban' | 'new-product' | 'products-list'>('kanban');
  const [orders, setOrders] = useState<OrderDocument[]>(INITIAL_ORDERS);
  const [liveProducts, setLiveProducts] = useState<ProductDocument[]>([]);
  
  // Modal de evaluación y cotización
  const [evaluatingOrder, setEvaluatingOrder] = useState<OrderDocument | null>(null);
  const [quotedPriceInput, setQuotedPriceInput] = useState<number>(0);
  const [complexityInput, setComplexityInput] = useState<OrderComplexity>('media');
  const [deliveryDateInput, setDeliveryDateInput] = useState<string>('');
  const [evaluationNotesInput, setEvaluationNotesInput] = useState<string>('');

  // Modal de QR
  const [qrModalOrder, setQrModalOrder] = useState<OrderDocument | null>(null);

  // Formulario de Alta de Producto
  const [productTitle, setProductTitle] = useState('');
  const [productCategory, setProductCategory] = useState<ProductCategory>('flores_eternas');
  const [productPrice, setProductPrice] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [productCustomizable, setProductCustomizable] = useState(true);
  const [productionDays, setProductionDays] = useState('3');
  const [productRawFiles, setProductRawFiles] = useState<File[]>([]);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [productSavedAlert, setProductSavedAlert] = useState(false);
  const [productErrorAlert, setProductErrorAlert] = useState<string | null>(null);

  // Estado para Modal de EDICIÓN de Producto
  const [editingProduct, setEditingProduct] = useState<ProductDocument | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<ProductCategory>('flores_eternas');
  const [editPrice, setEditPrice] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCustomizable, setEditCustomizable] = useState(true);
  const [editProductionDays, setEditProductionDays] = useState('3');
  const [editRawFiles, setEditRawFiles] = useState<File[]>([]);
  const [isUpdatingProduct, setIsUpdatingProduct] = useState(false);
  const [editErrorAlert, setEditErrorAlert] = useState<string | null>(null);

  // Cargar productos en tiempo real
  useEffect(() => {
    const unsubscribe = subscribeToProducts((prods) => {
      setLiveProducts(prods);
    });
    return () => unsubscribe();
  }, []);

  // Abrir modal de edición con datos precargados
  const handleOpenEditModal = (prod: ProductDocument) => {
    setEditingProduct(prod);
    setEditTitle(prod.title);
    setEditCategory(prod.category);
    setEditPrice(prod.basePrice.toString());
    setEditDescription(prod.description);
    setEditCustomizable(prod.isCustomizable);
    setEditProductionDays(prod.estimatedProductionDays?.toString() || '3');
    setEditRawFiles([]);
    setEditErrorAlert(null);
  };

  // Guardar Cambios de Edición de Producto
  const handleSaveEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    setIsUpdatingProduct(true);
    setEditErrorAlert(null);

    try {
      let updatedImages: ImageMetadata[] = [...(editingProduct.images || [])];

      // Si se seleccionaron nuevas imágenes, procesarlas
      if (editRawFiles.length > 0) {
        for (const file of editRawFiles) {
          const meta = await uploadProductImage(file, editingProduct.slug);
          updatedImages.unshift(meta);
        }
      }

      const featuredImg: ImageMetadata = updatedImages[0] || editingProduct.featuredImage || {
        url: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?w=800&q=80',
        storagePath: 'products/defaults/default.jpg',
        altText: editTitle,
      };

      const updatedPayload: Partial<ProductDocument> = {
        title: editTitle.trim(),
        category: editCategory,
        basePrice: parseFloat(editPrice) || 0,
        description: editDescription.trim(),
        isCustomizable: editCustomizable,
        estimatedProductionDays: parseInt(editProductionDays, 10) || 3,
        images: updatedImages,
        featuredImage: featuredImg,
      };

      await updateProduct(editingProduct.id, updatedPayload);

      // Actualizar estado local inmediatamente
      setLiveProducts((prev) =>
        prev.map((p) => (p.id === editingProduct.id ? { ...p, ...updatedPayload } : p))
      );

      setEditingProduct(null);
    } catch (error: any) {
      console.error('Error actualizando producto:', error);
      setEditErrorAlert(error.message || 'Error al guardar los cambios del producto.');
    } finally {
      setIsUpdatingProduct(false);
    }
  };

  // Ejecución de Cotización
  const handleExecuteQuote = () => {
    if (!evaluatingOrder) return;

    try {
      const updated = quoteOrder(evaluatingOrder, {
        quotedPrice: quotedPriceInput,
        complexity: complexityInput,
        estimatedDeliveryDate: deliveryDateInput || new Date(Date.now() + 86400000 * 4).toISOString(),
        evaluationNotes: evaluationNotesInput,
        adminUid: user?.email || 'admin_panel',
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
      const updated = confirmPayment(order, { adminUid: user?.email || 'admin_panel' });
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Iniciar Producción
  const handleStartProduction = (order: OrderDocument) => {
    try {
      const updated = startProduction(order, user?.email || 'admin_panel');
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Marcar Entregado
  const handleMarkDelivered = (order: OrderDocument) => {
    try {
      const updated = markDelivered(order, user?.email || 'admin_panel');
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Guardar nuevo producto
  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProductErrorAlert(null);
    setIsSavingProduct(true);

    try {
      const slug = productTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '') || `prod-${Date.now()}`;

      // Subir imágenes seleccionadas tras compresión
      const uploadedImages: ImageMetadata[] = [];
      for (const file of productRawFiles) {
        const meta = await uploadProductImage(file, slug);
        uploadedImages.push(meta);
      }

      const defaultImage: ImageMetadata = uploadedImages[0] || {
        url: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?w=800&q=80',
        storagePath: 'products/defaults/default.jpg',
        altText: productTitle,
      };

      await createProduct({
        title: productTitle.trim(),
        slug: slug,
        description: productDescription.trim(),
        basePrice: parseFloat(productPrice) || 0,
        currency: 'USD',
        category: productCategory,
        tags: [productCategory, 'artesanal', 'personalizado'],
        status: 'published',
        images: uploadedImages,
        featuredImage: defaultImage,
        isCustomizable: productCustomizable,
        estimatedProductionDays: parseInt(productionDays, 10) || 3,
      });

      setProductSavedAlert(true);
      setProductTitle('');
      setProductPrice('');
      setProductDescription('');
      setProductRawFiles([]);

      setTimeout(() => {
        setProductSavedAlert(false);
        setActiveTab('products-list');
      }, 1500);
    } catch (error: any) {
      console.error('Error guardando producto:', error);
      setProductErrorAlert(error.message || 'Error al subir imágenes o guardar producto.');
    } finally {
      setIsSavingProduct(false);
    }
  };

  // Eliminar producto
  const handleDeleteProduct = async (productId: string, title: string) => {
    if (confirm(`¿Estás seguro de eliminar el producto "${title}" del catálogo?`)) {
      setLiveProducts((prev) => prev.filter((p) => p.id !== productId));
      try {
        await deleteProduct(productId);
      } catch (err: any) {
        alert('Error al eliminar producto: ' + err.message);
      }
    }
  };

  return (
    <AdminAuthGuard>
      <div className="min-h-screen bg-stone-100 text-stone-800">
        {/* Header Admin */}
        <header className="bg-stone-900 text-white border-b border-stone-800 px-6 py-4 flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-white/90 p-0.5 shadow-sm border border-rose-400/50 flex items-center justify-center">
              <img src="/logo.png" alt="Mily Vall" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="font-serif text-lg font-bold">Mily Vall — Panel de Administración</h1>
              <p className="text-[11px] text-stone-400">
                Sesión activa: <span className="text-rose-400 font-semibold">{user?.email}</span>
              </p>
            </div>
          </div>

          {/* Tab Switcher & Controles */}
          <div className="flex items-center flex-wrap gap-3">
            <div className="bg-stone-800 p-1 rounded-xl flex gap-1 text-xs">
              <button
                onClick={() => setActiveTab('kanban')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  activeTab === 'kanban' ? 'bg-rose-500 text-white shadow' : 'text-stone-300 hover:text-white'
                }`}
              >
                📋 Pedidos ({orders.length})
              </button>
              <button
                onClick={() => setActiveTab('products-list')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  activeTab === 'products-list' ? 'bg-rose-500 text-white shadow' : 'text-stone-300 hover:text-white'
                }`}
              >
                📦 Catálogo ({liveProducts.length})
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
              target="_blank"
              className="text-xs text-stone-400 hover:text-white px-3 py-1.5 rounded-lg border border-stone-700 transition-colors"
            >
              Ver Tienda ↗
            </Link>

            <button
              onClick={() => signOut()}
              className="text-xs bg-red-950/80 hover:bg-red-900 text-red-200 border border-red-800/60 px-3 py-1.5 rounded-lg transition-colors font-medium"
            >
              Cerrar Sesión
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
          
          {/* TAB 1: KANBAN BOARD */}
          {activeTab === 'kanban' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-stone-900">Tablero de Producción</h2>
                  <p className="text-xs text-stone-500">Supervisa las etapas desde la solicitud hasta la entrega física.</p>
                </div>
              </div>

              {/* Columnas Kanban */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                {STATUS_COLUMNS.map((col) => {
                  const columnOrders = orders.filter((o) => o.status === col.key);

                  return (
                    <div key={col.key} className="bg-stone-200/60 rounded-2xl p-3 flex flex-col min-h-[500px]">
                      <div className="flex justify-between items-center mb-3 px-1">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${col.badgeColor}`}>
                          {col.label}
                        </span>
                        <span className="text-xs font-semibold text-stone-500">
                          {columnOrders.length}
                        </span>
                      </div>

                      <div className="space-y-3 flex-1 overflow-y-auto">
                        {columnOrders.map((order) => {
                          const primaryItem = order.items[0];

                          return (
                            <div
                              key={order.id}
                              className="bg-white rounded-xl p-4 shadow-sm border border-stone-200/80 space-y-3 hover:shadow-md transition-shadow text-xs"
                            >
                              <div className="flex justify-between items-start">
                                <span className="font-mono font-bold text-stone-900">{order.orderNumber}</span>
                                <span className="text-[10px] text-stone-400">
                                  {new Date(order.createdAt).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' })}
                                </span>
                              </div>

                              <div>
                                <h4 className="font-semibold text-stone-800 line-clamp-1">{primaryItem?.title}</h4>
                                <p className="text-[11px] text-stone-500">{order.customerContact.fullName}</p>
                              </div>

                              {primaryItem?.customizationNotes && (
                                <div className="p-2 bg-rose-50/50 rounded-lg text-[11px] text-stone-600 border border-rose-100/50">
                                  <p className="line-clamp-2">💬 &quot;{primaryItem.customizationNotes}&quot;</p>
                                </div>
                              )}

                              {order.quotedPrice && (
                                <div className="flex justify-between items-center text-stone-700 font-semibold pt-1 border-t border-stone-100">
                                  <span>Cotizado:</span>
                                  <span className="text-rose-600">${order.quotedPrice.toFixed(2)} USD</span>
                                </div>
                              )}

                              {/* Acciones por etapa */}
                              <div className="pt-2 border-t border-stone-100 flex flex-col gap-1.5">
                                {order.status === 'solicitado' && (
                                  <button
                                    onClick={() => {
                                      setEvaluatingOrder(order);
                                      setQuotedPriceInput(primaryItem?.unitBasePrice || 25);
                                    }}
                                    className="w-full py-1.5 rounded-lg bg-amber-500 text-white font-semibold hover:bg-amber-600 transition-colors"
                                  >
                                    ⚡ Evaluar & Cotizar
                                  </button>
                                )}

                                {order.status === 'cotizado' && (
                                  <>
                                    <button
                                      onClick={() => setQrModalOrder(order)}
                                      className="w-full py-1.5 rounded-lg bg-purple-600 text-white font-semibold hover:bg-purple-700 transition-colors"
                                    >
                                      📱 Enviar / Ver QR Pago
                                    </button>
                                    <button
                                      onClick={() => handleConfirmPayment(order)}
                                      className="w-full py-1 rounded-lg bg-stone-100 text-stone-700 hover:bg-stone-200 transition-colors text-[11px]"
                                    >
                                      ✓ Validar Pago Manual
                                    </button>
                                  </>
                                )}

                                {order.status === 'pagado' && (
                                  <button
                                    onClick={() => handleStartProduction(order)}
                                    className="w-full py-1.5 rounded-lg bg-rose-500 text-white font-semibold hover:bg-rose-600 transition-colors"
                                  >
                                    ✂️ Iniciar Producción
                                  </button>
                                )}

                                {order.status === 'en_produccion' && (
                                  <button
                                    onClick={() => handleMarkDelivered(order)}
                                    className="w-full py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition-colors"
                                  >
                                    📦 Marcar Entregado
                                  </button>
                                )}

                                {order.status === 'entregado' && (
                                  <span className="text-center text-emerald-600 font-semibold text-[11px] py-1">
                                    ✨ Pedido Completado
                                  </span>
                                )}

                                {order.customerContact.phoneWhatsApp && (
                                  <a
                                    href={generateWhatsAppLink(order)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="w-full py-1 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 text-center text-[10px] font-medium"
                                  >
                                    💬 WhatsApp Directo
                                  </a>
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

          {/* TAB 2: GESTIÓN DE CATÁLOGO PUBLICADO */}
          {activeTab === 'products-list' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-stone-900">Catálogo de Productos</h2>
                  <p className="text-xs text-stone-500">Administra, edita o elimina los productos de tu tienda.</p>
                </div>
                <button
                  onClick={() => setActiveTab('new-product')}
                  className="px-4 py-2 rounded-xl bg-rose-500 text-white font-semibold text-xs hover:bg-rose-600 shadow transition-all"
                >
                  ➕ Subir Nuevo Producto
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {liveProducts.map((prod) => (
                  <div 
                    key={prod.id} 
                    className="bg-white rounded-2xl overflow-hidden border border-stone-200 shadow-sm flex flex-col justify-between group hover:shadow-md transition-shadow"
                  >
                    <div className="relative aspect-square overflow-hidden bg-stone-100">
                      <img
                        src={prod.featuredImage?.url || prod.images?.[0]?.url || 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?w=800&q=80'}
                        alt={prod.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/60 text-white backdrop-blur-sm">
                        {prod.category}
                      </span>
                    </div>

                    <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-semibold text-stone-800 text-sm line-clamp-1">{prod.title}</h3>
                        <p className="text-xs text-stone-500 line-clamp-2 mt-1">{prod.description}</p>
                      </div>

                      <div className="pt-3 border-t border-stone-100 flex justify-between items-center gap-2">
                        <span className="text-sm font-bold text-rose-600">${prod.basePrice.toFixed(2)} USD</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleOpenEditModal(prod)}
                            className="px-2.5 py-1 text-xs text-stone-700 hover:bg-stone-100 rounded-lg border border-stone-200 font-medium transition-colors"
                          >
                            ✏️ Editar
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(prod.id, prod.title)}
                            className="px-2.5 py-1 text-xs text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition-colors"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: FORMULARIO DE ALTA DE PRODUCTO */}
          {activeTab === 'new-product' && (
            <div className="max-w-2xl mx-auto bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200">
              <div className="mb-6">
                <h2 className="font-serif text-2xl font-bold text-stone-900">Publicar Nuevo Producto</h2>
                <p className="text-xs text-stone-500">
                  Las fotos se optimizarán y guardarán en la nube de forma instantánea.
                </p>
              </div>

              {productSavedAlert && (
                <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <span>✅</span> ¡Producto y fotos publicados con éxito en el catálogo!
                </div>
              )}

              {productErrorAlert && (
                <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                  <span>⚠️</span> {productErrorAlert}
                </div>
              )}

              <form onSubmit={handleCreateProduct} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Título del Producto *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Ramo 24 Rosas Eternas Rosa Pastel"
                    value={productTitle}
                    onChange={(e) => setProductTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Categoría *</label>
                    <select
                      value={productCategory}
                      onChange={(e) => setProductCategory(e.target.value as ProductCategory)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-rose-400"
                    >
                      <option value="flores_eternas">Flores Eternas</option>
                      <option value="papercraft">Papercraft 3D</option>
                      <option value="cajitas_cumpleanos">Cajitas de Cumpleaños</option>
                      <option value="papeleria_creativa">Papelería Creativa</option>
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
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Descripción del Producto *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Detalla los materiales, dimensiones, opciones de color y características..."
                    value={productDescription}
                    onChange={(e) => setProductDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Días de Producción Estimados</label>
                    <input
                      type="number"
                      min="1"
                      value={productionDays}
                      onChange={(e) => setProductionDays(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
                    />
                  </div>

                  <div className="flex items-center pt-5">
                    <label className="inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={productCustomizable}
                        onChange={(e) => setProductCustomizable(e.target.checked)}
                        className="accent-rose-500 w-4 h-4 rounded"
                      />
                      <span className="ml-2 font-semibold text-stone-700">Admite personalización por cliente</span>
                    </label>
                  </div>
                </div>

                {/* Subida de Fotos Reales */}
                <div className="pt-2">
                  <ImageUploader
                    maxFiles={4}
                    onFilesChange={setProductRawFiles}
                    label="Fotografías del Producto"
                    helperText="Selecciona hasta 4 fotos en JPG, PNG o WebP."
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSavingProduct}
                  className="w-full py-3.5 rounded-xl bg-rose-500 text-white font-bold text-sm hover:bg-rose-600 transition-all shadow-md mt-4 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSavingProduct ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Comprimiendo y guardando producto...
                    </>
                  ) : (
                    'Guardar y Publicar en Catálogo'
                  )}
                </button>
              </form>
            </div>
          )}

          {/* MODAL DE EDICIÓN DE PRODUCTO */}
          {editingProduct && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 text-xs animate-fadeIn max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center border-b pb-3">
                  <h3 className="font-serif text-lg font-bold text-stone-900">
                    Editar Producto: {editingProduct.title}
                  </h3>
                  <button
                    onClick={() => setEditingProduct(null)}
                    className="text-stone-400 hover:text-stone-600 text-sm"
                  >
                    ✕
                  </button>
                </div>

                {editErrorAlert && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                    ⚠️ {editErrorAlert}
                  </div>
                )}

                <form onSubmit={handleSaveEditProduct} className="space-y-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Título</label>
                    <input
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-stone-700 mb-1">Categoría</label>
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as ProductCategory)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
                      >
                        <option value="flores_eternas">Flores Eternas</option>
                        <option value="papercraft">Papercraft 3D</option>
                        <option value="cajitas_cumpleanos">Cajitas de Cumpleaños</option>
                        <option value="papeleria_creativa">Papelería Creativa</option>
                        <option value="tarjeteria_eventos">Tarjetería & Eventos</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-stone-700 mb-1">Precio ($ USD)</label>
                      <input
                        type="number"
                        step="0.5"
                        required
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Descripción</label>
                    <textarea
                      rows={3}
                      required
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 items-center">
                    <div>
                      <label className="block font-semibold text-stone-700 mb-1">Días de Producción</label>
                      <input
                        type="number"
                        min="1"
                        value={editProductionDays}
                        onChange={(e) => setEditProductionDays(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200"
                      />
                    </div>

                    <div className="pt-4">
                      <label className="inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editCustomizable}
                          onChange={(e) => setEditCustomizable(e.target.checked)}
                          className="accent-rose-500 w-4 h-4 rounded"
                        />
                        <span className="ml-2 font-semibold text-stone-700">Personalizable</span>
                      </label>
                    </div>
                  </div>

                  {/* Subir nuevas fotos opcionales */}
                  <div className="pt-2">
                    <ImageUploader
                      maxFiles={3}
                      onFilesChange={setEditRawFiles}
                      label="Añadir / Reemplazar Fotos (Opcional)"
                      helperText="Selecciona fotos para añadir o actualizar la portada."
                    />
                  </div>

                  <div className="flex gap-2 pt-3 border-t border-stone-100">
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="w-1/2 py-2.5 rounded-xl border border-stone-200 font-semibold text-stone-600 hover:bg-stone-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isUpdatingProduct}
                      className="w-1/2 py-2.5 rounded-xl bg-rose-500 text-white font-bold hover:bg-rose-600 shadow disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isUpdatingProduct ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Guardando...
                        </>
                      ) : (
                        '✓ Guardar Cambios'
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* MODAL DE EVALUACIÓN Y COTIZACIÓN RÁPIDA */}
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
    </AdminAuthGuard>
  );
}
