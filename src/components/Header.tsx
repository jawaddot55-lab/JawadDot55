import {ShoppingBag} from 'lucide-react';

export type ActiveView = 'storefront' | 'studio' | 'orders';

interface HeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView, anchorId?: string) => void;
  bagCount: number;
  onOpenBag: () => void;
}

export function Header({activeView, onNavigate, bagCount, onOpenBag}: HeaderProps) {
  const navItemClass = (isActive: boolean) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b ${
      isActive
        ? 'text-[#111111] border-[#111111]'
        : 'text-neutral-600 border-transparent hover:text-[#111111] hover:border-neutral-400'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#f8f8f7]/95 backdrop-blur-sm border-b border-black/10">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('storefront')}
          className="font-display text-xl font-bold tracking-tight text-[#111111] whitespace-nowrap shrink-0 cursor-pointer"
        >
          JawadDot55
        </button>

        {/* Zone 2: 4 Single-line Navigation Links */}
        <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onNavigate('storefront', 'collection')}
            className={navItemClass(activeView === 'storefront')}
          >
            Collection
          </button>
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className={navItemClass(activeView === 'studio')}
          >
            Dropship Studio
          </button>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className={navItemClass(activeView === 'orders')}
          >
            Orders
          </button>
          <button
            type="button"
            onClick={() => onNavigate('storefront', 'craft')}
            className="hidden sm:inline-block text-sm font-medium text-neutral-600 border-b border-transparent hover:text-[#111111] hover:border-neutral-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5"
          >
            Craft
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span className="tabular-nums">Bag ({bagCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
