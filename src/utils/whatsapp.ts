import { OrderDocument, OrderComplexity } from '@/types';

export interface WhatsAppLinkOptions {
  businessPhone?: string; // Número del negocio en formato internacional (ej. "+51987654321")
  senderRole?: 'customer' | 'admin';
  defaultCountryCode?: string; // Prefijo por defecto, ej: "51" (Perú)
}

const COMPLEXITY_LABELS: Record<OrderComplexity, string> = {
  baja: 'Baja (Diseño estándar)',
  media: 'Media (Personalización moderada)',
  alta: 'Alta (Materiales especiales / Urgente)',
  muy_alta: 'Muy Alta (Escultura / Detalle minucioso)',
};

/**
 * Sanitiza y formatea números telefónicos garantizando el código de país.
 * Por defecto inyecta el prefijo +51 (Perú) para números locales de 9 dígitos.
 */
export function sanitizePhoneNumber(phone: string, defaultCountryCode: string = '51'): string {
  if (!phone) return '';
  
  // Remover todos los caracteres no numéricos
  let digits = phone.replace(/[^0-9]/g, '');
  
  // Si comienza con 00, removerlo
  if (digits.startsWith('00')) {
    digits = digits.substring(2);
  }

  // Si tiene 9 dígitos (formato celular típico de Perú) y no incluye código de país
  if (digits.length === 9 && !digits.startsWith(defaultCountryCode)) {
    digits = `${defaultCountryCode}${digits}`;
  }

  return digits;
}

/**
 * Sanitiza texto libre para prevenir inyecciones de URL o caracteres de control.
 */
export function sanitizeText(input: string): string {
  if (!input) return '';
  return input
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, '') // Remover caracteres de control ASCII
    .trim();
}

/**
 * Genera un Deep Link de WhatsApp con mensaje estructurado y sanitizado.
 */
export function generateWhatsAppLink(
  order: OrderDocument,
  options: WhatsAppLinkOptions = {}
): string {
  const {
    businessPhone = process.env.NEXT_PUBLIC_BUSINESS_PHONE || '+51987654321',
    senderRole = 'admin',
    defaultCountryCode = '51',
  } = options;

  // Sanitización estricta de números telefónicos con prefijo +51 por defecto
  const rawTargetPhone = senderRole === 'admin'
    ? order.customerContact.phoneWhatsApp
    : businessPhone;

  const targetPhone = sanitizePhoneNumber(rawTargetPhone, defaultCountryCode);

  if (!targetPhone) {
    throw new Error('Número de WhatsApp inválido o no especificado.');
  }

  // Sanitización de nombres y notas
  const sanitizedCustomerName = sanitizeText(order.customerContact.fullName);
  const sanitizedOrderNumber = sanitizeText(order.orderNumber);

  const itemsSummary = order.items
    .map((item) => {
      const title = sanitizeText(item.title);
      const notes = item.customizationNotes
        ? `\n   ↳ _Detalles:_ "${sanitizeText(item.customizationNotes)}"`
        : '';
      return `• *${item.quantity}x ${title}*${notes}`;
    })
    .join('\n');

  let message = '';

  if (senderRole === 'admin') {
    // Mensaje del Administrador al Cliente
    const priceText = order.quotedPrice 
      ? `💰 *Cotización Final:* $${order.quotedPrice.toFixed(2)} ${order.currency}`
      : '💰 *Cotización:* En revisión';

const SPANISH_MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
];

function formatEstimatedDate(dateInput: string | Date): string {
  if (!dateInput) return 'A coordinar';
  try {
    const dateString = dateInput instanceof Date ? dateInput.toISOString() : dateInput;
    const parts = dateString.split('T')[0].split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      if (!isNaN(year) && !isNaN(month) && !isNaN(day) && month >= 0 && month < 12) {
        return `${day} de ${SPANISH_MONTHS[month]} de ${year}`;
      }
    }
    const d = new Date(dateInput);
    if (!isNaN(d.getTime())) {
      return `${d.getUTCDate()} de ${SPANISH_MONTHS[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
    }
  } catch {
    // fallback
  }
  return String(dateInput);
}

    const deliveryDateText = order.estimatedDeliveryDate 
      ? `📅 *Fecha Estimada de Entrega:* ${formatEstimatedDate(order.estimatedDeliveryDate)}`
      : '📅 *Tiempo de Fabricación:* A coordinar';

    const complexityText = order.complexity 
      ? `🎨 *Nivel de Complejidad:* ${COMPLEXITY_LABELS[order.complexity]}` 
      : '';

    message = `¡Hola *${sanitizedCustomerName}*! 🌸✨\n\n` +
      `Te saludamos de *Mily Creaciones*. Hemos revisado la solicitud de tu pedido personalizado:\n\n` +
      `🔖 *Código de Pedido:* \`${sanitizedOrderNumber}\`\n` +
      `📦 *Productos Solicitados:*\n${itemsSummary}\n\n` +
      (complexityText ? `${complexityText}\n` : '') +
      `${priceText}\n` +
      `${deliveryDateText}\n\n` +
      `📌 *Siguiente paso:* Puedes realizar el pago mediante nuestro código QR o transferencia bancaria para apartar tu cupo en taller e iniciar la producción.\n\n` +
      `¿Deseas que te compartamos los datos bancarios y el QR de pago por este medio? 😊`;
  } else {
    // Mensaje del Cliente al Taller
    message = `¡Hola *Mily Creaciones*! 🌸\n\n` +
      `Acabo de realizar una solicitud de pedido personalizado en su sitio web:\n\n` +
      `🔖 *Código:* \`${sanitizedOrderNumber}\`\n` +
      `👤 *Cliente:* ${sanitizedCustomerName}\n` +
      `📦 *Productos:*\n${itemsSummary}\n\n` +
      (order.referenceImages.length > 0 ? `📷 *Fotos de referencia adjuntas:* ${order.referenceImages.length}\n\n` : '') +
      `Quedo a la espera de su cotización y fecha estimada para realizar el pago. ¡Muchas gracias! ✨`;
  }

  // Codificación segura para URL
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${targetPhone}?text=${encodedMessage}`;
}

/**
 * Genera enlace de WhatsApp para recordatorio de pago con prefijo +51 garantizado.
 */
export function generatePaymentReminderWhatsAppLink(
  order: OrderDocument,
  defaultCountryCode: string = '51'
): string {
  const targetPhone = sanitizePhoneNumber(order.customerContact.phoneWhatsApp, defaultCountryCode);
  const sanitizedCustomerName = sanitizeText(order.customerContact.fullName);
  const sanitizedOrderNumber = sanitizeText(order.orderNumber);

  const message = `¡Hola *${sanitizedCustomerName}*! 🌸\n\n` +
    `Tu pedido *${sanitizedOrderNumber}* ya está listo para pasar a taller.\n\n` +
    `💰 *Monto a pagar:* $${order.quotedPrice?.toFixed(2) || '0.00'} ${order.currency}\n` +
    `📲 Puedes escanear el QR o transferir directamente. Una vez realizado, por favor respóndenos adjuntando tu comprobante de pago por este chat para activar tu pedido.\n\n` +
    `¡Muchas gracias por confiar en nuestro arte! ✨`;

  return `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`;
}
