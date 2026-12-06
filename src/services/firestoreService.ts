import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from '../firebase';
import {STARTER_CAPSULE_PRODUCTS} from '../data/seedCatalog';
import type {
  CartItem,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ProductCategory,
  ProductStatus,
} from '../types';

export const ALLOWED_SIZES = [
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  'One Size',
  '28',
  '30',
  '32',
  '34',
  '36',
] as const;

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

export function slugifyTitle(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150);
  return slug.length >= 2 ? slug : `item-${Date.now().toString(36)}`;
}

export function sanitizeSku(sku: string): string {
  const cleaned = sku.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60);
  return cleaned.length >= 2 ? cleaned : `JD55-${Date.now().toString(36).toUpperCase()}`;
}

function getTimestampMillis(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as {toMillis: () => number}).toMillis === 'function') {
    return (ts as {toMillis: () => number}).toMillis();
  }
  return 0;
}

export async function fetchPublishedProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'published'),
      limit(50),
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({id: d.id, ...(d.data() as Omit<Product, 'id'>)}));
    return rows.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchManageableProducts(uid: string, isAdmin: boolean): Promise<Product[]> {
  const path = 'products';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(60))
      : query(collection(db, path), where('createdBy', '==', uid), limit(50));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({id: d.id, ...(d.data() as Omit<Product, 'id'>)}));
    return rows.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface ProductSavePayload {
  id?: string;
  title: string;
  category: ProductCategory;
  description: string;
  price: number;
  costPrice: number;
  currency: string;
  imageUrl: string;
  supplierUrl: string;
  supplierDomain: string;
  sku: string;
  sizes: string[];
  colorway: string;
  stock: number;
  status: ProductStatus;
  featured: boolean;
}

