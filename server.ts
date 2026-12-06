import {load} from 'cheerio';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import express from 'express';
import {createServer as createViteServer} from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata.goog',
]);

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.toLowerCase();

  if (normalized.startsWith('::ffff:')) {
    return isPrivateOrReservedIp(normalized.slice(7));
  }

  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fe80:') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
      return true; // fe80::/10 link-local
    }
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) {
      return true; // fc00::/7 unique local
    }
    if (normalized.startsWith('ff')) {
      return true; // multicast
    }
    return false;
  }

  return true;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format. Please include https://');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// product links are supported.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed.');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost')
  ) {
    throw new Error('Local or internal network addresses cannot be imported.');
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('Private or reserved IP addresses cannot be imported.');
    }
    return parsed;
  }

  const records = await dns.lookup(hostname, {all: true});
  if (!records || records.length === 0) {
    throw new Error('Could not resolve supplier domain.');
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Supplier hostname resolves to a restricted IP address.');
    }
  }

  return parsed;
}

async function fetchWithSafeRedirects(initialUrl: string, maxRedirects = 3): Promise<{response: Response; finalUrl: string}> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const safeUrl = await assertSafePublicUrl(currentUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);

    try {
      const response = await fetch(safeUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; JawadDot55CatalogImporter/1.0; +https://jawaddot55.com)',
          Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          throw new Error('Supplier link returned an empty redirect.');
        }
        currentUrl = new URL(location, safeUrl).toString();
        continue;
      }

      return {response, finalUrl: safeUrl.toString()};
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error('Too many redirects from supplier link.');
}

function inferTitleFromUrl(urlStr: string): string {
  try {
    const u = new URL(urlStr);
    const segments = u.pathname
      .split('/')
      .filter((s) => s && !['product', 'products', 'item', 'items', 'p', 'dp', 'en'].includes(s.toLowerCase()));
    const candidate = segments[segments.length - 1] || u.hostname.replace(/^www\./, '');
    const cleaned = decodeURIComponent(candidate)
      .replace(/\.html?$/i, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim();
    return cleaned.slice(0, 120) || 'Imported Apparel Piece';
  } catch {
    return 'Imported Apparel Piece';
  }
}

type CategoryType = 'Hoodies' | 'Tees' | 'Outerwear' | 'Bottoms' | 'Accessories';

function inferCategory(text: string): CategoryType {
  const lower = text.toLowerCase();
  if (/(hoodie|sweatshirt|pullover|fleece|crewneck)/.test(lower)) return 'Hoodies';
  if (/(jacket|coat|parka|bomber|trench|overshirt|windbreaker|puffer|vest)/.test(lower)) return 'Outerwear';
  if (/(cargo|pant|trouser|jean|denim|jogger|short|chino|slack)/.test(lower)) return 'Bottoms';
  if (/(cap|hat|beanie|bag|tote|belt|sock|scarf|sunglass|watch|accessor)/.test(lower)) return 'Accessories';
  return 'Tees';
}

function sanitizePublicImageUrl(raw: string | undefined, baseUrl: string): string {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const resolved = new URL(raw.trim(), baseUrl);
    if (resolved.protocol === 'https:' || resolved.protocol === 'http:') {
      return resolved.toString().slice(0, 1000);
    }
    return '';
  } catch {
    return '';
  }
}

function parseNumericPrice(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.round(raw * 100) / 100;
  }
  if (typeof raw === 'string') {
    const match = raw.replace(/,/g, '').match(/(\d+(?:\.\d{1,2})?)/);
    if (match) {
      const val = Number(match[1]);
      if (Number.isFinite(val) && val > 0 && val < 100000) {
        return Math.round(val * 100) / 100;
      }
    }
  }
  return null;
}

