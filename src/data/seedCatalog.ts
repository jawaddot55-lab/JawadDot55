import type {Product} from '../types';

export const HERO_CAMPAIGN_IMAGE =
  '/src/assets/images/hero_jawaddot55_campaign_1796553753507.jpg';

export const STUDIO_ASSET_IMAGES = [
  {
    label: 'Heavyweight Slate Hoodie',
    url: '/src/assets/images/product_heavyweight_hoodie_1796553755672.jpg',
  },
  {
    label: 'Articulated Ripstop Cargo',
    url: '/src/assets/images/product_technical_cargo_1796553753628.jpg',
  },
  {
    label: 'Boxy Chalk Jersey Tee',
    url: '/src/assets/images/product_oversized_tee_1796553754929.jpg',
  },
  {
    label: 'Cropped Workwear Jacket',
    url: '/src/assets/images/product_cropped_jacket_1796553755269.jpg',
  },
];

export const STARTER_CAPSULE_PRODUCTS: Omit<Product, 'createdBy' | 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'jd55_architectural_hoodie_01',
    title: '520GSM Architectural Seam Hoodie',
    slug: '520gsm-architectural-seam-hoodie',
    category: 'Hoodies',
    description:
      'Cut in a relaxed boxy block from 520GSM brushed French terry cotton with articulated shoulder panelling, double-lined structured hood, and matte metal aglets.',
    price: 118,
    costPrice: 42,
    currency: 'USD',
    imageUrl: '/src/assets/images/product_heavyweight_hoodie_1796553755672.jpg',
    supplierUrl: '',
    supplierDomain: 'JawadDot55 Studio',
    sku: 'JD55-HD-01',
    sizes: ['S', 'M', 'L', 'XL'],
    colorway: 'Slate Charcoal',
    stock: 34,
    status: 'published',
    featured: true,
    isStarterPreview: true,
  },
  {
    id: 'jd55_ripstop_cargo_02',
    title: 'Ripstop Articulated Utility Cargo',
    slug: 'ripstop-articulated-utility-cargo',
    category: 'Bottoms',
    description:
      'Tapered technical trouser constructed in water-repellent cotton-nylon ripstop with bellows cargo pockets, matte snap closures, and darted knee articulation.',
    price: 134,
    costPrice: 48,
    currency: 'USD',
    imageUrl: '/src/assets/images/product_technical_cargo_1796553753628.jpg',
    supplierUrl: '',
    supplierDomain: 'JawadDot55 Studio',
    sku: 'JD55-BT-02',
    sizes: ['28', '30', '32', '34', '36'],
    colorway: 'Graphite Wash',
    stock: 28,
    status: 'published',
    featured: true,
    isStarterPreview: true,
  },
  {
    id: 'jd55_cropped_work_jacket_03',
    title: 'Obsidian Cropped Workwear Jacket',
    slug: 'obsidian-cropped-workwear-jacket',
    category: 'Outerwear',
    description:
      'Structured cropped silhouette crafted in dense cotton canvas with dual bellowed chest flap pockets, two-way brushed steel zip, and clean internal welt pocket.',
    price: 168,
    costPrice: 64,
    currency: 'USD',
    imageUrl: '/src/assets/images/product_cropped_jacket_1796553755269.jpg',
    supplierUrl: '',
    supplierDomain: 'JawadDot55 Studio',
    sku: 'JD55-OW-03',
    sizes: ['S', 'M', 'L', 'XL'],
    colorway: 'Obsidian Matte',
    stock: 19,
    status: 'published',
    featured: true,
    isStarterPreview: true,
  },
  {
    id: 'jd55_boxy_jersey_tee_04',
    title: '310GSM Boxy Chalk Crewneck Tee',
    slug: '310gsm-boxy-chalk-crewneck-tee',
    category: 'Tees',
    description:
      'Heavyweight dry-hand organic cotton jersey with dropped shoulder drape, high-ribbed collar retention, and enzyme-washed finish.',
    price: 54,
    costPrice: 16,
    currency: 'USD',
    imageUrl: '/src/assets/images/product_oversized_tee_1796553754929.jpg',
    supplierUrl: '',
    supplierDomain: 'JawadDot55 Studio',
    sku: 'JD55-TE-04',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colorway: 'Raw Chalk',
    stock: 60,
    status: 'published',
    featured: false,
    isStarterPreview: true,
  },
];
