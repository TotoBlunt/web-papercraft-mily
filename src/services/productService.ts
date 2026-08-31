import { 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  deleteDoc, 
  query, 
  orderBy, 
  onSnapshot 
} from 'firebase/firestore';
import { db } from './firebase';
import { ProductDocument, ImageMetadata } from '@/types';
import { MOCK_PRODUCTS } from '@/data/mockProducts';
import { compressImage } from '@/utils/imageCompressor';

const PRODUCTS_COLLECTION = 'products';
const HIDDEN_MOCK_STORAGE_KEY = 'mily_hidden_mock_products';

/**
 * Sube una imagen utilizando Vercel Blob Storage tras comprimirla en el navegador.
 * Si no hay token de Vercel Blob, usa una versión Base64 altamente optimizada (~60-90 KB).
 */
export async function uploadProductImage(file: File, folderId = 'general'): Promise<ImageMetadata> {
  const timestamp = Date.now();
  const sanitizedFileName = `${timestamp}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;

  try {
    // 1. Comprimir imagen en el cliente para reducir tamaño y optimizar velocidad
    const { compressedFile, base64 } = await compressImage(file, 1000, 1000, 0.72);

    // 2. Intentar subir el archivo optimizado a la API de Vercel Blob
    const formData = new FormData();
    formData.append('file', compressedFile);

    const response = await fetch(`/api/upload?filename=${encodeURIComponent(sanitizedFileName)}`, {
      method: 'POST',
      body: formData,
    });

    if (response.ok) {
      const data = await response.json();
      // Si la API devolvió una URL real de Vercel Blob o la optimizada
      return {
        url: data.url,
        storagePath: data.pathname || `products/${sanitizedFileName}`,
        altText: file.name,
      };
    }

    // Si la API falló, usar el Base64 comprimido (que pesa solo ~70 KB)
    return {
      url: base64,
      storagePath: `fallback/${sanitizedFileName}`,
      altText: file.name,
    };
  } catch (error: any) {
    console.warn('Fallback en subida de imagen:', error);
    try {
      const { base64 } = await compressImage(file, 800, 800, 0.65);
      return {
        url: base64,
        storagePath: `fallback/${sanitizedFileName}`,
        altText: file.name,
      };
    } catch {
      return {
        url: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?w=800&q=80',
        storagePath: `defaults/placeholder.jpg`,
        altText: file.name,
      };
    }
  }
}

/**
 * Obtiene la lista de IDs de productos mock eliminados.
 */
function getHiddenMockIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(HIDDEN_MOCK_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

/**
 * Registra un ID de producto como eliminado.
 */
function addHiddenMockId(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getHiddenMockIds();
    if (!current.includes(id)) {
      current.push(id);
      localStorage.setItem(HIDDEN_MOCK_STORAGE_KEY, JSON.stringify(current));
    }
  } catch (e) {
    console.error('Error guardando hidden mock id:', e);
  }
}

/**
 * Guarda o crea un nuevo producto en la colección de Firestore.
 */
export async function createProduct(
  productData: Omit<ProductDocument, 'id' | 'createdAt' | 'updatedAt'>
): Promise<ProductDocument> {
  const productRef = doc(collection(db, PRODUCTS_COLLECTION));
  const newId = productRef.id;

  const now = new Date().toISOString();
  const newProduct: ProductDocument = {
    ...productData,
    id: newId,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(productRef, newProduct);
  return newProduct;
}

/**
 * Elimina un producto de Firestore y de la caché local si es mock.
 */
export async function deleteProduct(productId: string): Promise<void> {
  addHiddenMockId(productId);
  try {
    const productRef = doc(db, PRODUCTS_COLLECTION, productId);
    await deleteDoc(productRef);
  } catch (err) {
    console.warn('No se pudo borrar de Firestore:', err);
  }
}

/**
 * Actualiza los datos de un producto en Firestore.
 */
export async function updateProduct(
  productId: string,
  productData: Partial<ProductDocument>
): Promise<void> {
  const productRef = doc(db, PRODUCTS_COLLECTION, productId);
  const now = new Date().toISOString();

  await setDoc(
    productRef,
    {
      ...productData,
      id: productId,
      updatedAt: now,
    },
    { merge: true }
  );
}

/**
 * Obtiene todos los productos publicados desde Firestore.
 */
export async function getPublishedProducts(): Promise<ProductDocument[]> {
  const hiddenIds = getHiddenMockIds();
  const visibleMocks = MOCK_PRODUCTS.filter((p) => !hiddenIds.includes(p.id));

  try {
    const q = query(collection(db, PRODUCTS_COLLECTION), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      return visibleMocks;
    }

    const firestoreProducts: ProductDocument[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as ProductDocument;
      if (!hiddenIds.includes(data.id)) {
        firestoreProducts.push(data);
      }
    });

    return [...firestoreProducts, ...visibleMocks];
  } catch (error) {
    console.warn('Error cargando productos de Firestore, utilizando mock inicial:', error);
    return visibleMocks;
  }
}

/**
 * Escucha cambios en tiempo real en la colección de productos.
 */
export function subscribeToProducts(
  callback: (products: ProductDocument[]) => void
): () => void {
  const hiddenIds = getHiddenMockIds();
  const visibleMocks = MOCK_PRODUCTS.filter((p) => !hiddenIds.includes(p.id));

  try {
    const q = query(collection(db, PRODUCTS_COLLECTION), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const currentHidden = getHiddenMockIds();
        const currentMocks = MOCK_PRODUCTS.filter((p) => !currentHidden.includes(p.id));

        if (snapshot.empty) {
          callback(currentMocks);
          return;
        }

        const firestoreProducts: ProductDocument[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as ProductDocument;
          if (!currentHidden.includes(data.id)) {
            firestoreProducts.push(data);
          }
        });

        callback([...firestoreProducts, ...currentMocks]);
      },
      (error) => {
        console.warn('Error en suscripción de productos Firestore:', error);
        callback(visibleMocks);
      }
    );
  } catch (err) {
    console.warn('Fallback a mock en suscripción:', err);
    callback(visibleMocks);
    return () => {};
  }
}
