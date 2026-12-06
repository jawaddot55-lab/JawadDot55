export type ProductCategory = 'Hoodies' | 'Tees' | 'Outerwear' | 'Bottoms' | 'Accessories';

export type ProductStatus = 'published' | 'draft';

export type OrderStatus = 'confirmed' | 'sourcing' | 'shipped' | 'delivered' | 'cancelled';

export interface Product {
  id: string;
  title: string;
  slug: string;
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
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isStarterPreview?: boolean;
}

export interface CartItem {
  product: Product;
  size: string;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  postalCode: string;
  paymentMethod: 'cod' | 'card_pending';
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  itemCount: number;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  title: string;
  size: string;
  quantity: number;
  unitPrice: number;
  imageUrl: string;
  supplierUrl: string;
}

export interface ImportedLinkResponse {
  partial: boolean;
  supplierUrl: string;
  supplierDomain: string;
  title: string;
  description: string;
  supplierCost: number | null;
  currency: string;
  imageUrl: string;
  category: ProductCategory;
  sku: string;
  notice?: string;
  error?: string;
}
