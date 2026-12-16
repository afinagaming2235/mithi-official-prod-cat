import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/shared/Navbar';
import Toast  from '../components/shared/Toast';
import { authApi, catalogApi } from '../api/auth';
import { getCategoryLabel } from '../utils/categories';
import { rankFlashSaleProducts, readRecentlyViewed, rememberViewed } from '../utils/flashSales';

// Banner images
import header1 from '../assets/home/HEADER1.png';
import header2 from '../assets/home/HEADER2.png';
import header3 from '../assets/home/HEADER3.png';

import tarsisPng  from '../assets/home/Tarsis.png';

// Misc
import leafDiscount from '../assets/home/Leaf Percent Discount.svg';

const HOME_PROMO_SEEN_KEY = 'mithi_home_promo_seen';

/* ── Section tabs (design only; products come from the API) ─────────── */
const TOP_CATS = [
  { key: 'popular',  title: 'Top Products',   g: ['#e18d17', '#d98312'] },
  { key: 'new',      title: 'New Arrivals',   g: ['#ee8fa6', '#d9607e'] },
  { key: 'regional', title: 'Regional Finds', g: ['#4aa583', '#2f8a68'] },
  { key: 'sale',     title: 'Flash Sale',     g: ['#6c82d8', '#4a60b8'] },
];

const peso = n => '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 2 });

function isBagProduct(item) {
  return /\b(?:bags?|backpacks?|totes?)\b/i.test(
    `${item.name || ''} ${item.category || ''} ${item.category_slug || ''}`
  );
}

/* ── Compact review line shared by product cards ────────────────────── */
function CardReviews({ item }) {
  const count = Number(item.review_count) || 0;
  if (count <= 0) {
    return <div style={{ marginTop: 4, fontSize: 11, color: 'var(--muted)' }}>No reviews yet</div>;
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4, fontSize: 11, color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden' }}>
      <span style={{ color: 'var(--orange)', fontWeight: 700 }}>★ {Number(item.rating).toFixed(1)}</span>
      <span>· {count} review{count === 1 ? '' : 's'}</span>
    </div>
  );
}

function WishlistButton({ item, isWishlisted, busy, onClick }) {
  return (
    <button
      type="button"
      className="wishlist-card-button"
      aria-label={isWishlisted ? `Remove ${item.name} from wishlist` : `Add ${item.name} to wishlist`}
      aria-pressed={isWishlisted}
      disabled={busy}
      onClick={onClick}
    >
      <span aria-hidden="true">{isWishlisted ? '♥' : '♡'}</span>
    </button>
  );
}

function TopCard({ item, onOpen, isWishlisted, wishlistBusy, onWishlist }) {
  const sold = Number(item.sold_count) || 0;
  const price = item.sale_price && item.sale_price < item.base_price ? item.sale_price : item.base_price;
  return (
    <div className="top-card-wrap">
      <button type="button" className="top-card" onClick={() => onOpen(item)} style={{ textAlign: 'left' }}>
        <span className="thumb">
          <Thumb item={item} />
          <span className="sales">{sold > 0 ? `${sold.toLocaleString('en-PH')} sold` : 'New arrival'}</span>
        </span>
        <span className="card-name">{item.name}</span>
        <span className="top-price">{peso(price)}</span>
      </button>
      <WishlistButton item={item} isWishlisted={isWishlisted} busy={wishlistBusy} onClick={onWishlist} />
    </div>
  );
}

