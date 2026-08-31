export type UserRole = 'customer' | 'admin';

export type ProductCategory = 
  | 'papeleria_creativa'
  | 'papercraft'
  | 'cajitas_cumpleanos'
  | 'flores_eternas'
  | 'tarjeteria_eventos';

export type ProductStatus = 'draft' | 'published' | 'archived';

export type OrderStatus = 
  | 'solicitado'
  | 'cotizado'
  | 'pagado'
  | 'en_produccion'
  | 'entregado'
  | 'cancelado';

export type OrderComplexity = 'baja' | 'media' | 'alta' | 'muy_alta';

export interface ImageMetadata {
  url: string;
  storagePath: string;
  altText?: string;
  width?: number;
  height?: number;
  aspectRatio?: number;
  isThumbnail?: boolean;
}

export interface ProductDocument {
  id: string;
  title: string;
  slug: string;
  description: string;
  basePrice: number;
  currency: string;
  category: ProductCategory;
  tags: string[];
  status: ProductStatus;
  images: ImageMetadata[];
  featuredImage: ImageMetadata;
  isCustomizable: boolean;
  customizationOptions?: {
    allowReferenceImages: boolean;
    availablePalettes?: string[];
    maxReferenceImages?: number;
  };
  estimatedProductionDays: number;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface OrderItem {
  productId?: string;
  title: string;
  category: ProductCategory;
  quantity: number;
  unitBasePrice?: number;
  customizationNotes?: string;
}

export interface OrderStatusHistory {
  status: OrderStatus;
  changedAt: string | Date;
  changedBy: string;
  notes?: string;
}

export interface OrderDocument {
  id: string;
  customerId?: string;
  orderNumber: string;
  customerContact: {
    fullName: string;
    email: string;
    phoneWhatsApp: string;
    contactPreference: 'whatsapp' | 'telegram' | 'phone';
  };
  shippingDetails: {
    deliveryMethod: 'pickup' | 'delivery';
    shippingAddress?: string;
    deliveryCity?: string;
    recipientName?: string;
    notes?: string;
  };
  items: OrderItem[];
  referenceImages: ImageMetadata[];
  status: OrderStatus;
  statusHistory: OrderStatusHistory[];
  complexity?: OrderComplexity;
  evaluationNotes?: string;
  estimatedDeliveryDate?: string | Date;
  quotedPrice?: number;
  currency: string;
  paymentDetails?: {
    paymentMethod: 'qr_transfer' | 'cash_on_delivery';
    paymentProofUrl?: string;
    paidAt?: string | Date;
    isVerifiedByAdmin: boolean;
  };
  socialTracking?: {
    whatsappChatUrl?: string;
    telegramChatUrl?: string;
  };
  createdAt: string | Date;
  updatedAt: string | Date;
}
