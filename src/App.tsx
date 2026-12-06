import {onAuthStateChanged, type User} from 'firebase/auth';
import {useCallback, useEffect, useState} from 'react';
import {CartDrawer} from './components/CartDrawer';
import {DropshipStudioView} from './components/DropshipStudioView';
import {ErrorBoundary} from './components/ErrorBoundary';
import {Header, type ActiveView} from './components/Header';
import {OrdersView} from './components/OrdersView';
import {ProductDetailModal} from './components/ProductDetailModal';
import {StorefrontView} from './components/StorefrontView';
import {STARTER_CAPSULE_PRODUCTS} from './data/seedCatalog';
import {auth} from './firebase';
import {fetchPublishedProducts} from './services/firestoreService';
import type {CartItem, Product} from './types';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('storefront');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadStoreCatalog = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const liveItems = await fetchPublishedProducts();
      if (liveItems.length > 0) {
        setProducts(liveItems);
      } else {
        setProducts(
          STARTER_CAPSULE_PRODUCTS.map((item) => ({
            ...item,
            createdBy: 'starter',
          })),
        );
      }
    } catch {
      setProducts(
        STARTER_CAPSULE_PRODUCTS.map((item) => ({
          ...item,
          createdBy: 'starter',
        })),
      );
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    void loadStoreCatalog();
  }, [loadStoreCatalog]);

  const handleNavigate = (view: ActiveView, anchorId?: string) => {
    setActiveView(view);
    if (anchorId) {
      setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({behavior: 'smooth'});
      }, 60);
    } else {
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  };

  const handleAddToBag = (product: Product, size: string) => {
    setCartItems((prev) => {
      const idx = prev.findIndex(
        (entry) => entry.product.id === product.id && entry.size === size,
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {...next[idx], quantity: next[idx].quantity + 1};
        return next;
      }
      return [...prev, {product, size, quantity: 1}];
    });
    setBagOpen(true);
  };

  const handleQuickAdd = (product: Product) => {
    const defaultSize = product.sizes[0] || 'M';
    handleAddToBag(product, defaultSize);
  };

  const handleUpdateQty = (productId: string, size: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((entry) =>
          entry.product.id === productId && entry.size === size
            ? {...entry, quantity: entry.quantity + delta}
            : entry,
        )
        .filter((entry) => entry.quantity > 0),
    );
  };

  const handleRemoveItem = (productId: string, size: string) => {
    setCartItems((prev) =>
      prev.filter((entry) => !(entry.product.id === productId && entry.size === size)),
    );
  };

  const bagCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#f8f8f7] text-[#111111]">
        <Header
          activeView={activeView}
          onNavigate={handleNavigate}
          bagCount={bagCount}
          onOpenBag={() => setBagOpen(true)}
        />

        <div className="flex-1">
          {activeView === 'storefront' && (
            <StorefrontView
              products={products}
              loading={loadingProducts}
              onSelectProduct={setSelectedProduct}
              onQuickAdd={handleQuickAdd}
              onOpenStudio={() => handleNavigate('studio')}
            />
          )}

          {activeView === 'studio' && (
            <DropshipStudioView
              user={user}
              authReady={authReady}
              onCatalogUpdated={loadStoreCatalog}
              onGoToStorefront={() => handleNavigate('storefront', 'collection')}
            />
          )}

          {activeView === 'orders' && (
            <OrdersView user={user} authReady={authReady} />
          )}
        </div>

        <footer className="border-t border-black/10 bg-white">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-500">
            <div className="flex items-center gap-3">
              <span className="font-display font-semibold text-sm text-[#111111]">
                JawadDot55
              </span>
              <span aria-hidden="true">·</span>
              <span>Contemporary Apparel &amp; Direct Link Sourcing</span>
            </div>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => handleNavigate('storefront', 'collection')}
                className="hover:text-[#111111] cursor-pointer"
              >
                Shop Collection
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('studio')}
                className="hover:text-[#111111] cursor-pointer"
              >
                Dropship Link Studio
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('orders')}
                className="hover:text-[#111111] cursor-pointer"
              >
                Order Tracking
              </button>
              <span>© 2026 JawadDot55</span>
            </div>
          </div>
        </footer>

        <ProductDetailModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToBag={handleAddToBag}
        />

        <CartDrawer
          open={bagOpen}
          onClose={() => setBagOpen(false)}
          items={cartItems}
          user={user}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onClearBag={() => setCartItems([])}
          onOrderCreated={() => undefined}
          onViewOrders={() => handleNavigate('orders')}
        />
      </div>
    </ErrorBoundary>
  );
}