export async function saveProductToStore(
  input: ProductSavePayload,
  uid: string,
  existingProduct?: Product | null,
): Promise<string> {
  const productId = existingProduct?.id || input.id || makeSafeId('prod');
  const path = `products/${productId}`;

  const filteredSizes = input.sizes
    .filter((s) => (ALLOWED_SIZES as readonly string[]).includes(s))
    .slice(0, 10);

  const safeSizes = filteredSizes.length > 0 ? filteredSizes : ['M', 'L'];

  const safeImageUrl =
    input.imageUrl.trim().startsWith('http://') ||
    input.imageUrl.trim().startsWith('https://') ||
    input.imageUrl.trim().startsWith('/src/assets/images/')
      ? input.imageUrl.trim().slice(0, 1000)
      : '/src/assets/images/product_oversized_tee_1796553754929.jpg';

  const safeSupplierUrl =
    input.supplierUrl.trim().startsWith('http://') ||
    input.supplierUrl.trim().startsWith('https://')
      ? input.supplierUrl.trim().slice(0, 1000)
      : '';

  const baseData = {
    title: input.title.trim().slice(0, 140) || 'JawadDot55 Garment',
    slug: slugifyTitle(input.title),
    category: input.category,
    description: input.description.trim().slice(0, 1500),
    price: Math.max(1, Math.min(100000, Math.round(Number(input.price) * 100) / 100)),
    costPrice: Math.max(0, Math.min(100000, Math.round(Number(input.costPrice) * 100) / 100)),
    currency: (input.currency || 'USD').trim().slice(0, 10).toUpperCase(),
    imageUrl: safeImageUrl,
    supplierUrl: safeSupplierUrl,
    supplierDomain: (input.supplierDomain || 'JawadDot55 Studio').trim().slice(0, 120),
    sku: sanitizeSku(input.sku),
    sizes: safeSizes,
    colorway: (input.colorway || 'Studio Black').trim().slice(0, 60),
    stock: Math.max(0, Math.min(100000, Math.round(Number(input.stock) || 0))),
    status: input.status,
    featured: Boolean(input.featured),
  };

  try {
    if (existingProduct && !existingProduct.isStarterPreview) {
      await updateDoc(doc(db, 'products', productId), {
        ...baseData,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'products', productId), {
        ...baseData,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return productId;
  } catch (error) {
    handleFirestoreError(
      error,
      existingProduct ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function seedStarterCapsule(uid: string): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const item of STARTER_CAPSULE_PRODUCTS) {
      const ref = doc(db, 'products', item.id);
      batch.set(ref, {
        title: item.title,
        slug: item.slug,
        category: item.category,
        description: item.description,
        price: item.price,
        costPrice: item.costPrice,
        currency: item.currency,
        imageUrl: item.imageUrl,
        supplierUrl: item.supplierUrl,
        supplierDomain: item.supplierDomain,
        sku: item.sku,
        sizes: item.sizes,
        colorway: item.colorway,
        stock: item.stock,
        status: item.status,
        featured: item.featured,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductFromStore(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface PlaceOrderInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  postalCode: string;
  paymentMethod: 'cod' | 'card_pending';
}

export async function placeCustomerOrder(
  input: PlaceOrderInput,
  cartItems: CartItem[],
  uid: string,
): Promise<Order> {
  const orderId = makeSafeId('ord');
  const orderNumber = `JD55-${Math.floor(100000 + Math.random() * 899999)}`;
  const subtotal =
    Math.round(
      cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0) * 100,
    ) / 100;
  const shippingFee = subtotal >= 150 ? 0 : 12;
  const totalAmount = Math.round((subtotal + shippingFee) * 100) / 100;
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const path = `orders/${orderId}`;
  try {
    const batch = writeBatch(db);
    const orderRef = doc(db, 'orders', orderId);

    batch.set(orderRef, {
      orderNumber,
      buyerId: uid,
      customerName: input.customerName.trim().slice(0, 120),
      customerEmail: input.customerEmail.trim().slice(0, 160),
      customerPhone: input.customerPhone.trim().slice(0, 32),
      shippingAddress: input.shippingAddress.trim().slice(0, 300),
      postalCode: input.postalCode.trim().slice(0, 24),
      paymentMethod: input.paymentMethod,
      subtotal,
      shippingFee,
      totalAmount,
      itemCount,
      status: 'confirmed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    cartItems.slice(0, 20).forEach((item, idx) => {
      const itemId = makeSafeId(`item${idx}`);
      const itemRef = doc(db, 'orders', orderId, 'items', itemId);
      const supplierUrl =
        item.product.supplierUrl &&
        (item.product.supplierUrl.startsWith('http://') ||
          item.product.supplierUrl.startsWith('https://'))
          ? item.product.supplierUrl.slice(0, 1000)
          : '';

      batch.set(itemRef, {
        orderId,
        productId: item.product.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120),
        title: item.product.title.slice(0, 140),
        size: item.size.slice(0, 16),
        quantity: Math.max(1, Math.min(50, item.quantity)),
        unitPrice: item.product.price,
        imageUrl: item.product.imageUrl.slice(0, 1000),
        supplierUrl,
        createdAt: serverTimestamp(),
      });
    });

    await batch.commit();

    return {
      id: orderId,
      orderNumber,
      buyerId: uid,
      customerName: input.customerName.trim(),
      customerEmail: input.customerEmail.trim(),
      customerPhone: input.customerPhone.trim(),
      shippingAddress: input.shippingAddress.trim(),
      postalCode: input.postalCode.trim(),
      paymentMethod: input.paymentMethod,
      subtotal,
      shippingFee,
      totalAmount,
      itemCount,
      status: 'confirmed',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchOrders(uid: string, isAdmin: boolean): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('buyerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({id: d.id, ...(d.data() as Omit<Order, 'id'>)}));
    return rows.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOrderItems(orderId: string): Promise<OrderItem[]> {
  const path = `orders/${orderId}/items`;
  try {
    const q = query(collection(db, 'orders', orderId, 'items'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({id: d.id, ...(d.data() as Omit<OrderItem, 'id'>)}));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
