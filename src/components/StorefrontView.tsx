import {ArrowRight, Plus, Search} from 'lucide-react';
import {useMemo, useState} from 'react';
import {HERO_CAMPAIGN_IMAGE} from '../data/seedCatalog';
import type {Product, ProductCategory} from '../types';
import {ProductImage} from './ProductImage';

interface StorefrontViewProps {
  products: Product[];
  loading: boolean;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onOpenStudio: () => void;
}

const CATEGORIES: ('All' | ProductCategory)[] = [
  'All',
  'Hoodies',
  'Outerwear',
  'Bottoms',
  'Tees',
  'Accessories',
];

export function StorefrontView({
  products,
  loading,
  onSelectProduct,
  onQuickAdd,
  onOpenStudio,
}: StorefrontViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.colorway.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [products, selectedCategory, searchQuery]);

  const scrollToCollection = () => {
    document.getElementById('collection')?.scrollIntoView({behavior: 'smooth'});
  };

  return (
    <main>
      {/* Section 1: Architectural Hero Split */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-14 lg:pt-12 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div className="space-y-5">
              <p className="text-xs uppercase tracking-[0.14em] text-neutral-500 font-medium">
                JawadDot55 Studio Release · Season 04
              </p>
              <h1
                className="font-display font-bold tracking-tight text-[#111111] leading-[1.05]"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.6rem)',
                  textWrap: 'balance',
                }}
              >
                Architectural Streetwear, Direct to Doorstep
              </h1>
              <p className="text-[15px] sm:text-base text-neutral-600 leading-relaxed max-w-md">
                Heavyweight silhouettes, technical ripstop tailoring, and curated supplier garments
                published directly into the JawadDot55 online store.
              </p>
            </div>

            <div className="pt-8 space-y-6">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={scrollToCollection}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={onOpenStudio}
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-[#1d4ed8] hover:text-blue-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Upload via Dropship Link</span>
                </button>
              </div>

              <div className="pt-6 border-t border-black/10 grid grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="font-mono font-semibold text-sm text-[#111111] tabular-nums">
                    520 GSM
                  </p>
                  <p className="text-neutral-500 mt-0.5">Heavy French Terry</p>
                </div>
                <div>
                  <p className="font-mono font-semibold text-sm text-[#111111] tabular-nums">
                    $150+
                  </p>
                  <p className="text-neutral-500 mt-0.5">Free Express Ship</p>
                </div>
                <div>
                  <p className="font-mono font-semibold text-sm text-[#111111] tabular-nums">
                    COD
                  </p>
                  <p className="text-neutral-500 mt-0.5">Pay on Delivery</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative h-[340px] sm:h-[440px] lg:h-full min-h-[420px] rounded-xl overflow-hidden bg-[#eae8e3]">
              <ProductImage
                src={HERO_CAMPAIGN_IMAGE}
                alt="JawadDot55 heavyweight charcoal hoodie and ripstop utility cargo campaign"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/75 via-black/30 to-transparent text-white flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-white/80">Look 01 · Architectural Courtyard</p>
                  <p className="font-display text-lg font-semibold mt-0.5">
                    Slate Fleece &amp; Ripstop Capsule
                  </p>
                </div>
                <span className="font-mono text-xs text-white/90 tabular-nums whitespace-nowrap">
                  4 Core Silhouettes
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Featured Collection Grid */}
      <section
        id="collection"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 border-t border-black/10"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-neutral-500 font-medium">
              Current Catalog
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111111] mt-1">
              JawadDot55 Collection
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search garments or colorways..."
                aria-label="Search garments"
                className="w-full sm:w-64 pl-9 pr-3 py-2 text-sm bg-white border border-black/12 rounded-lg focus:outline-none focus:border-[#1d4ed8]"
              />
            </div>
          </div>
        </div>

        {/* Interactive Category Segmented Filter Bar */}
        <div className="flex items-center gap-1.5 p-1 bg-[#efefec] rounded-lg overflow-x-auto mb-8 w-fit max-w-full">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#111111] shadow-xs'
                    : 'text-neutral-600 hover:text-[#111111]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((n) => (
              <div key={n} className="space-y-3 animate-pulse">
                <div className="aspect-[4/3] bg-[#eae8e3] rounded-xl" />
                <div className="h-3 w-28 bg-[#eae8e3] rounded" />
                <div className="h-5 w-48 bg-[#eae8e3] rounded" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white border border-black/10 rounded-xl p-12 text-center space-y-3">
            <p className="font-display text-lg font-semibold text-[#111111]">
              No matching garments found
            </p>
            <p className="text-sm text-neutral-600 max-w-md mx-auto">
              Clear your search filter or import a new clothing item directly from a supplier link in
              the Dropship Studio.
            </p>
            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="px-4 py-2 text-xs font-medium border border-black/15 rounded-lg hover:bg-neutral-50 cursor-pointer"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={onOpenStudio}
                className="px-4 py-2 text-xs font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 cursor-pointer"
              >
                Import via Link
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              return (
                <article
                  key={product.id}
                  className="group flex flex-col bg-white border border-black/8 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="relative aspect-[4/3] w-full bg-[#f0efea] overflow-hidden cursor-pointer text-left"
                  >
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.title}
                      className="transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </button>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                        <span className="truncate">
                          {product.category} · {product.colorway}
                        </span>
                        <span className="shrink-0">
                          {outOfStock ? 'Sold Out' : `${product.sizes.length} Sizes`}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-left cursor-pointer block w-full"
                      >
                        <h3 className="text-[16px] font-semibold text-[#111111] leading-snug group-hover:text-[#1d4ed8] transition-colors line-clamp-1">
                          {product.title}
                        </h3>
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/6">
                      <span className="font-mono text-[15px] font-medium text-[#111111] tabular-nums">
                        ${product.price.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => onQuickAdd(product)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 disabled:bg-neutral-300 disabled:text-neutral-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                        <span>{outOfStock ? 'Unavailable' : 'Add to Bag'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Craftsmanship & Sourcing Architecture */}
      <section
        id="craft"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 border-t border-black/10"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-4 space-y-2">
            <p className="text-xs uppercase tracking-[0.12em] text-neutral-500 font-medium">
              Brand Standards
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#111111]">
              Built for Direct Apparel Commerce
            </h2>
          </div>

          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-8">
            <div className="space-y-2">
              <p className="font-mono text-xs text-neutral-500">01.</p>
              <h3 className="text-sm font-semibold text-[#111111]">
                Verified Textile Spec
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Every core JawadDot55 release specifies exact fabric GSM, wash finish, and garment
                measurements before listing.
              </p>
            </div>
            <div className="space-y-2">
              <p className="font-mono text-xs text-neutral-500">02.</p>
              <h3 className="text-sm font-semibold text-[#111111]">
                Instant Link Sourcing
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Paste any supplier product link in the Dropship Studio to extract imagery, cost, and
                metadata directly into your live storefront.
              </p>
            </div>
            <div className="space-y-2">
              <p className="font-mono text-xs text-neutral-500">03.</p>
              <h3 className="text-sm font-semibold text-[#111111]">
                Transparent Fulfillment
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Customers check out with Cash on Delivery or card invoice and track fulfillment from
                supplier sourcing to doorstep delivery.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
