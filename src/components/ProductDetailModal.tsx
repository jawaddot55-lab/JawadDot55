import {ExternalLink, ShoppingBag, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {Product} from '../types';
import {ProductImage} from './ProductImage';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToBag: (product: Product, size: string) => void;
}

export function ProductDetailModal({product, onClose, onAddToBag}: ProductDetailModalProps) {
  const [selectedSize, setSelectedSize] = useState<string>('');

  useEffect(() => {
    if (product && product.sizes.length > 0) {
      setSelectedSize(product.sizes[0]);
    }
  }, [product]);

  if (!product) return null;

  const outOfStock = product.stock <= 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-4xl rounded-xl border border-black/10 overflow-hidden grid grid-cols-1 md:grid-cols-12 max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:col-span-6 bg-[#f0efea] aspect-[4/3] md:aspect-auto md:min-h-[420px]">
          <ProductImage src={product.imageUrl} alt={product.title} />
        </div>

        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between overflow-y-auto gap-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-neutral-500">
                  {product.category} · {product.colorway} · SKU{' '}
                  <span className="font-mono">{product.sku}</span>
                </p>
                <h2
                  id="pdp-title"
                  className="font-display text-2xl font-semibold text-[#111111] mt-1"
                >
                  {product.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close product detail"
                className="p-2 text-neutral-500 hover:text-[#111111] rounded-lg hover:bg-neutral-100 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-baseline justify-between border-y border-black/8 py-3">
              <span className="font-mono text-2xl font-semibold text-[#111111] tabular-nums">
                ${product.price.toFixed(2)}
              </span>
              <span className="text-xs font-medium text-neutral-600 tabular-nums">
                {outOfStock ? 'Out of Stock' : `In Stock (${product.stock} available)`}
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#111111]">Select Size</span>
                <span className="text-neutral-500">Standard Studio Fit</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[44px] h-10 px-3 text-xs font-mono font-medium rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-[#111111] border-black/15 hover:border-[#111111]'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-sm text-neutral-600 leading-relaxed">
              {product.description ||
                'Tailored contemporary silhouette curated for the JawadDot55 collection.'}
            </p>

            {product.supplierUrl && (
              <div className="text-xs text-neutral-500 flex items-center justify-between pt-2 border-t border-black/8">
                <span>Sourced via {product.supplierDomain}</span>
                <a
                  href={product.supplierUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#1d4ed8] hover:underline"
                >
                  <span>Supplier Reference</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>

          <div className="pt-2">
            <button
              type="button"
              disabled={outOfStock || !selectedSize}
              onClick={() => {
                onAddToBag(product, selectedSize);
                onClose();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 disabled:bg-neutral-300 disabled:text-neutral-500 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
              <span>
                {outOfStock ? 'Currently Sold Out' : `Add Size ${selectedSize} to Bag`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
