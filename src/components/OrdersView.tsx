import type {User} from 'firebase/auth';
import {ChevronDown, ChevronUp, ExternalLink, LogIn} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import {isStoreAdminUser, signInWithGoogle} from '../firebase';
import {
  fetchOrderItems,
  fetchOrders,
  updateOrderStatus,
} from '../services/firestoreService';
import type {Order, OrderItem, OrderStatus} from '../types';
import {ProductImage} from './ProductImage';

interface OrdersViewProps {
  user: User | null;
  authReady: boolean;
}

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  confirmed: 'Confirmed — Preparing Shipment',
  sourcing: 'Sourcing from Supplier',
  shipped: 'Shipped in Transit',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const ADMIN_STATUS_OPTIONS: OrderStatus[] = [
  'confirmed',
  'sourcing',
  'shipped',
  'delivered',
  'cancelled',
];

export function OrdersView({user, authReady}: OrdersViewProps) {
  const isAdmin = isStoreAdminUser(user);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [orderItemsById, setOrderItemsById] = useState<Record<string, OrderItem[]>>({});

  const loadOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const list = await fetchOrders(user.uid, isAdmin);
      setOrders(list);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to fetch orders.');
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (authReady) {
      void loadOrders();
    }
  }, [authReady, loadOrders]);

  const toggleExpand = async (orderId: string) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null);
      return;
    }
    setExpandedOrderId(orderId);
    if (!orderItemsById[orderId]) {
      try {
        const items = await fetchOrderItems(orderId);
        setOrderItemsById((prev) => ({...prev, [orderId]: items}));
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not load order items.');
      }
    }
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      await updateOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? {...o, status: nextStatus} : o)),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update order status.');
    }
  };

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="pb-6 border-b border-black/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.12em] text-neutral-500 font-medium">
            {isAdmin ? 'Store Fulfillment Queue' : 'Customer Order Tracking'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111111] mt-1">
            JawadDot55 Orders
          </h1>
        </div>
        {user && (
          <p className="text-xs text-neutral-600">
            Signed in as <span className="font-medium text-[#111111]">{user.email}</span>
          </p>
        )}
      </div>

      {!user ? (
        <div className="bg-white border border-black/10 rounded-xl p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#111111]">
            Sign in to view your orders
          </h2>
          <p className="text-sm text-neutral-600 max-w-md mx-auto">
            Your order history, shipping address, and supplier tracking details are private to your
            verified account.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in with Google</span>
          </button>
        </div>
      ) : loading ? (
        <div className="bg-white border border-black/10 rounded-xl p-8 text-sm text-neutral-500">
          Loading orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-black/10 rounded-xl p-10 text-center space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#111111]">
            No orders placed yet
          </h2>
          <p className="text-sm text-neutral-600">
            Items checked out from your Shopping Bag will appear here with fulfillment progress.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {errorMsg && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
              {errorMsg}
            </p>
          )}

          {orders.map((order) => {
            const expanded = expandedOrderId === order.id;
            const items = orderItemsById[order.id] || [];
            return (
              <section
                key={order.id}
                className="bg-white border border-black/10 rounded-xl overflow-hidden"
              >
                <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                      <span className="font-mono font-semibold text-sm text-[#111111]">
                        {order.orderNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Card Invoice'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {order.itemCount} {order.itemCount === 1 ? 'unit' : 'units'}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#111111]">
                      {ORDER_STATUS_LABELS[order.status]}
                    </p>
                    <p className="text-xs text-neutral-600">
                      {order.customerName} · {order.shippingAddress}, {order.postalCode}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-base font-semibold text-[#111111] tabular-nums">
                      ${order.totalAmount.toFixed(2)}
                    </span>

                    {isAdmin ? (
                      <select
                        value={order.status}
                        onChange={(e) =>
                          void handleStatusChange(order.id, e.target.value as OrderStatus)
                        }
                        aria-label={`Update status for ${order.orderNumber}`}
                        className="px-3 py-1.5 text-xs bg-[#f8f8f7] border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
                      >
                        {ADMIN_STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st.charAt(0).toUpperCase() + st.slice(1)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      order.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => void handleStatusChange(order.id, 'cancelled')}
                          className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      onClick={() => void toggleExpand(order.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-black/15 rounded-lg hover:bg-neutral-50 cursor-pointer"
                    >
                      <span>{expanded ? 'Hide Items' : 'View Items'}</span>
                      {expanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="border-t border-black/8 bg-[#f8f8f7] px-5 py-4 space-y-3">
                    {items.length === 0 ? (
                      <p className="text-xs text-neutral-500">Loading order line items...</p>
                    ) : (
                      items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-4 bg-white border border-black/8 rounded-lg p-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-12 h-12 rounded-md overflow-hidden bg-[#f0efea] shrink-0">
                              <ProductImage src={item.imageUrl} alt={item.title} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#111111] truncate">
                                {item.title}
                              </p>
                              <p className="text-xs text-neutral-500 font-mono tabular-nums">
                                Size {item.size} × {item.quantity} · ${item.unitPrice.toFixed(2)}
                              </p>
                            </div>
                          </div>

                          {item.supplierUrl && (
                            <a
                              href={item.supplierUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1d4ed8] hover:underline shrink-0"
                            >
                              <span>Supplier Link</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
