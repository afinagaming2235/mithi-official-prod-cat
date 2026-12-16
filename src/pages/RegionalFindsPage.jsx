import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/shared/Navbar';
import Footer from '../components/shared/Footer';
import Toast from '../components/shared/Toast';
import { authApi, catalogApi } from '../api/auth';

const REGION_DESC = {
  Pampanga: 'Sisig, traditional crafts, and sweets',
  Tarlac: 'Rice products and wood carvings',
  'Central Luzon': 'Local products and makers from Central Luzon',
};
const REGION_CHOICES = [
  'National Capital Region (NCR)',
  'Region III (Central Luzon)',
  'Region VII (Central Visayas)',
  'Cordillera Administrative Region (CAR)',
  'Region I (Ilocos Region)',
  'Region II (Cagayan Valley)',
  'Region IV-A (CALABARZON)',
  'MIMAROPA Region',
  'Region V (Bicol Region)',
  'Region VI (Western Visayas)',
  'Negros Island Region (NIR)',
  'Region VIII (Eastern Visayas)',
  'Region IX (Zamboanga Peninsula)',
  'Region X (Northern Mindanao)',
  'Region XI (Davao Region)',
  'Region XII (SOCCSKSARGEN)',
  'Region XIII (Caraga)',
  'Bangsamoro Autonomous Region in Muslim Mindanao (BARMM)',
  'Pampanga',
  'Tarlac',
  'Central Luzon',
];
const EXCLUDED_REGIONS = new Set(['bataan', 'zambales']);
const REGION_OPTIONS = REGION_CHOICES.map(name => ({ key: name, name }));

function ProductThumb({ product }) {
  const [failed, setFailed] = useState(false);
  if (!product.image || failed) {
    return (
      <span style={{ fontSize: 11, color: '#8b969f', padding: '0 8px', textAlign: 'center' }}>
        {product.name}
      </span>
    );
  }
  return (
    <img
      src={product.image}
      alt={product.name}
      loading="lazy"
      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      onError={() => setFailed(true)}
    />
  );
}

function RegionCard({ region, onClick, active }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`region-option${active ? ' is-active' : ''}`}
    >
      <div className="region-option-title">{region.name}</div>
      <div className="region-option-description">{REGION_DESC[region.name] || 'Local finds from this region'}</div>
    </button>
  );
}

