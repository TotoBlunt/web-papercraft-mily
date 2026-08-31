import { describe, it, expect } from 'vitest';
import { 
  canTransitionTo, 
  quoteOrder, 
  confirmPayment, 
  startProduction, 
  markDelivered, 
  cancelOrder,
  ALLOWED_TRANSITIONS 
} from '../src/services/orderStatus';
import { OrderDocument } from '../src/types';

describe('Order Status Machine (FSM) - QA & SecOps Tests', () => {
  const createMockOrder = (status: any = 'solicitado'): OrderDocument => ({
    id: 'ord_test_001',
    orderNumber: 'ORD-2026-TEST',
    customerId: 'cust_123',
    customerContact: {
      fullName: 'Ana Martínez',
      email: 'ana@test.com',
      phoneWhatsApp: '+51987654321',
      contactPreference: 'whatsapp',
    },
    shippingDetails: {
      deliveryMethod: 'delivery',
      shippingAddress: 'Av. Larco 450, Miraflores',
      deliveryCity: 'Lima',
    },
    items: [
      {
        title: 'Rosas Eternas Rojas',
        category: 'flores_eternas',
        quantity: 1,
        unitBasePrice: 40,
        customizationNotes: 'Con lazo dorado',
      },
    ],
    referenceImages: [],
    status,
    statusHistory: [
      {
        status: 'solicitado',
        changedAt: new Date().toISOString(),
        changedBy: 'customer',
      },
    ],
    currency: 'USD',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  describe('1. Validación de la Matriz ALLOWED_TRANSITIONS', () => {
    it('debe permitir transiciones legales directas', () => {
      expect(canTransitionTo('solicitado', 'cotizado')).toBe(true);
      expect(canTransitionTo('cotizado', 'pagado')).toBe(true);
      expect(canTransitionTo('pagado', 'en_produccion')).toBe(true);
      expect(canTransitionTo('en_produccion', 'entregado')).toBe(true);
    });

    it('debe permitir cancelar desde cualquier estado activo', () => {
      expect(canTransitionTo('solicitado', 'cancelado')).toBe(true);
      expect(canTransitionTo('cotizado', 'cancelado')).toBe(true);
      expect(canTransitionTo('pagado', 'cancelado')).toBe(true);
      expect(canTransitionTo('en_produccion', 'cancelado')).toBe(true);
    });

    it('no debe permitir transiciones desde estados terminales (entregado / cancelado)', () => {
      expect(canTransitionTo('entregado', 'solicitado')).toBe(false);
      expect(canTransitionTo('entregado', 'en_produccion')).toBe(false);
      expect(canTransitionTo('cancelado', 'cotizado')).toBe(false);
    });
  });

  describe('2. Pruebas de Transición Exitosa (Happy Path)', () => {
    it('transiciona de "solicitado" a "cotizado" inyectando precio y fecha estimada', () => {
      const order = createMockOrder('solicitado');
      const quoted = quoteOrder(order, {
        quotedPrice: 55.0,
        complexity: 'media',
        estimatedDeliveryDate: '2026-09-10',
        evaluationNotes: 'Materiales especiales aprobados',
        adminUid: 'admin_01',
      });

      expect(quoted.status).toBe('cotizado');
      expect(quoted.quotedPrice).toBe(55.0);
      expect(quoted.complexity).toBe('media');
      expect(quoted.estimatedDeliveryDate).toBe('2026-09-10');
      expect(quoted.statusHistory).toHaveLength(2);
      expect(quoted.statusHistory[1].status).toBe('cotizado');
      expect(quoted.socialTracking?.whatsappChatUrl).toBeDefined();
    });

    it('transiciona de "cotizado" a "pagado" verificando comprobante QR', () => {
      const order = createMockOrder('cotizado');
      const paid = confirmPayment(order, {
        paymentMethod: 'qr_transfer',
        paymentProofUrl: 'orders/ord_test_001/payment_proofs/proof.png',
        adminUid: 'admin_01',
      });

      expect(paid.status).toBe('pagado');
      expect(paid.paymentDetails?.isVerifiedByAdmin).toBe(true);
      expect(paid.paymentDetails?.paymentMethod).toBe('qr_transfer');
    });

    it('transiciona de "pagado" a "en_produccion"', () => {
      const order = createMockOrder('pagado');
      const inProd = startProduction(order, 'admin_01');

      expect(inProd.status).toBe('en_produccion');
      expect(inProd.statusHistory[inProd.statusHistory.length - 1].notes).toContain('taller');
    });

    it('transiciona de "en_produccion" a "entregado"', () => {
      const order = createMockOrder('en_produccion');
      const delivered = markDelivered(order, 'admin_01', 'Entregado por motorizado');

      expect(delivered.status).toBe('entregado');
      expect(delivered.statusHistory[delivered.statusHistory.length - 1].notes).toContain('motorizado');
    });
  });

  describe('3. Pruebas de Transiciones Ilegales y Seguridad (Negative Testing)', () => {
    it('debe rechazar salto ilegal: "solicitado" -> "entregado"', () => {
      const order = createMockOrder('solicitado');

      expect(() => markDelivered(order, 'admin_01')).toThrowError(
        /Transición inválida/
      );
    });

    it('debe rechazar salto ilegal: "solicitado" -> "en_produccion"', () => {
      const order = createMockOrder('solicitado');

      expect(() => startProduction(order, 'admin_01')).toThrowError(
        /Transición inválida/
      );
    });

    it('debe rechazar salto ilegal: "solicitado" -> "pagado" sin cotizar', () => {
      const order = createMockOrder('solicitado');

      expect(() => confirmPayment(order)).toThrowError(
        /Transición inválida/
      );
    });

    it('debe rechazar retroceso ilegal: "entregado" -> "solicitado" o "cotizado"', () => {
      const order = createMockOrder('entregado');

      expect(() => quoteOrder(order, {
        quotedPrice: 50,
        complexity: 'baja',
        estimatedDeliveryDate: '2026-09-10',
      })).toThrowError(/Transición inválida/);
    });

    it('debe rechazar cotizaciones con precio menor o igual a 0', () => {
      const order = createMockOrder('solicitado');

      expect(() => quoteOrder(order, {
        quotedPrice: 0,
        complexity: 'baja',
        estimatedDeliveryDate: '2026-09-10',
      })).toThrowError(/mayor a 0/);

      expect(() => quoteOrder(order, {
        quotedPrice: -15,
        complexity: 'baja',
        estimatedDeliveryDate: '2026-09-10',
      })).toThrowError(/mayor a 0/);
    });
  });
});
