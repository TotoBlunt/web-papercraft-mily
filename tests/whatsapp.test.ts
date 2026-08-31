import { describe, it, expect } from 'vitest';
import { 
  sanitizePhoneNumber, 
  sanitizeText, 
  generateWhatsAppLink, 
  generatePaymentReminderWhatsAppLink 
} from '../src/utils/whatsapp';
import { OrderDocument } from '../src/types';

describe('WhatsApp Deep Link & Input Sanitization - QA & SecOps Tests', () => {
  describe('1. Sanitización de Teléfonos (Prefijo +51)', () => {
    it('inyecta automáticamente el prefijo 51 a números de 9 dígitos peruanos', () => {
      expect(sanitizePhoneNumber('987654321')).toBe('51987654321');
      expect(sanitizePhoneNumber('987 654 321')).toBe('51987654321');
      expect(sanitizePhoneNumber('(987)-654-321')).toBe('51987654321');
    });

    it('conserva prefijos internacionales cuando ya están incluidos', () => {
      expect(sanitizePhoneNumber('+51987654321')).toBe('51987654321');
      expect(sanitizePhoneNumber('+5215512345678')).toBe('5215512345678');
      expect(sanitizePhoneNumber('0051987654321')).toBe('51987654321');
    });
  });

  describe('2. Sanitización de Textos e Inyecciones', () => {
    it('remueve caracteres de control ASCII maliciosos', () => {
      const malicious = 'Texto normal\u0000\u0007 con bytes nulos\u001F';
      const clean = sanitizeText(malicious);
      expect(clean).toBe('Texto normal con bytes nulos');
    });

    it('escapa y sanitiza notas de personalización con caracteres especiales', () => {
      const order: OrderDocument = {
        id: 'ord_xss_01',
        orderNumber: 'ORD-2026-XSS',
        customerId: 'cust_01',
        customerContact: {
          fullName: 'María <script>alert("XSS")</script>',
          email: 'maria@test.com',
          phoneWhatsApp: '912345678',
          contactPreference: 'whatsapp',
        },
        shippingDetails: { deliveryMethod: 'pickup' },
        items: [
          {
            title: 'Caja Regalo & Flores "Especiales"',
            category: 'cajitas_cumpleanos',
            quantity: 2,
            unitBasePrice: 25,
            customizationNotes: 'Nombre: "Valeria" & Luces LED #123?param=injected',
          },
        ],
        referenceImages: [],
        status: 'cotizado',
        quotedPrice: 60,
        complexity: 'alta',
        estimatedDeliveryDate: '2026-09-02',
        statusHistory: [],
        currency: 'USD',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const link = generateWhatsAppLink(order, { senderRole: 'admin' });

      // Validaciones de seguridad
      expect(link).toContain('https://wa.me/51912345678?text=');
      // No debe contener espacios en crudo ni caracteres sin encode en la query string
      expect(link).not.toContain(' ');
      expect(link).not.toContain('<script>');
      expect(decodeURIComponent(link)).toContain('Valeria');
      expect(decodeURIComponent(link)).toContain('ORD-2026-XSS');
      expect(decodeURIComponent(link)).toContain('$60.00 USD');
    });
  });

  describe('3. Enlace de Recordatorio de Pago', () => {
    it('genera enlace con el número formateado y el monto cotizado', () => {
      const order: OrderDocument = {
        id: 'ord_pay_01',
        orderNumber: 'ORD-2026-PAY',
        customerId: 'cust_01',
        customerContact: {
          fullName: 'Carlos Ramos',
          email: 'carlos@test.com',
          phoneWhatsApp: '998877665',
          contactPreference: 'whatsapp',
        },
        shippingDetails: { deliveryMethod: 'pickup' },
        items: [
          {
            title: 'Ramo de Flores Eternas',
            category: 'flores_eternas',
            quantity: 1,
            unitBasePrice: 45,
          },
        ],
        referenceImages: [],
        status: 'cotizado',
        quotedPrice: 45,
        statusHistory: [],
        currency: 'USD',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const reminderLink = generatePaymentReminderWhatsAppLink(order);

      expect(reminderLink).toContain('https://wa.me/51998877665?text=');
      expect(decodeURIComponent(reminderLink)).toContain('ORD-2026-PAY');
      expect(decodeURIComponent(reminderLink)).toContain('$45.00 USD');
      expect(decodeURIComponent(reminderLink)).toContain('comprobante de pago');
    });
  });
});
