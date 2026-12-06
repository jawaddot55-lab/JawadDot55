import type {User} from 'firebase/auth';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  Loader2,
  LogIn,
  LogOut,
  PackagePlus,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {useCallback, useEffect, useState, type FormEvent} from 'react';
import {STUDIO_ASSET_IMAGES} from '../data/seedCatalog';
import {isStoreAdminUser, signInWithGoogle, signOutAccount} from '../firebase';
import {
  ALLOWED_SIZES,
  deleteProductFromStore,
  fetchManageableProducts,
  saveProductToStore,
  seedStarterCapsule,
} from '../services/firestoreService';
import type {
  ImportedLinkResponse,
  Product,
  ProductCategory,
  ProductStatus,
} from '../types';
import {ProductImage} from './ProductImage';

interface DropshipStudioViewProps {
  user: User | null;
  authReady: boolean;
  onCatalogUpdated: () => Promise<void>;
  onGoToStorefront: () => void;
}

const CATEGORY_OPTIONS: ProductCategory[] = [
  'Hoodies',
  'Outerwear',
  'Bottoms',
  'Tees',
  'Accessories',
];

export function DropshipStudioView({
  user,
  authReady,
  onCatalogUpdated,
  onGoToStorefront,
}: DropshipStudioViewProps) {
  const isAdmin = isStoreAdminUser(user);

  // Link Importer State
  const [linkInput, setLinkInput] = useState('');
  const [importing, setImporting] = useState(false);
  const [importNotice, setImportNotice] = useState('');
  const [importError, setImportError] = useState('');

  // Product Editor State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Hoodies');
  const [colorway, setColorway] = useState('Obsidian');
  const [sku, setSku] = useState('JD55-DS-101');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(STUDIO_ASSET_IMAGES[0].url);
  const [supplierUrl, setSupplierUrl] = useState('');
  const [supplierDomain, setSupplierDomain] = useState('JawadDot55 Studio');
  const [costPrice, setCostPrice] = useState<number>(28);
  const [markupPct, setMarkupPct] = useState<number>(125);
  const [retailPrice, setRetailPrice] = useState<number>(63);
  const [stock, setStock] = useState<number>(25);
  const [sizes, setSizes] = useState<string[]>(['S', 'M', 'L', 'XL']);
  const [status, setStatus] = useState<ProductStatus>('published');
  const [featured, setFeatured] = useState<boolean>(false);

  // Saving & Catalog List State
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [managedProducts, setManagedProducts] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const loadManagedCatalog = useCallback(async () => {
    if (!user) {
      setManagedProducts([]);
      return;
    }
    setLoadingCatalog(true);
    try {
      const items = await fetchManageableProducts(user.uid, isAdmin);
      setManagedProducts(items);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not load catalog items.');
    } finally {
      setLoadingCatalog(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (authReady) {
      void loadManagedCatalog();
    }
  }, [authReady, loadManagedCatalog]);

  const handleCostOrMarkupChange = (newCost: number, newMarkup: number) => {
    const safeCost = Math.max(0, newCost);
    const safeMarkup = Math.max(0, newMarkup);
    setCostPrice(safeCost);
    setMarkupPct(safeMarkup);
    const computedRetail = Math.max(1, Math.round(safeCost * (1 + safeMarkup / 100) * 100) / 100);
    setRetailPrice(computedRetail);
  };

  const handleDirectRetailChange = (newRetail: number) => {
    const safeRetail = Math.max(1, newRetail);
    setRetailPrice(safeRetail);
    if (costPrice > 0) {
      setMarkupPct(Math.round(((safeRetail - costPrice) / costPrice) * 100));
    }
  };

  const toggleSize = (sizeVal: string) => {
    setSizes((prev) => {
      if (prev.includes(sizeVal)) {
        return prev.length > 1 ? prev.filter((s) => s !== sizeVal) : prev;
      }
      if (prev.length >= 10) return prev;
      return [...prev, sizeVal];
    });
  };

  const resetForm = () => {
    setEditingProduct(null);
    setTitle('');
    setCategory('Hoodies');
    setColorway('Obsidian');
    setSku(`JD55-${Math.random().toString(36).slice(2, 6).toUpperCase()}`);
    setDescription('');
    setImageUrl(STUDIO_ASSET_IMAGES[0].url);
    setSupplierUrl('');
    setSupplierDomain('JawadDot55 Studio');
    setCostPrice(28);
    setMarkupPct(125);
    setRetailPrice(63);
    setStock(25);
    setSizes(['S', 'M', 'L', 'XL']);
    setStatus('published');
    setFeatured(false);
    setImportNotice('');
    setImportError('');
    setSaveMessage('');
    setSaveError('');
  };

  const handleImportLink = async (e: FormEvent) => {
    e.preventDefault();
    const raw = linkInput.trim();
    if (!raw) return;

    setImporting(true);
    setImportError('');
    setImportNotice('');
    setSaveMessage('');
    setEditingProduct(null);

    try {
      const response = await fetch('/api/import-link', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({url: raw}),
      });
      const data = (await response.json()) as ImportedLinkResponse;
      if (!response.ok || data.error) {
        setImportError(data.error || 'Could not import this product link.');
        return;
      }

      setTitle(data.title || 'Imported Apparel Piece');
      setCategory(data.category || 'Hoodies');
      setDescription(
        data.description ||
          'Curated supplier garment imported directly to the JawadDot55 storefront.',
      );
      setSupplierUrl(data.supplierUrl || raw);
      setSupplierDomain(data.supplierDomain || 'Supplier Direct');
      setSku(data.sku || `JD55-${Math.random().toString(36).slice(2, 6).toUpperCase()}`);
      setImageUrl(data.imageUrl || STUDIO_ASSET_IMAGES[0].url);

      const detectedCost = data.supplierCost ?? 28;
      handleCostOrMarkupChange(detectedCost, markupPct || 125);

      if (data.notice) {
        setImportNotice(data.notice);
      } else {
        setImportNotice(
          `Extracted product metadata from ${data.supplierDomain}. Review pricing and sizes before publishing.`,
        );
      }
    } catch {
      setImportError('Network error while contacting the server link importer.');
    } finally {
      setImporting(false);
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError('');
    setSaveMessage('');

    if (!user) {
      setSaveError('Sign in with Google above to publish products to the live storefront.');
      return;
    }

    if (title.trim().length < 2) {
      setSaveError('Product title must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      await saveProductToStore(
        {
          title,
          category,
          description,
          price: retailPrice,
          costPrice,
          currency: 'USD',
          imageUrl,
          supplierUrl,
          supplierDomain,
          sku,
          sizes,
          colorway,
          stock,
          status,
          featured,
        },
        user.uid,
        editingProduct,
      );

      setSaveMessage(
        editingProduct
          ? `Updated "${title}" in JawadDot55 catalog.`
          : `Published "${title}" to JawadDot55 storefront.`,
      );
      setEditingProduct(null);
      await Promise.all([loadManagedCatalog(), onCatalogUpdated()]);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditRow = (prod: Product) => {
    setEditingProduct(prod);
    setTitle(prod.title);
    setCategory(prod.category);
    setColorway(prod.colorway);
    setSku(prod.sku);
    setDescription(prod.description);
    setImageUrl(prod.imageUrl);
    setSupplierUrl(prod.supplierUrl);
    setSupplierDomain(prod.supplierDomain);
    setCostPrice(prod.costPrice);
    setRetailPrice(prod.price);
    setMarkupPct(
      prod.costPrice > 0 ? Math.round(((prod.price - prod.costPrice) / prod.costPrice) * 100) : 100,
    );
    setStock(prod.stock);
    setSizes(prod.sizes);
    setStatus(prod.status);
    setFeatured(prod.featured);
    setSaveMessage('');
    setSaveError('');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleToggleStatus = async (prod: Product) => {
    if (!user) return;
    const nextStatus: ProductStatus = prod.status === 'published' ? 'draft' : 'published';
    try {
      await saveProductToStore(
        {
          title: prod.title,
          category: prod.category,
          description: prod.description,
          price: prod.price,
          costPrice: prod.costPrice,
          currency: prod.currency,
          imageUrl: prod.imageUrl,
          supplierUrl: prod.supplierUrl,
          supplierDomain: prod.supplierDomain,
          sku: prod.sku,
          sizes: prod.sizes,
          colorway: prod.colorway,
          stock: prod.stock,
          status: nextStatus,
          featured: prod.featured,
        },
        user.uid,
        prod,
      );
      await Promise.all([loadManagedCatalog(), onCatalogUpdated()]);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to update visibility.');
    }
  };

  const handleDeleteRow = async (prod: Product) => {
    try {
      await deleteProductFromStore(prod.id);
      if (editingProduct?.id === prod.id) {
        resetForm();
      }
      await Promise.all([loadManagedCatalog(), onCatalogUpdated()]);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  const handleSeedStarter = async () => {
    if (!user) return;
    setSeeding(true);
    setSaveError('');
    try {
      await seedStarterCapsule(user.uid);
      setSaveMessage('Starter 4-piece JawadDot55 capsule added to your live Firestore catalog.');
      await Promise.all([loadManagedCatalog(), onCatalogUpdated()]);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to import starter capsule.');
    } finally {
      setSeeding(false);
    }
  };

  const profitPerUnit = Math.round((retailPrice - costPrice) * 100) / 100;
  const marginPct =
    retailPrice > 0 ? Math.round(((retailPrice - costPrice) / retailPrice) * 100) : 0;

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Studio Workspace Header & Account Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-black/10">
        <div>
          <p className="text-xs uppercase tracking-[0.12em] text-neutral-500 font-medium">
            Merchant Workspace · JawadDot55
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111111] mt-1">
            Dropshipping Link Product Studio
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user ? (
            <>
              <div className="text-right text-xs">
                <p className="font-medium text-[#111111]">{user.email}</p>
                <p className="text-neutral-500">
                  {isAdmin ? 'Store Owner (Full Catalog Admin)' : 'Merchant Account'}
                </p>
              </div>
              {managedProducts.length === 0 && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeedStarter()}
                  className="px-3.5 py-2 text-xs font-medium border border-black/15 bg-white rounded-lg hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
                >
                  {seeding ? 'Adding Capsule...' : 'Import 4-Piece Starter Capsule'}
                </button>
              )}
              <button
                type="button"
                onClick={() => void signOutAccount()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-black/15 bg-white rounded-lg hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1d4ed8] text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign in with Google to Publish</span>
            </button>
          )}
        </div>
      </div>

      {/* Step 1: Dropshipping Link Importer */}
      <section className="bg-white border border-black/10 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#111111]">
              01. Import Product from Supplier Link
            </h2>
            <p className="text-sm text-neutral-600">
              Paste a direct clothing product URL from any supplier or storefront to pull title,
              imagery, description, and wholesale price.
            </p>
          </div>
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-[#111111] cursor-pointer self-start sm:self-center"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Form</span>
          </button>
        </div>

        <form onSubmit={handleImportLink} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Link2
              className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              type="url"
              required
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              placeholder="https://supplier-store.com/products/heavyweight-boxy-hoodie"
              aria-label="Supplier product URL"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#f8f8f7] border border-black/12 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
            />
          </div>
          <button
            type="submit"
            disabled={importing}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 disabled:bg-neutral-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {importing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Fetching Link...</span>
              </>
            ) : (
              <span>Fetch Product Link</span>
            )}
          </button>
        </form>

        {importNotice && (
          <p className="text-xs text-[#1d4ed8] bg-blue-50 border border-blue-200 rounded-lg px-3.5 py-2.5">
            {importNotice}
          </p>
        )}
        {importError && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
            {importError}
          </p>
        )}
      </section>

      {/* Step 2: Product Launch & Margin Editor */}
      <form
        onSubmit={handleSaveProduct}
        className="bg-white border border-black/10 rounded-xl p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/8 pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#111111]">
              {editingProduct
                ? `02. Edit Listing: ${editingProduct.title}`
                : '02. Configure JawadDot55 Listing & Margin'}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Source: {supplierDomain}
              {supplierUrl ? ` · Linked URL attached` : ' · Direct Studio Entry'}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToStorefront}
            className="text-xs font-medium text-[#1d4ed8] hover:underline cursor-pointer"
          >
            Preview Live Storefront
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Media Preview & Studio Assets */}
          <div className="lg:col-span-5 space-y-4">
            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#f0efea] border border-black/8">
              <ProductImage src={imageUrl} alt={title || 'Garment preview'} />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-neutral-700">
                Product Image URL
              </label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... or choose studio image below"
                className="w-full px-3 py-2 text-xs font-mono border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-neutral-600">
                Or select JawadDot55 studio photography:
              </p>
              <div className="grid grid-cols-2 gap-2">
                {STUDIO_ASSET_IMAGES.map((asset) => (
                  <button
                    key={asset.url}
                    type="button"
                    onClick={() => setImageUrl(asset.url)}
                    className={`px-2.5 py-1.5 text-left text-xs rounded-lg border transition-colors truncate cursor-pointer ${
                      imageUrl === asset.url
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : 'border-black/12 bg-[#f8f8f7] text-neutral-700 hover:border-black/30'
                    }`}
                  >
                    {asset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Core Metadata, Margin Calculator & Sizes */}
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-medium text-neutral-700">
                  Garment Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 500GSM Boxy Drop-Shoulder Hoodie"
                  className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-700">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProductCategory)}
                  className="w-full px-3 py-2 text-sm bg-white border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
                >
                  {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-700">Colorway</label>
                <input
                  type="text"
                  required
                  value={colorway}
                  onChange={(e) => setColorway(e.target.value)}
                  placeholder="Slate Charcoal"
                  className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-700">SKU</label>
                <input
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-700">
                  Available Stock Units
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={stock}
                  onChange={(e) => setStock(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
                />
              </div>
            </div>

            {/* Dropship Margin & Pricing Module */}
            <div className="p-4 bg-[#f8f8f7] border border-black/8 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#111111]">
                  Dropship Margin Calculator
                </span>
                <span className="font-mono text-xs text-neutral-600 tabular-nums">
                  Profit: ${profitPerUnit.toFixed(2)} / unit ({marginPct}% margin)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs text-neutral-600">Supplier Cost ($)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={costPrice}
                    onChange={(e) => handleCostOrMarkupChange(Number(e.target.value), markupPct)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs text-neutral-600">Markup (%)</label>
                  <input
                    type="number"
                    min={0}
                    step="5"
                    value={markupPct}
                    onChange={(e) => handleCostOrMarkupChange(costPrice, Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs text-neutral-600">Store Retail Price ($)</label>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    required
                    value={retailPrice}
                    onChange={(e) => handleDirectRetailChange(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono font-semibold tabular-nums bg-white border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
                  />
                </div>
              </div>
            </div>

            {/* Size Matrix */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-neutral-700">Available Sizes (max 10)</span>
                <span className="text-neutral-500">{sizes.length} selected</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALLOWED_SIZES.map((sz) => {
                  const active = sizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => toggleSize(sz)}
                      className={`px-2.5 py-1.5 text-xs font-mono rounded-md border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-neutral-700 border-black/15 hover:border-black/40'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-neutral-700">
                Editorial &amp; Fabric Notes
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe garment GSM weight, fit block, hardware, and care details..."
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
              />
            </div>

            {/* Visibility & Submit */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-black/8">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-1 p-1 bg-[#f0efea] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setStatus('published')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      status === 'published'
                        ? 'bg-white text-[#111111] shadow-xs'
                        : 'text-neutral-600'
                    }`}
                  >
                    Publish Live
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus('draft')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      status === 'draft'
                        ? 'bg-white text-[#111111] shadow-xs'
                        : 'text-neutral-600'
                    }`}
                  >
                    Save Draft
                  </button>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="rounded border-neutral-300"
                  />
                  <span>Featured Piece</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1d4ed8] text-white rounded-lg hover:bg-blue-700 disabled:bg-neutral-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <PackagePlus className="w-4 h-4" />
                <span>
                  {saving
                    ? 'Saving...'
                    : editingProduct
                      ? 'Save Product Changes'
                      : status === 'published'
                        ? 'Publish to JawadDot55'
                        : 'Save Draft Listing'}
                </span>
              </button>
            </div>

            {saveMessage && (
              <div className="flex items-center justify-between gap-3 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveMessage}</span>
                </span>
                <button
                  type="button"
                  onClick={onGoToStorefront}
                  className="font-semibold underline cursor-pointer shrink-0"
                >
                  Open Storefront
                </button>
              </div>
            )}

            {saveError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {saveError}
              </p>
            )}
          </div>
        </div>
      </form>

      {/* Step 3: Live Catalog & Dropship Inventory Table */}
      <section className="bg-white border border-black/10 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-black/8 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#111111]">
              03. Uploaded &amp; Dropshipped Catalog
            </h2>
            <p className="text-xs text-neutral-500">
              Manage published storefront items, supplier links, and pricing margins.
            </p>
          </div>
          <span className="font-mono text-xs text-neutral-500 tabular-nums">
            {managedProducts.length} Listings
          </span>
        </div>

        {!user ? (
          <div className="p-8 text-center text-sm text-neutral-600 space-y-3">
            <p>Sign in with Google to view and manage your uploaded JawadDot55 listings.</p>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2 text-xs font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 cursor-pointer"
            >
              Sign in with Google
            </button>
          </div>
        ) : loadingCatalog ? (
          <div className="p-8 text-sm text-neutral-500">Loading catalog inventory...</div>
        ) : managedProducts.length === 0 ? (
          <div className="p-8 text-center text-sm text-neutral-600 space-y-3">
            <p>
              No saved listings yet. Import a product link above or load the 4-piece JawadDot55
              starter capsule.
            </p>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedStarter()}
              className="px-4 py-2 text-xs font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 cursor-pointer"
            >
              {seeding ? 'Importing Capsule...' : 'Import 4-Piece Starter Capsule'}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-black/8 text-xs text-neutral-500 bg-[#f8f8f7]">
                  <th className="py-3 px-4 font-medium">Product</th>
                  <th className="py-3 px-4 font-medium">Source</th>
                  <th className="py-3 px-4 font-medium text-right">Cost</th>
                  <th className="py-3 px-4 font-medium text-right">Retail</th>
                  <th className="py-3 px-4 font-medium text-right">Margin</th>
                  <th className="py-3 px-4 font-medium text-right">Stock</th>
                  <th className="py-3 px-4 font-medium">Visibility</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/6">
                {managedProducts.map((prod) => {
                  const rowMargin =
                    prod.price > 0
                      ? Math.round(((prod.price - prod.costPrice) / prod.price) * 100)
                      : 0;
                  return (
                    <tr key={prod.id} className="hover:bg-[#fafaf8]">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-md overflow-hidden bg-[#f0efea] shrink-0">
                            <ProductImage src={prod.imageUrl} alt={prod.title} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-[#111111] truncate max-w-[220px]">
                              {prod.title}
                            </p>
                            <p className="text-xs text-neutral-500 font-mono">
                              {prod.sku} · {prod.category}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-neutral-600">
                        {prod.supplierUrl ? (
                          <a
                            href={prod.supplierUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1d4ed8] hover:underline"
                          >
                            <span>{prod.supplierDomain}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span>{prod.supplierDomain}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-neutral-600">
                        ${prod.costPrice.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#111111]">
                        ${prod.price.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                        {rowMargin}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-neutral-700">
                        {prod.stock}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span
                          className={
                            prod.status === 'published'
                              ? 'text-emerald-700 font-medium'
                              : 'text-neutral-500'
                          }
                        >
                          {prod.status === 'published' ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEditRow(prod)}
                            title="Edit product"
                            aria-label={`Edit ${prod.title}`}
                            className="p-1.5 text-neutral-600 hover:text-[#111111] rounded hover:bg-neutral-100 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleStatus(prod)}
                            title={
                              prod.status === 'published'
                                ? 'Unpublish to Draft'
                                : 'Publish to Storefront'
                            }
                            aria-label={`Toggle publish status for ${prod.title}`}
                            className="p-1.5 text-neutral-600 hover:text-[#1d4ed8] rounded hover:bg-neutral-100 cursor-pointer"
                          >
                            {prod.status === 'published' ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteRow(prod)}
                            title="Delete listing"
                            aria-label={`Delete ${prod.title}`}
                            className="p-1.5 text-neutral-500 hover:text-red-600 rounded hover:bg-neutral-100 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