function findProductJsonLd(node: unknown): Record<string, unknown> | null {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findProductJsonLd(item);
      if (found) return found;
    }
    return null;
  }
  const obj = node as Record<string, unknown>;
  const typeVal = obj['@type'];
  if (
    typeVal === 'Product' ||
    (Array.isArray(typeVal) && typeVal.includes('Product'))
  ) {
    return obj;
  }
  if (Array.isArray(obj['@graph'])) {
    return findProductJsonLd(obj['@graph']);
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '128kb'}));

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.post('/api/import-link', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl || rawUrl.length > 1000) {
      res.status(400).json({error: 'Please enter a valid supplier product URL.'});
      return;
    }

    let initialHostname = '';
    try {
      const parsed = await assertSafePublicUrl(rawUrl);
      initialHostname = parsed.hostname.replace(/^www\./, '');
    } catch (err) {
      res.status(400).json({error: err instanceof Error ? err.message : 'Invalid product link.'});
      return;
    }

    try {
      const {response, finalUrl} = await fetchWithSafeRedirects(rawUrl);
      const finalHostname = new URL(finalUrl).hostname.replace(/^www\./, '');

      if (!response.ok) {
        res.status(200).json({
          partial: true,
          supplierUrl: finalUrl,
          supplierDomain: finalHostname || initialHostname,
          title: inferTitleFromUrl(finalUrl),
          description: '',
          supplierCost: null,
          currency: 'USD',
          imageUrl: '',
          category: inferCategory(finalUrl),
          sku: `JD55-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
          notice: `Supplier returned HTTP ${response.status}. Pre-filled details from URL — review and upload your image or price.`,
        });
        return;
      }

      const contentType = response.headers.get('content-type') || '';
      const rawText = await response.text();
      const boundedText = rawText.slice(0, 1_500_000);

      // Handle Shopify-style JSON product endpoints directly if returned
      if (contentType.includes('application/json')) {
        try {
          const json = JSON.parse(boundedText) as Record<string, unknown>;
          const prod = (json.product as Record<string, unknown>) || json;
          const variants = Array.isArray(prod.variants) ? (prod.variants as Record<string, unknown>[]) : [];
          const images = Array.isArray(prod.images) ? (prod.images as Record<string, unknown>[]) : [];
          const title = typeof prod.title === 'string' ? prod.title.trim() : inferTitleFromUrl(finalUrl);
          const desc = typeof prod.body_html === 'string'
            ? load(prod.body_html).text().replace(/\s+/g, ' ').trim()
            : typeof prod.description === 'string'
              ? prod.description.trim()
              : '';
          const cost = parseNumericPrice(variants[0]?.price ?? prod.price);
          const img = sanitizePublicImageUrl(
            typeof images[0]?.src === 'string'
              ? images[0].src
              : typeof prod.image === 'string'
                ? prod.image
                : undefined,
            finalUrl,
          );

          res.json({
            partial: false,
            supplierUrl: finalUrl,
            supplierDomain: finalHostname,
            title: title.slice(0, 140),
            description: desc.slice(0, 1200),
            supplierCost: cost,
            currency: 'USD',
            imageUrl: img,
            category: inferCategory(`${title} ${desc}`),
            sku: `JD55-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
          });
          return;
        } catch {
          // Fall through to HTML parsing if malformed JSON
        }
      }

      const $ = load(boundedText);

      let jsonLdProduct: Record<string, unknown> | null = null;
      $('script[type="application/ld+json"]').each((_i, el) => {
        if (jsonLdProduct) return;
        const content = $(el).html();
        if (!content) return;
        try {
          const parsed = JSON.parse(content);
          const found = findProductJsonLd(parsed);
          if (found) jsonLdProduct = found;
        } catch {
          // Ignore invalid JSON-LD blocks
        }
      });

      const ogTitle =
        $('meta[property="og:title"]').attr('content') ||
        $('meta[name="twitter:title"]').attr('content') ||
        $('title').first().text();

      const ogDescription =
        $('meta[property="og:description"]').attr('content') ||
        $('meta[name="description"]').attr('content') ||
        $('meta[name="twitter:description"]').attr('content') ||
        '';

      const ogImage =
        $('meta[property="og:image"]').attr('content') ||
        $('meta[property="og:image:secure_url"]').attr('content') ||
        $('meta[name="twitter:image"]').attr('content') ||
        '';

      const ldTitle = typeof jsonLdProduct?.['name'] === 'string' ? (jsonLdProduct['name'] as string) : '';
      const ldDesc =
        typeof jsonLdProduct?.['description'] === 'string' ? (jsonLdProduct['description'] as string) : '';

      let ldImageRaw = '';
      const ldImgField = jsonLdProduct?.['image'];
      if (typeof ldImgField === 'string') {
        ldImageRaw = ldImgField;
      } else if (Array.isArray(ldImgField) && typeof ldImgField[0] === 'string') {
        ldImageRaw = ldImgField[0];
      } else if (ldImgField && typeof ldImgField === 'object' && typeof (ldImgField as Record<string, unknown>).url === 'string') {
        ldImageRaw = (ldImgField as Record<string, unknown>).url as string;
      }

      const offersRaw = jsonLdProduct?.['offers'];
      const firstOffer = Array.isArray(offersRaw)
        ? (offersRaw[0] as Record<string, unknown> | undefined)
        : (offersRaw as Record<string, unknown> | undefined);

      const metaPriceRaw =
        firstOffer?.['price'] ??
        $('meta[property="product:price:amount"]').attr('content') ??
        $('meta[property="og:price:amount"]').attr('content') ??
        $('[itemprop="price"]').attr('content') ??
        $('[itemprop="price"]').first().text();

      const currencyRaw =
        (typeof firstOffer?.['priceCurrency'] === 'string' && firstOffer['priceCurrency']) ||
        $('meta[property="product:price:currency"]').attr('content') ||
        $('meta[property="og:price:currency"]').attr('content') ||
        'USD';

      const ldSku = typeof jsonLdProduct?.['sku'] === 'string' ? (jsonLdProduct['sku'] as string) : '';

      const title = (ldTitle || ogTitle || inferTitleFromUrl(finalUrl)).replace(/\s+/g, ' ').trim().slice(0, 140);
      const description = (ldDesc || ogDescription || '').replace(/\s+/g, ' ').trim().slice(0, 1200);
      const imageUrl = sanitizePublicImageUrl(ldImageRaw || ogImage, finalUrl);
      const supplierCost = parseNumericPrice(metaPriceRaw);
      const cleanSku = ldSku
        ? ldSku.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 48)
        : `JD55-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

      res.json({
        partial: !title && !imageUrl,
        supplierUrl: finalUrl,
        supplierDomain: finalHostname,
        title: title || inferTitleFromUrl(finalUrl),
        description,
        supplierCost,
        currency: String(currencyRaw).slice(0, 10).toUpperCase() || 'USD',
        imageUrl,
        category: inferCategory(`${title} ${description}`),
        sku: cleanSku || `JD55-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      });
    } catch {
      res.status(200).json({
        partial: true,
        supplierUrl: rawUrl,
        supplierDomain: initialHostname,
        title: inferTitleFromUrl(rawUrl),
        description: '',
        supplierCost: null,
        currency: 'USD',
        imageUrl: '',
        category: inferCategory(rawUrl),
        sku: `JD55-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        notice: 'Could not reach supplier page directly. Pre-filled details from link — review and complete product details.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JawadDot55 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start JawadDot55 server:', err);
  process.exit(1);
});
