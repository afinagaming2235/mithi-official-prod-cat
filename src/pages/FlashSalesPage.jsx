import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/shared/Navbar';
import Footer from '../components/shared/Footer';
import Toast from '../components/shared/Toast';
import { authApi, catalogApi } from '../api/auth';
import { rankFlashSaleProducts, readRecentlyViewed, rememberViewed } from '../utils/flashSales';

const PER_PAGE = 60;
const peso = value => '₱' + Number(value).toLocaleString('en-PH', { minimumFractionDigits: 2 });

function FlashSaleCard({ item, onOpen, isWishlisted, wishlistBusy, onWishlist }) {
  const [imageFailed, setImageFailed] = useState(false);
  const sold = Number(item.sold_count) || 0;

  return (
    <article className="flash-sales-card">
      <button type="button" className="flash-sales-product-card" onClick={() => onOpen(item)}>
        <span className="flash-sales-image">
          {item.image && !imageFailed
            ? <img src={item.image} alt={item.name} loading="lazy" onError={() => setImageFailed(true)} />
            : <span>{item.name}</span>}
        </span>
        <span className="discount">{item.off}% OFF</span>
        <span className="flash-sales-product-name">{item.name}</span>
        <span className="flash-sales-prices">
          <strong>{peso(item.price)}</strong>
          <del>{peso(item.base_price)}</del>
        </span>
        <span className="flash-sales-sold">{sold > 0 ? `${sold.toLocaleString('en-PH')} sold` : 'New arrival'}</span>
      </button>
      <button
        type="button"
        className="wishlist-card-button"
        aria-label={isWishlisted ? `Remove ${item.name} from wishlist` : `Add ${item.name} to wishlist`}
        aria-pressed={isWishlisted}
        disabled={wishlistBusy}
        onClick={() => onWishlist(item)}
      >
        <span aria-hidden="true">{isWishlisted ? '♥' : '♡'}</span>
      </button>
    </article>
  );
}

export default function FlashSalesPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(() => new Set());
  const [userId, setUserId] = useState(null);
  const [personalizedViewedIds, setPersonalizedViewedIds] = useState(
    () => readRecentlyViewed().map(item => String(item.id))
  );
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [wishlistBusyId, setWishlistBusyId] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'info' });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    catalogApi.products({
      page,
      per_page: PER_PAGE,
      sort: 'popular',
      availability: 'in_stock',
      on_sale: '1',
    })
      .then(res => {
        if (cancelled) return;
        setProducts(res.data || []);
        setTotalPages(Math.max(1, Number(res.pagination?.total_pages) || 1));
        setTotalProducts(Number(res.pagination?.total_products) || 0);
        setLoading(false);
      })
      .catch(loadError => {
        if (cancelled) return;
        setProducts([]);
        setTotalPages(1);
        setTotalProducts(0);
        setError(loadError.message || 'Flash sales are temporarily unavailable.');
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [page]);

  useEffect(() => {
    let cancelled = false;
    authApi.profile()
      .then(res => {
        if (!cancelled) {
          const currentUserId = res.user?.id ?? null;
          setUserId(currentUserId);
          setPersonalizedViewedIds(readRecentlyViewed(currentUserId).map(item => String(item.id)));
          setWishlistIds(new Set((res.wishlist || []).map(item => String(item.product_id))));
        }
      })
      .catch(loadError => {
        if (!cancelled && loadError.status !== 401) {
          setToast({ message: loadError.message || 'Could not load your wishlist.', type: 'error' });
        }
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

  const preferredIds = new Set([...personalizedViewedIds, ...wishlistIds]);
  const flashItems = rankFlashSaleProducts(products, preferredIds);
  const hasPersonalFlashItems = flashItems.some(item => preferredIds.has(String(item.id)));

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
    } catch (saveError) {
      setToast({
        message: saveError.status === 401
          ? 'Please log in to save products to your wishlist.'
          : saveError.message || 'Could not update your wishlist.',
        type: saveError.status === 401 ? 'info' : 'error',
      });
    } finally {
      setWishlistBusyId(null);
    }
  }

  function openProduct(item) {
    rememberViewed(item, userId);
    navigate(`/product/${item.id}`);
  }

  return (
    <>
      <Navbar />
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'info' })} />
      <main className="flash-sales-page">
        <header className="flash-sales-heading">
          <div>
            <p className="flash-sales-eyebrow">Limited-time discounts</p>
            <h1>Flash Sales</h1>
            <p>Explore products currently on sale across Mithi.</p>
          </div>
          {!loading && !error && (
            <span className="flash-sales-count">{totalProducts} deal{totalProducts === 1 ? '' : 's'}</span>
          )}
        </header>

        {!loading && !error && (
          <p className="flash-sales-personal-note">
            {hasPersonalFlashItems
              ? 'Products you recently viewed or saved are shown first.'
              : 'Popular discounts are shown first.'}
          </p>
        )}

        {loading && <p className="flash-sales-state" role="status">Loading current offers…</p>}
        {!loading && error && <p className="flash-sales-state is-error" role="alert">{error}</p>}
        {!loading && !error && flashItems.length === 0 && (
          <div className="flash-sales-state flash-sales-empty">
            <h2>No flash sale products right now</h2>
            <p>Check back later, or continue browsing the marketplace.</p>
            <Link to="/" className="buy">Browse products</Link>
          </div>
        )}

        {!loading && !error && flashItems.length > 0 && (
          <>
            <section className="flash-sales-grid" aria-label="Discounted products">
              {flashItems.map(item => (
                <FlashSaleCard
                  key={item.id}
                  item={item}
                  onOpen={openProduct}
                  isWishlisted={wishlistIds.has(String(item.id))}
                  wishlistBusy={wishlistBusyId === String(item.id)}
                  onWishlist={toggleWishlist}
                />
              ))}
            </section>
            {totalPages > 1 && (
              <nav className="flash-sales-pagination" aria-label="Flash sale pages">
                <button type="button" disabled={page <= 1} onClick={() => setPage(current => current - 1)}>
                  Previous
                </button>
                <span>Page {page} of {totalPages}</span>
                <button type="button" disabled={page >= totalPages} onClick={() => setPage(current => current + 1)}>
                  Next
                </button>
              </nav>
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