function ProductCard({ product, onOpen }) {
  return (
    <button type="button" className="discover-card" onClick={() => onOpen(product)} style={{ textAlign: 'left' }}>
      <div className="img-wrap">
        <ProductThumb product={product} />
      </div>
      <div className="info">
        <div className="prod-name">{product.name}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <span className="prod-price">₱{Number(product.price).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
          {product.region && (
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>{product.region}</span>
          )}
        </div>
      </div>
    </button>
  );
}

export default function RegionalFindsPage() {
  const navigate = useNavigate();
  const [selectedRegion, setSelectedRegion] = useState('');
  const [sort, setSort] = useState('new');
  const [products, setProducts] = useState([]);
  const [authStatus, setAuthStatus] = useState('checking');
  const [authError, setAuthError] = useState('');
  const [loadedFilterKey, setLoadedFilterKey] = useState(null);
  const [catalogError, setCatalogError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'info' });

  const sortParam = sort === 'low' ? 'price_asc' : sort === 'high' ? 'price_desc' : 'newest';
  const filterKey = JSON.stringify([selectedRegion, sortParam]);
  const productsLoading = authStatus === 'authenticated' && loadedFilterKey !== filterKey;

  useEffect(() => {
    let cancelled = false;
    authApi.profile()
      .then(profile => {
        if (cancelled) return;
        setAuthStatus(profile?.user ? 'authenticated' : 'unauthenticated');
      })
      .catch(error => {
        if (cancelled) return;
        if (error.status === 401) {
          setAuthStatus('unauthenticated');
          return;
        }
        setAuthError(error.message || 'Could not verify your account.');
        setAuthStatus('error');
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (authStatus !== 'authenticated') return undefined;

    let cancelled = false;
    catalogApi.products({
      region: selectedRegion,
      sort: sortParam,
      availability: 'in_stock',
      per_page: 48,
      exclude_regions: [...EXCLUDED_REGIONS].join(','),
    })
      .then(res => {
        if (cancelled) return;
        setProducts((res.data || []).filter(product => !EXCLUDED_REGIONS.has(String(product.region || '').trim().toLowerCase())));
        setCatalogError('');
        setLoadedFilterKey(filterKey);
      })
      .catch(error => {
        if (cancelled) return;
        setProducts([]);
        setCatalogError(error.message || 'Products are temporarily unavailable.');
        setLoadedFilterKey(filterKey);
      });
    return () => { cancelled = true; };
  }, [authStatus, filterKey, selectedRegion, sortParam]);

  function openProduct(product) {
    navigate(`/product/${product.id}`);
  }

  return (
    <>
      <Navbar />
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'info' })} />
      <main className="rf-page" style={{ maxWidth: 2400, margin: '0 auto', padding: '40px clamp(14px,3vw,40px) 60px' }}>
        {/* Hero */}
        <section style={{ textAlign: 'center', marginBottom: 40 }}>
          <h1 style={{ fontFamily: "'Montserrat Alternates', sans-serif", fontSize: 'clamp(28px,4vw,40px)', fontWeight: 900, color: 'var(--slate)', marginBottom: 12 }}>
            Mithi Regional Finds
          </h1>
          <p style={{ fontSize: 15, color: 'var(--muted)' }}>
            Fresh finds from local shops, with a story in every region.
          </p>
        </section>

        {/* Regions */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontFamily: "'Montserrat', sans-serif", fontSize: 20, fontWeight: 700, color: 'var(--slate)', marginBottom: 16 }}>
            Choose your region
          </h2>
          <div className="region-filters region-chooser-grid">
            {REGION_OPTIONS.map(r => (
              <RegionCard
                key={r.key}
                region={r}
                active={selectedRegion === r.name}
                onClick={() => setSelectedRegion(selectedRegion === r.name ? '' : r.name)}
              />
            ))}
          </div>
        </section>

        {/* Toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontFamily: "'Montserrat', sans-serif", fontSize: 20, fontWeight: 700, color: 'var(--slate)' }}>
            {selectedRegion ? `${selectedRegion} products` : 'Discover across the Philippines'}
          </h2>
          {authStatus === 'authenticated' && (
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              {selectedRegion && (
                <button
                  type="button"
                  onClick={() => setSelectedRegion('')}
                  style={{
                    background: 'none', border: '1px solid var(--orange)', color: 'var(--orange)',
                    padding: '6px 16px', borderRadius: 999, fontFamily: "'Montserrat', sans-serif",
                    fontWeight: 600, fontSize: 13, cursor: 'pointer',
                  }}
                >
                  Clear region
                </button>
              )}
              <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--slate)', display: 'flex', alignItems: 'center', gap: 8 }}>
                Sort:
                <select
                  value={sort}
                  onChange={e => setSort(e.target.value)}
                  style={{ padding: '6px 12px', border: '1px solid #d0d5dd', borderRadius: 8, fontFamily: 'inherit', fontSize: 13, cursor: 'pointer' }}
                >
                  <option value="new">Newest first</option>
                  <option value="low">Price: low to high</option>
                  <option value="high">Price: high to low</option>
                </select>
              </label>
            </div>
          )}
        </div>

        {/* Products grid */}
        {authStatus === 'checking' && <p role="status" style={{ color: 'var(--muted)' }}>Checking your account…</p>}
        {authStatus === 'error' && <p role="alert" style={{ color: '#E5484D' }}>{authError}</p>}
        {authStatus === 'unauthenticated' && (
          <section style={{ padding: 28, borderRadius: 16, background: '#fff', border: '1px solid #f0eade', textAlign: 'center' }}>
            <h2 style={{ color: 'var(--slate)' }}>Sign in to explore regional products</h2>
            <p style={{ color: 'var(--muted)' }}>
              The regions are open to browse. Sign up or log in to see products from {selectedRegion || 'all regions'}.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <button type="button" className="buy" onClick={() => navigate('/login?mode=signup')}>Sign up</button>
              <button type="button" className="buy" onClick={() => navigate('/login')}>Log in</button>
            </div>
          </section>
        )}
        {authStatus === 'authenticated' && (
          <section className="discover-grid" aria-live="polite">
            {productsLoading && <p role="status" style={{ color: 'var(--muted)', gridColumn: '1/-1' }}>Loading products…</p>}
            {!productsLoading && products.length === 0 && (
              <p role={catalogError ? 'alert' : undefined} style={{ color: 'var(--muted)', gridColumn: '1/-1' }}>
                {catalogError || 'No products found for this filter.'}
              </p>
            )}
            {!productsLoading && products.map(p => <ProductCard key={p.id} product={p} onOpen={openProduct} />)}
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
