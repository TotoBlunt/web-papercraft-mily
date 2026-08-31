import { 
  OrderDocument, 
  OrderStatus, 
  OrderComplexity, 
  OrderStatusHistory 
} from '@/types';
import { generateWhatsAppLink, generatePaymentReminderWhatsAppLink } from '@/utils/whatsapp';

/**
 * Matriz de transiciones válidas para la Máquina de Estados de Pedidos.
 */
export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  solicitado: ['cotizado', 'cancelado'],
  cotizado: ['pagado', 'solicitado', 'cancelado'],
  pagado: ['en_produccion', 'cancelado'],
  en_produccion: ['entregado', 'cancelado'],
  entregado: [],
  cancelado: [],
};

export interface QuoteOrderPayload {
  quotedPrice: number;
  complexity: OrderComplexity;
  estimatedDeliveryDate: string; // ISO string o formato YYYY-MM-DD
  evaluationNotes?: string;
  adminUid?: string;
}

export interface ConfirmPaymentPayload {
  paymentProofUrl?: string;
  paymentMethod?: 'qr_transfer' | 'cash_on_delivery';
  adminUid?: string;
  notes?: string;
}

/**
 * Verifica si una transición entre dos estados es válida según la máquina de estados.
 */
export function canTransitionTo(currentStatus: OrderStatus, nextStatus: OrderStatus): boolean {
  const allowed = ALLOWED_TRANSITIONS[currentStatus];
  return allowed ? allowed.includes(nextStatus) : false;
}

/**
 * Crea una entrada de auditoría para el historial de estados.
 */
function createHistoryEntry(
  status: OrderStatus,
  changedBy: string = 'admin',
  notes?: string
): OrderStatusHistory {
  return {
    status,
    changedAt: new Date().toISOString(),
    changedBy,
    notes,
  };
}

/**
 * Transición: SOLICITADO -> COTIZADO
 * Inyecta el precio final evaluado, nivel de complejidad y fecha estimada de entrega.
 * Genera automáticamente el Deep Link de WhatsApp para notificar al cliente.
 */
export function quoteOrder(
  order: OrderDocument,
  payload: QuoteOrderPayload
): OrderDocument {
  if (!canTransitionTo(order.status, 'cotizado')) {
    throw new Error(`Transición inválida: No se puede cotizar un pedido con estado "${order.status}".`);
  }

  if (payload.quotedPrice <= 0) {
    throw new Error('El precio cotizado debe ser mayor a 0.');
  }

  const updatedHistory = [
    ...(order.statusHistory || []),
    createHistoryEntry(
      'cotizado',
      payload.adminUid || 'admin',
      payload.evaluationNotes || `Cotizado con complejidad ${payload.complexity} a $${payload.quotedPrice}`
    ),
  ];

  const updatedOrder: OrderDocument = {
    ...order,
    status: 'cotizado',
    quotedPrice: payload.quotedPrice,
    complexity: payload.complexity,
    estimatedDeliveryDate: payload.estimatedDeliveryDate,
    evaluationNotes: payload.evaluationNotes,
    statusHistory: updatedHistory,
    updatedAt: new Date().toISOString(),
  };

  // Generar enlaces sociales pre-calculados
  updatedOrder.socialTracking = {
    whatsappChatUrl: generateWhatsAppLink(updatedOrder, { senderRole: 'admin' }),
  };

  return updatedOrder;
}

/**
 * Transición: COTIZADO -> PAGADO
 * Registra la verificación del pago (QR o transferencia) para habilitar el pase a producción.
 */
export function confirmPayment(
  order: OrderDocument,
  payload: ConfirmPaymentPayload = {}
): OrderDocument {
  if (!canTransitionTo(order.status, 'pagado')) {
    throw new Error(`Transición inválida: No se puede marcar como pagado un pedido con estado "${order.status}".`);
  }

  const updatedHistory = [
    ...(order.statusHistory || []),
    createHistoryEntry(
      'pagado',
      payload.adminUid || 'admin',
      payload.notes || 'Comprobante de pago verificado por administración'
    ),
  ];

  return {
    ...order,
    status: 'pagado',
    paymentDetails: {
      paymentMethod: payload.paymentMethod || 'qr_transfer',
      paymentProofUrl: payload.paymentProofUrl || order.paymentDetails?.paymentProofUrl,
      paidAt: new Date().toISOString(),
      isVerifiedByAdmin: true,
    },
    statusHistory: updatedHistory,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Transición: PAGADO -> EN_PRODUCCIÓN
 * Notifica que el taller de manualidades / flores inició la confección de las piezas.
 */
export function startProduction(
  order: OrderDocument,
  adminUid: string = 'admin'
): OrderDocument {
  if (!canTransitionTo(order.status, 'en_produccion')) {
    throw new Error(`Transición inválida: No se puede iniciar producción con estado "${order.status}".`);
  }

  const updatedHistory = [
    ...(order.statusHistory || []),
    createHistoryEntry('en_produccion', adminUid, 'Inicio de confección en taller'),
  ];

  return {
    ...order,
    status: 'en_produccion',
    statusHistory: updatedHistory,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Transición: EN_PRODUCCIÓN -> ENTREGADO
 * Concluye el ciclo de vida del pedido.
 */
export function markDelivered(
  order: OrderDocument,
  adminUid: string = 'admin',
  deliveryNotes?: string
): OrderDocument {
  if (!canTransitionTo(order.status, 'entregado')) {
    throw new Error(`Transición inválida: No se puede entregar un pedido con estado "${order.status}".`);
  }

  const updatedHistory = [
    ...(order.statusHistory || []),
    createHistoryEntry('entregado', adminUid, deliveryNotes || 'Pedido entregado al cliente / despachado'),
  ];

  return {
    ...order,
    status: 'entregado',
    statusHistory: updatedHistory,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Transición a CANCELADO
 */
export function cancelOrder(
  order: OrderDocument,
  reason: string,
  adminUid: string = 'admin'
): OrderDocument {
  if (!canTransitionTo(order.status, 'cancelado')) {
    throw new Error(`No se puede cancelar un pedido con estado "${order.status}".`);
  }

  const updatedHistory = [
    ...(order.statusHistory || []),
    createHistoryEntry('cancelado', adminUid, `Cancelado: ${reason}`),
  ];

  return {
    ...order,
    status: 'cancelado',
    statusHistory: updatedHistory,
    updatedAt: new Date().toISOString(),
  };
}
