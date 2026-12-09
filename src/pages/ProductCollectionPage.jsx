import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/shared/Navbar';
import Footer from '../components/shared/Footer';
import { catalogApi } from '../api/auth';

const COLLECTIONS = {
  popular: {
    title: 'Top Products',
    description: 'Popular products shoppers are loving across Mithi.',
    sort: 'popular',
  },
  new: {
    title: 'New Arrivals',
    description: 'Fresh additions from Mithi sellers.',
    sort: 'newest',
  },
};

const peso = value => `₱${Number(value).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;

function ProductCard({ product, onOpen }) {
  const [imageFailed, setImageFailed] = useState(false);
  const price = Number(product.sale_price) > 0 && Number(product.sale_price) < Number(product.base_price)
    ? Number(product.sale_price)
    : Number(product.base_price);

  return (
    <button type="button" className="discover-card" onClick={() => onOpen(product)} style={{ padding: 0, textAlign: 'left' }}>
      <div className="img-wrap">
        {product.image && !imageFailed ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="product-image-fallback" aria-hidden="true">
            <span className="product-image-fallback-icon">🛍️</span>
            <span className="product-image-fallback-label">{product.category || 'Mithi find'}</span>
          </span>
        )}
      </div>
      <div className="info">
        <div className="prod-name">{product.name}</div>
        <div>
          <span className="prod-price">{peso(price)}</span>
          {price < Number(product.base_price) && (
            <span className="prod-old">{peso(product.base_price)}</span>
          )}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 6, color: 'var(--muted)', fontSize: 11 }}>
          <span>{Number(product.sold_count) > 0 ? `${Number(product.sold_count).toLocaleString('en-PH')} sold` : 'Just arrived'}</span>
          {product.region && <span>{product.region}</span>}
        </div>
      </div>
    </button>
  );
}

export default function ProductCollectionPage({ collection = 'popular' }) {
  const navigate = useNavigate();
  const details = COLLECTIONS[collection] || COLLECTIONS.popular;
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    catalogApi.products({
      page,
      per_page: 60,
      sort: details.sort,
      availability: 'in_stock',
    })
      .then(response => {
        if (cancelled) return;
        setProducts(response.data || []);
        setTotalPages(Math.max(1, Number(response.pagination?.total_pages) || 1));
        setTotalProducts(Number(response.pagination?.total_products) || 0);
      })
      .catch(requestError => {
        if (!cancelled) {
          setProducts([]);
          setTotalPages(1);
          setTotalProducts(0);
          setError(requestError.message || 'Products are temporarily unavailable.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [page, details.sort]);

  function openProduct(product) {
    navigate(`/product/${product.id}`);
  }

  return (
    <>
      <Navbar />
      <main style={{ maxWidth: 1600, margin: '0 auto', padding: '36px clamp(14px,3vw,40px) 60px' }}>
        <header style={{ display: 'flex', alignItems: 'end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
          <div>
            <p style={{ margin: '0 0 6px', color: 'var(--orange-d)', fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' }}>Mithi marketplace</p>
            <h1 style={{ margin: 0, color: 'var(--slate)', fontFamily: "'Montserrat Alternates', sans-serif", fontSize: 'clamp(26px,4vw,38px)', fontWeight: 900 }}>
              {details.title}
            </h1>
            <p style={{ margin: '8px 0 0', color: 'var(--muted)', fontSize: 14 }}>{details.description}</p>
          </div>
          {!loading && !error && (
            <span style={{ color: 'var(--muted)', fontSize: 13 }}>
              {totalProducts} product{totalProducts === 1 ? '' : 's'}
            </span>
          )}
        </header>

        {loading && <p role="status" style={{ color: 'var(--muted)' }}>Loading products…</p>}
        {!loading && error && (
          <section style={{ padding: 28, borderRadius: 16, background: '#fff', border: '1px solid var(--line)' }}>
            <p role="alert" style={{ margin: 0, color: 'var(--slate-d)' }}>{error}</p>
          </section>
        )}
        {!loading && !error && products.length === 0 && (
          <section style={{ padding: 36, borderRadius: 16, background: '#fff', border: '1px solid var(--line)', textAlign: 'center' }}>
            <h2 style={{ color: 'var(--slate)' }}>No products to show yet</h2>
            <p style={{ color: 'var(--muted)' }}>Check back soon for more Mithi products.</p>
            <Link to="/home" className="buy">Back to home</Link>
          </section>
        )}
        {!loading && !error && products.length > 0 && (
          <>
            <section className="discover-grid" aria-label={details.title}>
              {products.map(product => (
                <ProductCard key={product.id} product={product} onOpen={openProduct} />
              ))}
            </section>
            {totalPages > 1 && (
              <nav aria-label="Product pages" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14, marginTop: 28 }}>
                <button type="button" className="buy" disabled={page <= 1} onClick={() => setPage(current => current - 1)}>Previous</button>
                <span style={{ color: 'var(--slate-d)', fontSize: 13 }}>Page {page} of {totalPages}</span>
                <button type="button" className="buy" disabled={page >= totalPages} onClick={() => setPage(current => current + 1)}>Next</button>
              </nav>
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