/* ── Product thumb (falls back to the item name when no image) ──────── */
function Thumb({ item, className = '' }) {
  const [failed, setFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const name = String(item.name || '').toLowerCase();
  const catalogPhoto = name.includes('safeguard')
    ? '/images/catalog/safeguard-soap.png'
    : name.includes('dove')
      ? '/images/catalog/dove-soap.png'
      : name.includes('kulay tubig')
        ? '/images/catalog/watercolor-set.jpg'
        : name.includes('acrylic paint')
          ? '/images/catalog/acrylic-paint-set.jpg'
          : name.includes('drawing set')
            ? '/images/catalog/drawing-set.jpg'
            : name.includes('marker')
              ? '/images/catalog/marker-set.jpg'
              : '';

  if (!item.image || failed) {
    const category = String(item.category || '').toLowerCase();
    if (catalogPhoto && !fallbackFailed) {
      return (
        <img
          src={catalogPhoto}
          alt={item.name}
          loading="lazy"
          className={className}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          onError={() => setFallbackFailed(true)}
        />
      );
    }

    const visual = name.includes('laptop') || name.includes('acer') || name.includes('aspire')
      ? { icon: '💻', label: 'Electronics', color: '#e6f0ff' }
      : name.includes('5080') || name.includes('rtx') || name.includes('graphics')
        ? { icon: '🖥️', label: 'Graphics card', color: '#e9e7ff' }
        : name.includes('bracelet') || name.includes('evil eye') || name.includes('friendship')
          ? { icon: '💎', label: 'Jewelry', color: '#fce9f2' }
          : name.includes('soap') || name.includes('safeguard') || name.includes('dove')
            ? { icon: '🧴', label: 'Personal care', color: '#e8f5ec' }
            : name.includes('paint') || name.includes('drawing') || name.includes('marker') || name.includes('kulay')
              ? { icon: '🎨', label: 'Art supplies', color: '#fff1dc' }
              : category.includes('electronic')
                ? { icon: '🔌', label: 'Electronics', color: '#e6f0ff' }
                : category.includes('beauty') || category.includes('wellness')
                  ? { icon: '✨', label: 'Beauty & wellness', color: '#fce9f2' }
                  : { icon: '🛍️', label: category || 'Product', color: '#f5f0e6' };

    return (
      <span
        className="product-image-fallback"
        aria-hidden="true"
        style={{ background: `linear-gradient(145deg, ${visual.color}, #fff 78%)` }}
      >
        <span className="product-image-fallback-icon">{visual.icon}</span>
        <span className="product-image-fallback-label">{visual.label}</span>
      </span>
    );
  }
  return (
    <img
      src={item.image}
      alt={item.name}
      loading="lazy"
      className={className}
      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      onError={() => setFailed(true)}
    />
  );
}

/* ── FlashCard ─────────────────────────────────────────────────────── */
function FlashCard({ item, onOpen, isWishlisted, wishlistBusy, onWishlist }) {
  const sold = Number(item.sold_count) || 0;
  return (
    <div className="flash-item-wrap">
      <button type="button" className="flash-product" onClick={() => onOpen(item)} style={{ textAlign: 'left' }}>
        <div className="thumb"><Thumb item={item} /></div>
        {item.off > 0 && <span className="discount">{item.off}% OFF</span>}
        <span className="name">{item.name}</span>
        <span className="price"><strong>{peso(item.price)}</strong></span>
        <span className="sold"><b>{sold > 0 ? `${sold.toLocaleString('en-PH')} sold` : 'New arrival'}</b></span>
      </button>
      <WishlistButton item={item} isWishlisted={isWishlisted} busy={wishlistBusy} onClick={onWishlist} />
    </div>
  );
}

/* ── DiscoverCard ──────────────────────────────────────────────────── */
function DiscoverCard({ item, onOpen, isWishlisted, wishlistBusy, onWishlist }) {
  return (
    <div className="discover-card-wrap">
      <button type="button" className="discover-card" onClick={() => onOpen(item)} style={{ textAlign: 'left' }}>
        <div className="img-wrap"><Thumb item={item} /></div>
        <div className="info">
          <div className="prod-name">{item.name}</div>
          <div>
            <span className="prod-price">{peso(item.price)}</span>
            {item.old > 0 && <span className="prod-old">{peso(item.old)}</span>}
          </div>
          <CardReviews item={item} />
        </div>
      </button>
      <WishlistButton item={item} isWishlisted={isWishlisted} busy={wishlistBusy} onClick={onWishlist} />
    </div>
  );
}

/* ── SearchCard (Shopee-style result tile) ─────────────────────────── */
function SearchCard({ item, onOpen, isWishlisted, wishlistBusy, onWishlist }) {
  const sold = Number(item.sold_count) || 0;
  return (
    <div className="discover-card-wrap">
      <button type="button" className="discover-card" onClick={() => onOpen(item)} style={{ textAlign: 'left' }}>
        <div className="img-wrap"><Thumb item={item} /></div>
        <div className="info">
          <div className="prod-name">{item.name}</div>
          <div>
            <span className="prod-price">{peso(item.price)}</span>
            {item.old > 0 && <span className="prod-old">{peso(item.old)}</span>}
          </div>
          <CardReviews item={item} />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, marginTop: 6, fontSize: 11, color: 'var(--muted)' }}>
            <span>{sold > 0 ? `${sold.toLocaleString('en-PH')} sold` : 'New arrival'}</span>
            {item.region && <span>{item.region}</span>}
          </div>
        </div>
      </button>
      <WishlistButton item={item} isWishlisted={isWishlisted} busy={wishlistBusy} onClick={onWishlist} />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   HomePage
   ═══════════════════════════════════════════════════════════════════ */
export default function HomePage() {
  const [topIdx,   setTopIdx]   = useState(0);
  const [flashIdx, setFlashIdx] = useState(0);
  const [toast,    setToast]    = useState({ message: '', type: 'info' });
  const [promoDialogOpen, setPromoDialogOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [saleProducts, setSaleProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(() => new Set());
  const [userId, setUserId] = useState(null);
  const [authStatus, setAuthStatus] = useState('checking');
  const [recentlyViewedIds, setRecentlyViewedIds] = useState(
    () => readRecentlyViewed().map(item => String(item.id))
  );
  const [wishlistBusyId, setWishlistBusyId] = useState(null);
  const [loaded,   setLoaded]   = useState(false);
  const [catalogError, setCatalogError] = useState('');
  const [flashLoaded, setFlashLoaded] = useState(false);
  const [flashError, setFlashError] = useState('');
  const [searchSort, setSearchSort] = useState('relevant');
  const flashRef = useRef(null);
  const promoDialogRef = useRef(null);
  const promoCloseRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = (searchParams.get('q') || '').trim();
  const categorySlug = (searchParams.get('category') || '').trim();
  const requestedTopCategory = searchParams.get('top') || '';
  const hasRequestedTopCategory = TOP_CATS.some(category => category.key === requestedTopCategory);
  const categoryName = getCategoryLabel(categories.find(category => category.slug === categorySlug) || categorySlug);

  useEffect(() => {
    const categoryIndex = TOP_CATS.findIndex(category => category.key === requestedTopCategory);
    if (categoryIndex >= 0) setTopIdx(categoryIndex);
  }, [requestedTopCategory]);

  useEffect(() => {
    const sectionId = location.hash.slice(1);
    if (!['top-products', 'customer-service', 'discover'].includes(sectionId)) return undefined;
    if (sectionId === 'discover') {
      if (authStatus === 'unauthenticated') {
        navigate('/login?mode=signup', { replace: true });
        return undefined;
      }
      if (authStatus !== 'authenticated') return undefined;
    }
    if (!loaded || (sectionId === 'customer-service' && !flashLoaded)) return undefined;

    const frameId = window.requestAnimationFrame(() => {
      document.getElementById(sectionId)?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [location.hash, location.pathname, requestedTopCategory, loaded, flashLoaded, authStatus, navigate]);

  useEffect(() => {
    if (q || categorySlug || location.hash) return undefined;

    try {
      if (sessionStorage.getItem(HOME_PROMO_SEEN_KEY) === '1') return undefined;
    } catch (error) {
      console.error('Unable to check whether the home promotion was already shown.', error);
    }

    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(HOME_PROMO_SEEN_KEY, '1');
      } catch (error) {
        console.error('Unable to remember that the home promotion was shown.', error);
      }
      setPromoDialogOpen(true);
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [q, categorySlug, location.hash]);

  useEffect(() => {
    if (!promoDialogOpen) return undefined;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    promoCloseRef.current?.focus();

    function handleDialogKeyDown(event) {
      if (event.key === 'Escape') {
        setPromoDialogOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = Array.from(
        promoDialogRef.current?.querySelectorAll('button:not([disabled]), a[href]') || []
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleDialogKeyDown);
    return () => {
      document.removeEventListener('keydown', handleDialogKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [promoDialogOpen]);

  const availableTopIndices = products.length === 0
    ? [0]
    : [
      0,
      1,
      ...(products.some(product => product.region) ? [2] : []),
      ...(products.some(product => product.sale_price && product.sale_price < product.base_price) ? [3] : []),
    ];
  const availableTopKey = availableTopIndices.join(',');
  const activeTopIdx = availableTopIndices.includes(topIdx) ? topIdx : availableTopIndices[0];
  const activeCat = TOP_CATS[activeTopIdx];

  /* Load catalogue from the backend (filtered when searching) */
  useEffect(() => {
    let cancelled = false;
    setLoaded(false);
    setSearchSort('relevant');
    if (q || categorySlug) setProducts([]);
    catalogApi.products({
      per_page: 60,
      sort: 'popular',
      availability: 'in_stock',
      ...(q ? { q } : {}),
      ...(categorySlug ? { category: categorySlug } : {}),
    })
      .then(res => {
        if (cancelled) return;
        setProducts(res.data || []);
        setCategories(res.categories || []);
        setCatalogError('');
        setLoaded(true);
      })
      .catch(error => {
        if (cancelled) return;
        setProducts([]);
        setCatalogError(error.message || 'Products are temporarily unavailable.');
        setLoaded(true);
      });
    return () => { cancelled = true; };
  }, [q, categorySlug]);

  useEffect(() => {
    if (q || categorySlug) return undefined;

    let cancelled = false;
    setFlashLoaded(false);
    setFlashError('');
    catalogApi.products({
      per_page: 60,
      sort: 'popular',
      availability: 'in_stock',
      on_sale: '1',
    })
      .then(res => {
        if (cancelled) return;
        setSaleProducts(res.data || []);
        setFlashLoaded(true);
      })
      .catch(error => {
        if (cancelled) return;
        setSaleProducts([]);
        setFlashError(error.message || 'Flash sales are temporarily unavailable.');
        setFlashLoaded(true);
      });
    return () => { cancelled = true; };
  }, [q, categorySlug]);

  useEffect(() => {
    let cancelled = false;
    authApi.profile()
      .then(res => {
        if (cancelled) return;
        const currentUserId = res.user?.id ?? null;
        setAuthStatus(res.user ? 'authenticated' : 'unauthenticated');
        setUserId(currentUserId);
        setRecentlyViewedIds(readRecentlyViewed(currentUserId).map(item => String(item.id)));
        setWishlistIds(new Set((res.wishlist || []).map(item => String(item.product_id))));
      })
      .catch(error => {
        if (cancelled) return;
        if (error.status === 401) {
          setAuthStatus('unauthenticated');
          return;
        }
        setAuthStatus('error');
        setToast({ message: error.message || 'Could not verify your account.', type: 'error' });
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const handleWishlistChange = event => {
      const productId = String(event.detail?.productId || '');
      if (!productId) return;
      setWishlistIds(current => {
        const next = new Set(current);
        if (event.detail.saved) next.add(productId);
        else next.delete(productId);
        return next;
      });
    };
    window.addEventListener('mithi:wishlist', handleWishlistChange);
    return () => window.removeEventListener('mithi:wishlist', handleWishlistChange);
  }, []);

  async function toggleWishlist(item) {
    const productId = Number(item.id);
    const key = String(productId);
    if (!Number.isSafeInteger(productId) || productId <= 0 || wishlistBusyId === key) return;
    const wasSaved = wishlistIds.has(key);
    setWishlistBusyId(key);
    try {
      if (wasSaved) await authApi.removeWishlist(productId);
      else await authApi.addWishlist(productId);
      setWishlistIds(current => {
        const next = new Set(current);
        if (wasSaved) next.delete(key);
        else next.add(key);
        return next;
      });
      window.dispatchEvent(new CustomEvent('mithi:wishlist', { detail: { productId, saved: !wasSaved } }));
      setToast({ message: wasSaved ? 'Removed from your wishlist.' : 'Added to your wishlist.', type: 'success' });
    } catch (error) {
      setToast({
        message: error.status === 401
          ? 'Please log in to save products to your wishlist.'
          : error.message || 'Could not update your wishlist.',
        type: error.status === 401 ? 'info' : 'error',
      });
    } finally {
      setWishlistBusyId(null);
    }
  }

  /* Keep the carousel on categories that have products to show. */
  useEffect(() => {
    if (!loaded || hasRequestedTopCategory) return undefined;
    const topIndices = availableTopKey.split(',').map(Number);
    if (topIndices.length < 2) return undefined;
    const t = setInterval(() => setTopIdx(current => {
      const currentIndex = topIndices.indexOf(current);
      return topIndices[(currentIndex + 1 + topIndices.length) % topIndices.length];
    }), 4000);
    return () => clearInterval(t);
  }, [loaded, availableTopKey, hasRequestedTopCategory]);

  const sectionProducts = (() => {
    if (products.length === 0) return [];
    const list = [...products];
    switch (activeCat.key) {
      case 'new':
        return list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 6);
      case 'regional':
        return list.filter(p => p.region).slice(0, 6);
      case 'sale':
        return list.filter(p => p.sale_price && p.sale_price < p.base_price)
          .sort((a, b) => (a.sale_price / a.base_price) - (b.sale_price / b.base_price))
          .slice(0, 6);
      default:
        return list.sort((a, b) => b.sold_count - a.sold_count).slice(0, 6);
    }
  })();

  function moveTopCategory(direction) {
    setTopIdx(current => {
      const currentIndex = availableTopIndices.indexOf(current);
      const startIndex = currentIndex < 0 ? 0 : currentIndex;
      return availableTopIndices[(startIndex + direction + availableTopIndices.length) % availableTopIndices.length];
    });
  }

  const preferredFlashIds = new Set([...recentlyViewedIds, ...wishlistIds]);
  const rankedFlashItems = rankFlashSaleProducts(saleProducts, preferredFlashIds);
  const flashItems = rankedFlashItems.slice(0, 7);
  const hasPersonalFlashItems = flashItems.some(item => preferredFlashIds.has(String(item.id)));

  const discoverItems = products.map(p => ({
    ...p,
    price: p.sale_price && p.sale_price < p.base_price ? p.sale_price : p.base_price,
    old: p.sale_price && p.sale_price < p.base_price ? p.base_price : 0,
  }));
  const dailyPick = products[0] || null;
  const dailySold = Number(dailyPick?.sold_count) || 0;
  const dailyPrice = dailyPick
    ? (dailyPick.sale_price && dailyPick.sale_price < dailyPick.base_price ? dailyPick.sale_price : dailyPick.base_price)
    : 0;
  const promoBag = products.find(item =>
    isBagProduct(item)
    && Number(item.sale_price) > 0
    && Number(item.sale_price) < Number(item.base_price)
  ) || products.find(isBagProduct) || null;
  const promoBagId = Number(promoBag?.id);

  const searchResults = (() => {
    const list = products.map(p => ({
      ...p,
      price: p.sale_price && p.sale_price < p.base_price ? p.sale_price : p.base_price,
      old: p.sale_price && p.sale_price < p.base_price ? p.base_price : 0,
    }));
    switch (searchSort) {
      case 'price_asc':  return list.sort((a, b) => a.price - b.price);
      case 'price_desc': return list.sort((a, b) => b.price - a.price);
      case 'newest':     return list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      default:           return list;
    }
  })();

  function moveFlash(dir) {
    const visible = flashRef.current
      ? Number(getComputedStyle(flashRef.current).getPropertyValue('--visible')) || 5
      : 5;
    setFlashIdx(i => {
      const max = Math.max(0, flashItems.length - visible);
      return Math.max(0, Math.min(max, i + dir));
    });
  }

  useEffect(() => {
    const track = flashRef.current;
    if (!track) return undefined;
    const updatePosition = () => {
      const visible = Number(getComputedStyle(track).getPropertyValue('--visible')) || 5;
      const max = Math.max(0, flashItems.length - visible);
      const currentIndex = Math.min(flashIdx, max);
      const first = track.firstElementChild;
      if (!first) return;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      track.style.transform = `translateX(-${currentIndex * (first.getBoundingClientRect().width + gap)}px)`;
    };
    updatePosition();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updatePosition);
    if (observer) observer.observe(track.parentElement);
    else window.addEventListener('resize', updatePosition);
    return () => {
      if (observer) observer.disconnect();
      else window.removeEventListener('resize', updatePosition);
    };
  }, [flashIdx, flashItems.length]);

  function openProduct(item) {
    rememberViewed(item, userId);
    setRecentlyViewedIds(readRecentlyViewed(userId).map(viewed => String(viewed.id)));
    if (String(item.id).match(/^\d+$/)) {
      navigate(`/product/${item.id}`);
    } else {
      setToast({ message: `${item.name} is a preview item and has no listing yet.`, type: 'info' });
    }
  }

  function buyDailyPick() {
    if (dailyPick) openProduct(dailyPick);
  }

  function openAllProducts() {
    const destinations = {
      popular: '/top-products',
      new: '/new-arrivals',
      regional: '/regional-finds',
      sale: '/flash-sales',
    };
    const destination = destinations[activeCat.key];
    if (authStatus === 'unauthenticated') {
      navigate('/login?mode=signup');
      return;
    }
    if (destination) navigate(destination);
  }

  return (
    <>
      <Navbar />
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'info' })} />

      <main>
        {q || categorySlug ? (
          <section
            style={{ maxWidth: 1600, margin: '28px auto 60px', padding: '0 clamp(14px,3vw,40px)' }}
            aria-live="polite"
          >
            <h1 style={{ fontFamily: "'Montserrat Alternates', sans-serif", fontSize: 'clamp(22px,3.4vw,32px)', fontWeight: 900, color: 'var(--slate)', margin: '0 0 4px' }}>
              {q
                ? <>Search results for <span style={{ color: 'var(--orange)' }}>“{q}”</span></>
                : <>Products in <span style={{ color: 'var(--orange)', textTransform: 'capitalize' }}>{categoryName}</span></>}
            </h1>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, margin: '10px 0 20px' }}>
              <span style={{ fontSize: 13, color: 'var(--muted)' }}>
                {loaded
                  ? `${searchResults.length} product${searchResults.length === 1 ? '' : 's'} found`
                  : 'Searching products…'}
              </span>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--muted)' }}>
                Sort
                <select
                  value={searchSort}
                  onChange={e => setSearchSort(e.target.value)}
                  style={{ border: '1px solid #e5dccb', background: '#fff', borderRadius: 999, padding: '7px 12px', font: '600 13px/1 \'Montserrat\', sans-serif', color: 'var(--slate)' }}
                >
                  <option value="relevant">Relevance</option>
                  <option value="newest">Newest</option>
                  <option value="price_asc">Price: low to high</option>
                  <option value="price_desc">Price: high to low</option>
                </select>
              </label>
            </div>

            {loaded && searchResults.length === 0 ? (
              <div style={{ background: '#fff', border: '1px solid #f0eade', borderRadius: 16, padding: '48px 24px', textAlign: 'center' }}>
                <div style={{ fontSize: 44, marginBottom: 10 }}>🔍</div>
                <h2 style={{ fontFamily: "'Montserrat', sans-serif", fontSize: 20, fontWeight: 700, color: 'var(--slate)', margin: '0 0 6px' }}>
                  {catalogError ? 'Products are temporarily unavailable' : `No products found for “${q}”`}
                </h2>
                <p style={{ fontSize: 13, color: 'var(--muted)', margin: '0 0 20px' }}>
                  {catalogError || 'Try a different keyword, or browse everything Mithi has to offer.'}
                </p>
                {!catalogError && (
                  <button type="button" className="buy" onClick={() => setSearchParams({})}>
                    Browse all products
                  </button>
                )}
              </div>
            ) : (
              <div className="discover-grid" style={{ padding: 0, maxWidth: 'none' }}>
                {searchResults.map(item => (
                  <SearchCard
                    key={item.id}
                    item={item}
                    onOpen={openProduct}
                    isWishlisted={wishlistIds.has(String(item.id))}
                    wishlistBusy={wishlistBusyId === String(item.id)}
                    onWishlist={() => toggleWishlist(item)}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
        <>
        {/* ── Promo banners ── */}
        <section className="promos">
          <Link
            to={Number.isSafeInteger(promoBagId) && promoBagId > 0 ? `/product/${promoBagId}` : '/home?q=bag'}
            className="promo-card"
            aria-label={promoBag
              ? `Shop ${promoBag.name}${Number(promoBag.sale_price) > 0 && Number(promoBag.sale_price) < Number(promoBag.base_price) ? ' on sale' : ''}`
              : 'Browse bags'}
          >
            <img src={header1} alt="Get that bag, sis! Mithi banner" />
          </Link>
          <div className="side-promos">
            <Link
              to="/flash-sales"
              className="promo-card"
              aria-label="Browse flash sale products"
            >
              <img src={header2} alt="11.11 Flash Sale" />
            </Link>
            <Link
              to="/vouchers"
              className="promo-card"
              aria-label="Browse vouchers for shipping offers"
            >
              <img src={header3} alt="Free and discounted shipping" />
            </Link>
          </div>
        </section>

        {/* ── Top Products ── */}
        <section
          id="top-products"
          className="products-section"
          style={{ '--g1': activeCat.g[0], '--g2': activeCat.g[1] }}
        >
          <h1>{activeCat.title}</h1>
          <div className="product-panel">
            <div className="panel-top">
              <button
                type="button"
                className="see-all"
                aria-label={`See all ${activeCat.title}`}
                disabled={authStatus === 'checking' || authStatus === 'error'}
                onClick={openAllProducts}
              >
                See All ›
              </button>
            </div>
            <button type="button" className="arrow category-prev" aria-label="Previous category" onClick={() => moveTopCategory(-1)}>‹</button>
            <div className="top-cards" aria-live="polite">
              {sectionProducts.length === 0 ? (
                <p className="top-empty">
                  {catalogError || (loaded ? 'No products in this section yet.' : 'Loading products…')}
                </p>
              ) : (
                sectionProducts.map(item => (
                  <TopCard
                    key={item.id}
                    item={item}
                    onOpen={openProduct}
                    isWishlisted={wishlistIds.has(String(item.id))}
                    wishlistBusy={wishlistBusyId === String(item.id)}
                    onWishlist={() => toggleWishlist(item)}
                  />
                ))
              )}
            </div>
            <button type="button" className="arrow category-next" aria-label="Next category" onClick={() => moveTopCategory(1)}>›</button>
          </div>
        </section>

        {/* ── Flash Sale ── */}
        <div className="flash-wrap" id="flash-sale">
          <div className={`flash${flashLoaded && flashItems.length === 0 ? ' is-empty' : ''}`}>
            <div className="flash-title">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <img src={leafDiscount} alt="" style={{ width: 28 }} />
                <span className="flash-text"><em>FLASH</em><span className="regular-sales"> SALES</span></span>
              </span>
              <Link to="/flash-sales" className="see-all">See All ›</Link>
            </div>

            {hasPersonalFlashItems && (
              <p className="flash-personal-note">Picked from products you recently viewed or saved.</p>
            )}
            <div className="carousel">
              <div
                ref={flashRef}
                className="flash-products"
              >
                {flashItems.map((item, i) => (
                  <FlashCard
                    key={item.id ?? i}
                    item={item}
                    onOpen={openProduct}
                    isWishlisted={wishlistIds.has(String(item.id))}
                    wishlistBusy={wishlistBusyId === String(item.id)}
                    onWishlist={() => toggleWishlist(item)}
                  />
                ))}
              </div>
              {!flashLoaded && flashItems.length === 0 && (
                <p className="flash-empty">Loading current offers…</p>
              )}
              {flashLoaded && flashItems.length === 0 && (
                <p role={flashError ? 'alert' : undefined} className="flash-empty">
                  {flashError || 'No discounted products are available right now.'}
                </p>
              )}
            </div>

            <button type="button" className="arrow left" onClick={() => moveFlash(-1)} aria-label="Previous deals">‹</button>
            <button type="button" className="arrow right" onClick={() => moveFlash(1)} aria-label="Next deals">›</button>
          </div>
        </div>

        {/* ── Daily Pick ── */}
        <div className="daily">
          <h2 className="daily-title" aria-label="Tarsis’ Product of the Day!">
            <svg viewBox="0 0 1440 150" aria-hidden="true" focusable="false">
              <defs>
                <path id="dailyCurve" d="M0 56C40 52 90 47 140 47C280 47 280 105 420 105C560 105 560 47 700 47C840 47 840 105 980 105C1120 105 1120 47 1260 47C1340 47 1400 52 1440 56" />
              </defs>
              <text><textPath href="#dailyCurve" startOffset="50%" textAnchor="middle">Tarsis’ Product of the Day!</textPath></text>
            </svg>
          </h2>
          <div className="daily-content">
            {dailyPick?.image ? (
              <img className="laptop" src={dailyPick.image} alt={dailyPick.name} />
            ) : (
              <div className="laptop" style={{ aspectRatio: '1', borderRadius: 16, background: '#fff', display: 'grid', placeItems: 'center', padding: 16, textAlign: 'center', color: 'var(--muted)' }}>
                {dailyPick?.name || (loaded ? 'Seller products will appear here.' : 'Loading products…')}
              </div>
            )}
            <div className="details">
              <div className="price-tag">
                <strong>{dailyPick ? peso(dailyPrice) : '—'}</strong>
                <small>{dailyPick ? (dailySold > 0 ? `${dailySold.toLocaleString('en-PH')} sold` : 'New arrival') : 'Live seller listings'}</small>
              </div>
              <h3>{dailyPick?.name || (catalogError ? 'Catalog unavailable' : 'No products available yet')}</h3>
              <p className="specs">{dailyPick?.description || catalogError || 'New products from sellers will appear here once they are listed.'}</p>
              <button type="button" className="buy" onClick={buyDailyPick} disabled={!dailyPick} style={{ opacity: dailyPick ? 1 : 0.6, cursor: dailyPick ? 'pointer' : 'not-allowed' }}>
                {dailyPick ? 'View product' : 'Coming soon'}
              </button>
            </div>
            <img className="mascot" src={tarsisPng} alt="Tarsis mascot" />
          </div>
        </div>

        {/* ── Daily Discover ── */}
        {authStatus === 'authenticated' && (
          <>
            <h2 className="discover-title" id="discover">DAILY DISCOVER,<span className="sis"> SIS!</span></h2>
            <section className="discover-grid" aria-live="polite">
              {loaded && discoverItems.length === 0 && (
                <p role={catalogError ? 'alert' : undefined} style={{ color: 'var(--muted)', gridColumn: '1/-1', textAlign: 'center' }}>
                  {catalogError || 'No products are available yet. Check back soon for seller listings.'}
                </p>
              )}
              {discoverItems.map(item => (
                <DiscoverCard
                  key={item.id}
                  item={item}
                  onOpen={openProduct}
                  isWishlisted={wishlistIds.has(String(item.id))}
                  wishlistBusy={wishlistBusyId === String(item.id)}
                  onWishlist={() => toggleWishlist(item)}
                />
              ))}
            </section>
          </>
        )}
        </>
        )}
      </main>

      {promoDialogOpen && (
        <div
          className="home-promo-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setPromoDialogOpen(false);
          }}
        >
          <section
            ref={promoDialogRef}
            className="home-promo-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="home-promo-title"
            aria-describedby="home-promo-description"
          >
            <button
              ref={promoCloseRef}
              type="button"
              className="home-promo-close"
              aria-label="Close promotion"
              onClick={() => setPromoDialogOpen(false)}
            >
              <span aria-hidden="true">×</span>
            </button>
            <div className="home-promo-art" aria-hidden="true">
              <img src={tarsisPng} alt="" />
            </div>
            <div className="home-promo-copy">
              <p className="home-promo-eyebrow">A little something from Mithi</p>
              <h2 id="home-promo-title">Find offers for your next order</h2>
              <p id="home-promo-description">
                Browse vouchers currently available on Mithi.
              </p>
              <Link
                className="home-promo-action"
                to="/vouchers"
                onClick={() => setPromoDialogOpen(false)}
              >
                Explore vouchers
              </Link>
              <button
                className="home-promo-dismiss"
                type="button"
                onClick={() => setPromoDialogOpen(false)}
              >
                Continue shopping
              </button>
            </div>
          </section>
        </div>
      )}

    </>
  );
}
