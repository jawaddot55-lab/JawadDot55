import type {User} from 'firebase/auth';
import {CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X} from 'lucide-react';
import {useEffect, useState, type FormEvent} from 'react';
import {signInWithGoogle} from '../firebase';
import {placeCustomerOrder} from '../services/firestoreService';
import type {CartItem, Order} from '../types';
import {ProductImage} from './ProductImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  user: User | null;
  onUpdateQty: (productId: string, size: string, delta: number) => void;
  onRemoveItem: (productId: string, size: string) => void;
  onClearBag: () => void;
  onOrderCreated: (order: Order) => void;
  onViewOrders: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  user,
  onUpdateQty,
  onRemoveItem,
  onClearBag,
  onOrderCreated,
  onViewOrders,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'card_pending'>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.displayName || '');
      setCustomerEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  if (!open) return null;

  const subtotal =
    Math.round(items.reduce((sum, item) => sum + item.product.price * item.quantity, 0) * 100) /
    100;
  const shippingFee = items.length === 0 ? 0 : subtotal >= 150 ? 0 : 12;
  const totalAmount = Math.round((subtotal + shippingFee) * 100) / 100;
  const remainingForFreeShipping = Math.max(0, Math.round((150 - subtotal) * 100) / 100);

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      setErrorMsg('Please sign in with Google before confirming your order.');
      return;
    }

    if (items.length === 0) return;

    if (
      customerName.trim().length < 2 ||
      customerEmail.trim().length < 3 ||
      customerPhone.trim().length < 5 ||
      shippingAddress.trim().length < 5 ||
      postalCode.trim().length < 2
    ) {
      setErrorMsg('Please complete all delivery and contact fields.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await placeCustomerOrder(
        {
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          postalCode,
          paymentMethod,
        },
        items,
        user.uid,
      );
      setConfirmedOrder(order);
      onClearBag();
      onOrderCreated(order);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to place order right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmedOrder(null);
    setErrorMsg('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      onClick={handleClose}
    >
      <aside
        className="w-full max-w-md bg-[#f8f8f7] h-full flex flex-col border-l border-black/10 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-white border-b border-black/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#111111]" strokeWidth={1.75} />
            <h2 className="font-display text-lg font-semibold text-[#111111]">
              Shopping Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bag"
            className="p-2 text-neutral-500 hover:text-[#111111] rounded-lg hover:bg-neutral-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {confirmedOrder ? (
            <div className="bg-white border border-black/10 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-emerald-700">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span className="text-sm font-semibold">
                  Order {confirmedOrder.orderNumber} Confirmed — Preparing Shipment
                </span>
              </div>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Thank you, {confirmedOrder.customerName}. Your order of{' '}
                <span className="font-mono font-medium text-[#111111] tabular-nums">
                  {confirmedOrder.itemCount}
                </span>{' '}
                {confirmedOrder.itemCount === 1 ? 'item' : 'items'} totaling{' '}
                <span className="font-mono font-medium text-[#111111] tabular-nums">
                  ${confirmedOrder.totalAmount.toFixed(2)}
                </span>{' '}
                is queued for fulfillment (
                {confirmedOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Card Invoice'}).
              </p>
              <div className="pt-2 border-t border-black/8 text-xs text-neutral-600 space-y-1">
                <p>
                  <span className="text-neutral-500">Ship to:</span>{' '}
                  {confirmedOrder.shippingAddress}, {confirmedOrder.postalCode}
                </p>
                <p>
                  <span className="text-neutral-500">Contact:</span> {confirmedOrder.customerPhone}
                </p>
              </div>
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onViewOrders();
                  }}
                  className="flex-1 px-4 py-2.5 text-xs font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 cursor-pointer"
                >
                  Track Order
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2.5 text-xs font-medium border border-black/15 rounded-lg hover:bg-neutral-50 cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white border border-black/10 rounded-xl p-10 text-center space-y-3">
              <p className="font-display text-lg font-semibold text-[#111111]">
                Your bag is empty
              </p>
              <p className="text-sm text-neutral-600">
                Add garments from the JawadDot55 collection to review delivery and checkout.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2.5 text-xs font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 cursor-pointer"
              >
                Browse Apparel
              </button>
            </div>
          ) : (
            <>
              <div className="bg-white border border-black/8 rounded-lg px-4 py-3 text-xs text-neutral-600">
                {remainingForFreeShipping === 0 ? (
                  <span className="font-medium text-[#111111]">
                    Complimentary express shipping unlocked on this order.
                  </span>
                ) : (
                  <span>
                    Add{' '}
                    <span className="font-mono font-semibold text-[#111111] tabular-nums">
                      ${remainingForFreeShipping.toFixed(2)}
                    </span>{' '}
                    more for free express shipping ($150+ threshold).
                  </span>
                )}
              </div>

              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={`${item.product.id}_${item.size}`}
                    className="bg-white border border-black/8 rounded-xl p-3.5 flex gap-3.5"
                  >
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#f0efea] shrink-0">
                      <ProductImage src={item.product.imageUrl} alt={item.product.title} />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[#111111] truncate">
                            {item.product.title}
                          </h3>
                          <p className="text-xs text-neutral-500 mt-0.5">
                            Size {item.size} · {item.product.colorway}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.product.id, item.size)}
                          aria-label={`Remove ${item.product.title}`}
                          className="p-1 text-neutral-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="inline-flex items-center border border-black/12 rounded-md">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.size, -1)}
                            aria-label="Decrease quantity"
                            className="p-1.5 text-neutral-600 hover:text-[#111111] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-mono tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.size, 1)}
                            aria-label="Increase quantity"
                            className="p-1.5 text-neutral-600 hover:text-[#111111] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="font-mono text-sm font-medium text-[#111111] tabular-nums">
                          ${(item.product.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <form onSubmit={handleCheckout} className="bg-white border border-black/10 rounded-xl p-5 space-y-4">
                <div className="space-y-1">
                  <h3 className="font-display text-base font-semibold text-[#111111]">
                    Delivery &amp; Payment
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Cash on Delivery available with verified recipient details.
                  </p>
                </div>

                {!user && (
                  <div className="p-3.5 bg-[#f4f4f1] border border-black/10 rounded-lg space-y-2.5">
                    <p className="text-xs text-neutral-700">
                      Sign in with Google to verify your account and save order tracking.
                    </p>
                    <button
                      type="button"
                      onClick={() => void signInWithGoogle()}
                      className="w-full py-2 px-3 text-xs font-medium bg-[#1d4ed8] text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
                    >
                      Sign in with Google
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 p-1 bg-[#f0efea] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'bg-white text-[#111111] shadow-xs'
                        : 'text-neutral-600 hover:text-[#111111]'
                    }`}
                  >
                    Cash on Delivery
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card_pending')}
                    className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      paymentMethod === 'card_pending'
                        ? 'bg-white text-[#111111] shadow-xs'
                        : 'text-neutral-600 hover:text-[#111111]'
                    }`}
                  >
                    Card Invoice
                  </button>
                </div>

                <div className="space-y-3">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full px-3 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="Email Address"
                      className="w-full px-3 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
                    />
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Phone Number"
                      className="w-full px-3 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Street Address, Apartment, City"
                    className="w-full px-3 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
                  />
                  <input
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="Postal / ZIP Code"
                    className="w-full px-3 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {errorMsg}
                  </p>
                )}

                <div className="pt-3 border-t border-black/10 space-y-1.5 text-sm">
                  <div className="flex justify-between text-neutral-600">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-neutral-600">
                    <span>Shipping</span>
                    <span className="font-mono tabular-nums">
                      {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#111111] pt-1.5 border-t border-black/8">
                    <span>Total Due</span>
                    <span className="font-mono tabular-nums">${totalAmount.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !user}
                  className="w-full py-3 px-4 text-sm font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 disabled:bg-neutral-300 disabled:text-neutral-500 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {submitting
                    ? 'Confirming Order...'
                    : `Place Order · $${totalAmount.toFixed(2)}`}
                </button>
              </form>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
