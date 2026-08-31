'use client';

import React, { useState } from 'react';
import { OrderDocument, ImageMetadata } from '@/types';
import { ImageUploader } from './ImageUploader';
import { generatePaymentReminderWhatsAppLink } from '@/utils/whatsapp';

interface PaymentQRModalProps {
  order: OrderDocument;
  isOpen: boolean;
  onClose: () => void;
  onPaymentReported?: (paymentProof: ImageMetadata) => void;
  businessDetails?: {
    accountHolder?: string;
    bankName?: string;
    accountNumber?: string;
    aliasOrClabe?: string;
    qrImageUrl?: string;
  };
}

export const PaymentQRModal: React.FC<PaymentQRModalProps> = ({
  order,
  isOpen,
  onClose,
  onPaymentReported,
  businessDetails = {
    accountHolder: 'Milagros Valladolid Yomona',
    bankName: 'Yape (Billetera Digital)',
    accountNumber: 'Pago Móvil Yape',
    aliasOrClabe: 'Milagros Valladolid Yomona',
    qrImageUrl: '/yape-qr.jpg',
  },
}) => {
  const [paymentImages, setPaymentImages] = useState<ImageMetadata[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const handleConfirmProof = async () => {
    if (paymentImages.length === 0) return;
    setIsSubmitting(true);

    await new Promise((resolve) => setTimeout(resolve, 600));

    if (onPaymentReported) {
      onPaymentReported(paymentImages[0]);
    }

    setIsSubmitting(false);
    setIsSuccess(true);
  };

  const whatsappNotificationUrl = generatePaymentReminderWhatsAppLink(order);

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 animate-fadeIn relative my-8">
        
        {/* Botón Cerrar */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-stone-100 text-stone-500 hover:bg-stone-200 flex items-center justify-center text-sm font-bold transition-colors"
          aria-label="Cerrar modal"
        >
          ✕
        </button>

        {isSuccess ? (
          /* Pantalla de confirmación de comprobante */
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-3xl mx-auto">
              ✓
            </div>
            <h3 className="font-serif text-2xl font-bold text-stone-900">
              ¡Comprobante Enviado!
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed max-w-sm mx-auto">
              Hemos recibido tu comprobante para el pedido <strong className="font-mono">{order.orderNumber}</strong>. Verificaremos el abono e iniciaremos la confección artesanal.
            </p>
            <div className="pt-4 flex flex-col gap-2">
              <a
                href={whatsappNotificationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all"
              >
                <span>💬 Notificar Comprobante por WhatsApp</span>
              </a>
              <button
                onClick={onClose}
                className="w-full py-2.5 rounded-2xl border border-stone-200 text-stone-700 text-xs font-semibold hover:bg-stone-50 transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        ) : (
          /* Contenido Principal de Pago */
          <>
            {/* Header del Modal */}
            <div className="border-b border-stone-100 pb-4 text-center sm:text-left">
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-100 px-2.5 py-1 rounded-full">
                Pasarela Oficial Yape & QR
              </span>
              <h2 className="font-serif text-2xl font-bold text-stone-900 mt-2">
                Pago de Pedido Cotizado
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                Orden: <span className="font-mono font-bold text-stone-800">{order.orderNumber}</span>
              </p>
            </div>

            {/* Resumen de Monto a Pagar */}
            <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-stone-500 block">
                  Total a Transferir
                </span>
                <span className="text-2xl font-bold text-purple-700">
                  ${order.quotedPrice ? order.quotedPrice.toFixed(2) : order.items[0]?.unitBasePrice?.toFixed(2) || '0.00'} {order.currency}
                </span>
              </div>
              <div className="text-right text-[11px] text-stone-500">
                <span>Fecha estimada:</span>
                <span className="font-semibold text-stone-800 block" suppressHydrationWarning>
                  {order.estimatedDeliveryDate instanceof Date
                    ? order.estimatedDeliveryDate.toISOString().split('T')[0]
                    : (typeof order.estimatedDeliveryDate === 'string' ? order.estimatedDeliveryDate : 'A coordinar')}
                </span>
              </div>
            </div>

            {/* Código QR Oficial e Información de Cuenta */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="flex flex-col items-center justify-center p-2.5 bg-gradient-to-b from-purple-50 to-white rounded-2xl border border-purple-200 shadow-sm">
                <div className="w-44 h-56 rounded-xl overflow-hidden shadow-md border border-purple-300 flex items-center justify-center bg-purple-700">
                  <img
                    src={businessDetails.qrImageUrl || '/yape-qr.jpg'}
                    alt="Código QR Yape Oficial"
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-[10px] font-bold text-purple-700 mt-2 text-center">
                  📱 Escanea y paga con tu App Yape
                </span>
              </div>

              <div className="space-y-2 text-xs text-stone-700 bg-stone-50/70 p-4 rounded-2xl border border-stone-200">
                <p className="text-[11px] font-bold text-purple-800 uppercase tracking-wider">
                  Datos de Titular
                </p>
                <div>
                  <span className="text-stone-400 block text-[10px]">Titular:</span>
                  <span className="font-semibold text-stone-900">{businessDetails.accountHolder}</span>
                </div>
                <div>
                  <span className="text-stone-400 block text-[10px]">Billetera / Método:</span>
                  <span className="font-semibold text-purple-700">{businessDetails.bankName}</span>
                </div>
                <div className="pt-2 border-t border-stone-200/60">
                  <span className="text-stone-500 block text-[10px] leading-tight">
                    🔒 Código QR protegido y validado directamente desde el código fuente del sistema.
                  </span>
                </div>
              </div>
            </div>

            {/* Adjuntar Comprobante */}
            <div className="pt-2 border-t border-stone-100">
              <ImageUploader
                maxFiles={1}
                onImagesChange={setPaymentImages}
                label="Adjunta la captura de tu comprobante de pago"
                helperText="Sube la captura de pantalla de tu pago realizado en Yape."
              />
            </div>

            {/* Acciones */}
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleConfirmProof}
                disabled={paymentImages.length === 0 || isSubmitting}
                className="w-full py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 active:scale-[0.99] text-white font-bold text-xs shadow-lg shadow-purple-200 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmitting ? 'Registrando comprobante...' : '✓ Confirmar y Enviar Comprobante'}
              </button>

              <a
                href={whatsappNotificationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-2xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-emerald-200"
              >
                <span>💬 Enviar Comprobante directo por WhatsApp</span>
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
