import { 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  query, 
  orderBy, 
  onSnapshot 
} from 'firebase/firestore';
import { db } from './firebase';
import { OrderDocument } from '@/types';

const ORDERS_COLLECTION = 'orders';
const LOCAL_ORDERS_KEY = 'mily_local_customer_orders';

// Pedidos mock iniciales para que el tablero no se vea vacío si no hay órdenes
export const INITIAL_ORDERS: OrderDocument[] = [
  {
    id: 'ord_001',
    orderNumber: 'ORD-2026-1042',
    customerContact: {
      fullName: 'Valeria Morales',
      email: 'valeria@example.com',
      phoneWhatsApp: '+51944332211',
      contactPreference: 'whatsapp',
    },
    shippingDetails: {
      deliveryMethod: 'delivery',
      shippingAddress: 'Calle Nogales 12, Miraflores',
      deliveryCity: 'Lima',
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
      phoneWhatsApp: '+51999887766',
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
      phoneWhatsApp: '+51966778899',
      contactPreference: 'whatsapp',
    },
    shippingDetails: {
      deliveryMethod: 'delivery',
      shippingAddress: 'Av. Larco 450',
      deliveryCity: 'Lima',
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

/**
 * Guarda pedidos en localStorage como respaldo offline.
 */
function saveLocalOrder(order: OrderDocument): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    const list: OrderDocument[] = raw ? JSON.parse(raw) : [];
    const index = list.findIndex((o) => o.id === order.id);
    if (index >= 0) {
      list[index] = order;
    } else {
      list.unshift(order);
    }
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(list));
  } catch (e) {
    console.error('Error guardando pedido local:', e);
  }
}

/**
 * Obtiene pedidos del almacenamiento local.
 */
function getLocalOrders(): OrderDocument[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Crea y guarda un nuevo pedido en Firestore y localmente.
 */
export async function createOrder(
  orderData: Omit<OrderDocument, 'id' | 'createdAt' | 'updatedAt'>
): Promise<OrderDocument> {
  const orderRef = doc(collection(db, ORDERS_COLLECTION));
  const newId = orderRef.id;

  const now = new Date().toISOString();
  const newOrder: OrderDocument = {
    ...orderData,
    id: newId,
    createdAt: now,
    updatedAt: now,
  };

  // Guardar en almacenamiento local inmediatamente
  saveLocalOrder(newOrder);

  // Guardar en Firestore
  try {
    await setDoc(orderRef, newOrder);
  } catch (err) {
    console.warn('Error guardando pedido en Firestore (guardado en caché local):', err);
  }

  return newOrder;
}

/**
 * Actualiza el estado o cotización de un pedido en Firestore y localmente.
 */
export async function saveOrderState(order: OrderDocument): Promise<void> {
  saveLocalOrder(order);
  try {
    const orderRef = doc(db, ORDERS_COLLECTION, order.id);
    await setDoc(orderRef, order, { merge: true });
  } catch (err) {
    console.warn('Error actualizando pedido en Firestore:', err);
  }
}

/**
 * Escucha pedidos en tiempo real para el tablero Kanban administrativo.
 */
export function subscribeToOrders(
  callback: (orders: OrderDocument[]) => void
): () => void {
  const localOrders = getLocalOrders();

  try {
    const q = query(collection(db, ORDERS_COLLECTION), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const firestoreOrders: OrderDocument[] = [];
        snapshot.forEach((docSnap) => {
          firestoreOrders.push(docSnap.data() as OrderDocument);
        });

        // Combinar Firestore, locales y los iniciales sin duplicar IDs
        const map = new Map<string, OrderDocument>();
        
        // 1. Prioridad: Firestore
        firestoreOrders.forEach((o) => map.set(o.id, o));
        
        // 2. Prioridad: Local storage reciente
        localOrders.forEach((o) => {
          if (!map.has(o.id)) map.set(o.id, o);
        });

        // 3. Prioridad: Initial mock orders
        INITIAL_ORDERS.forEach((o) => {
          if (!map.has(o.id)) map.set(o.id, o);
        });

        const combined = Array.from(map.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

        callback(combined);
      },
      (error) => {
        console.warn('Error en suscripción de pedidos Firestore, usando locales:', error);
        callback([...localOrders, ...INITIAL_ORDERS]);
      }
    );
  } catch (err) {
    console.warn('Fallback en suscripción de pedidos:', err);
    callback([...localOrders, ...INITIAL_ORDERS]);
    return () => {};
  }
}
