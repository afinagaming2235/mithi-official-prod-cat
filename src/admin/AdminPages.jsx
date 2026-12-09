import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { adminApi } from '../api/auth';
import AppHeader from '../seller-pages/components/AppHeader';
import Icon from '../seller-pages/components/Icon';
import brandLogo from '../seller/images/mithi-circle-logo.png';
import './admin.css';

export function RequireAdmin({ children }) {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    adminApi.session()
      .then(() => active && setStatus('authorized'))
      .catch(() => active && setStatus('unauthorized'));
    return () => { active = false; };
  }, []);

  if (status === 'checking') return <main className="admin-auth-page">Checking administrator access...</main>;
  if (status === 'unauthorized') return <Navigate to="/login" replace />;
  return children;
}

function AdminShell({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  async function logout() {
    try { await adminApi.logout(); } catch { /* local route protection also applies */ }
    navigate('/login', { replace: true });
  }

  return (
    <div className="seller-root seller-body" data-group="seller" data-page="admin">
      <AppHeader
        home="/admin/dashboard"
        fixed
        label="Admin Center"
        helpText="Admin help?"
        helpHref="mailto:admin@mithi.ph"
      />
      <aside className="sidebar">
        <div className="sidebar-brand">
          <p className="sidebar-title">Your admin<br />corner</p>
        </div>
        <nav className="sidebar-nav" aria-label="Administrator navigation">
          <ul>
            <li>
              <Link className={`nav-link${location.pathname === '/admin/dashboard' ? ' is-active' : ''}`} to="/admin/dashboard" aria-current={location.pathname === '/admin/dashboard' ? 'page' : undefined}>
                <Icon name="layout-grid" /> Dashboard
              </Link>
            </li>
            <li>
              <Link className={`nav-link${location.pathname === '/admin/catalog' ? ' is-active' : ''}`} to="/admin/catalog" aria-current={location.pathname === '/admin/catalog' ? 'page' : undefined}>
                <Icon name="box" /> Catalog
              </Link>
            </li>
            <li>
              <Link className="nav-link" to="/home"><Icon name="store" /> View store</Link>
            </li>
          </ul>
        </nav>
        <div className="sidebar-help">
          <p className="help-title">Need a hand?</p>
          <p className="help-text">Keep products accurate and categories easy to browse.</p>
          <button className="help-btn" type="button" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <div className="seller-content">
        <main className="seller-main">{children}</main>
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([adminApi.catalog(), adminApi.categories()])
      .then(([productResponse, categoryResponse]) => {
        setProducts(productResponse.data?.products || []);
        setCategories(categoryResponse.data?.categories || []);
      })
      .catch(requestError => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  const activeProducts = products.filter(product => product.status === 'active').length;
  const lowStockProducts = products
    .filter(product => Number(product.stock) <= 10)
    .sort((a, b) => Number(a.stock) - Number(b.stock));
  const lowStock = lowStockProducts.length;
  const statusBreakdown = [
    { key: 'active', label: 'Published', color: 'published' },
    { key: 'draft', label: 'Draft', color: 'draft' },
    { key: 'inactive', label: 'Inactive', color: 'inactive' },
  ].map(status => ({
    ...status,
    count: products.filter(product => String(product.status).toLowerCase() === status.key).length,
  }));

  return (
    <AdminShell>
      <section className="admin-dashboard-hero">
        <div className="admin-dashboard-intro">
          <span className="admin-dashboard-eyebrow">MARKETPLACE OPERATIONS</span>
          <h1>Catalog overview</h1>
          <p>Keep Mithi’s products organized, visible, and ready for shoppers.</p>
          <div className="admin-dashboard-actions">
            <Link className="admin-dashboard-primary" to="/admin/catalog">
              <Icon name="box" /> Manage catalog
            </Link>
            <Link className="admin-dashboard-secondary" to="/home">
              View storefront <Icon name="arrow-up-right" />
            </Link>
          </div>
        </div>
        <div className="admin-dashboard-art" aria-hidden="true">
          <span className="admin-art-orbit" />
          <img src={brandLogo} alt="" />
        </div>
      </section>
      {error && <div className="admin-error" role="alert">{error}</div>}
      {loading ? <div className="panel admin-dashboard-loading">Loading your catalog overview...</div> : (
        <>
          <section className="stats-grid">
            <article className="panel admin-stat-card">
              <span className="admin-stat-icon is-products"><Icon name="box" /></span>
              <p className="admin-stat-label">Total products</p>
              <p className="admin-stat-value">{products.length}</p>
              <p className="admin-stat-detail">Across all marketplace listings</p>
            </article>
            <article className="panel admin-stat-card">
              <span className="admin-stat-icon is-published"><Icon name="circle-check" /></span>
              <p className="admin-stat-label">Published</p>
              <p className="admin-stat-value">{activeProducts}</p>
              <p className="admin-stat-detail">Visible to shoppers</p>
            </article>
            <article className="panel admin-stat-card">
              <span className="admin-stat-icon is-categories"><Icon name="layout-grid" /></span>
              <p className="admin-stat-label">Categories</p>
              <p className="admin-stat-value">{categories.length}</p>
              <p className="admin-stat-detail">Organizing the catalog</p>
            </article>
            <article className={`panel admin-stat-card${lowStock ? ' has-alert' : ''}`}>
              <span className="admin-stat-icon is-low-stock"><Icon name="triangle-alert" /></span>
              <p className="admin-stat-label">Low stock</p>
              <p className="admin-stat-value">{lowStock}</p>
              <p className="admin-stat-detail">10 units or fewer</p>
            </article>
          </section>

          <section className="admin-dashboard-insights">
            <article className="panel admin-insight-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Catalog status</h2>
                  <p className="panel-desc">A live view of products by listing status.</p>
                </div>
                <Icon name="layout-grid" />
              </div>
              <div className="admin-status-chart">
                {statusBreakdown.map(status => {
                  const percentage = products.length
                    ? Math.round((status.count / products.length) * 100)
                    : 0;
                  return (
                    <div className="admin-status-row" key={status.key}>
                      <div className="admin-status-copy">
                        <span className={`admin-status-dot is-${status.color}`} />
                        <span>{status.label}</span>
                        <strong>{status.count}</strong>
                      </div>
                      <div
                        className="admin-status-track"
                        role="progressbar"
                        aria-label={`${status.label} products`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percentage}
                      >
                        <span className={`admin-status-fill is-${status.color}`} style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="admin-chart-footnote">{products.length} products in the catalog</p>
            </article>

            <article className="panel admin-insight-panel admin-stock-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Stock to review</h2>
                  <p className="panel-desc">Listings with 10 units or fewer.</p>
                </div>
                <span className={`admin-stock-count${lowStock ? ' has-alert' : ''}`}>{lowStock}</span>
              </div>
              {lowStockProducts.length ? (
                <ul className="admin-stock-list">
                  {lowStockProducts.slice(0, 4).map(product => (
                    <li key={product.id}>
                      <span className="admin-stock-product">
                        <strong>{product.name}</strong>
                        <small>{product.store_name || 'Marketplace listing'}</small>
                      </span>
                      <span className="admin-stock-quantity">{product.stock} left</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="admin-stock-empty">Everything is looking healthy. No low-stock products to review.</p>
              )}
              <Link className="admin-insight-link" to="/admin/catalog">Review catalog <Icon name="arrow-up-right" /></Link>
            </article>
          </section>

          <section className="panel admin-recent-panel">
            <div className="admin-panel-heading">
              <div>
                <h2>Recently updated products</h2>
                <p className="panel-desc">The latest changes across the catalog.</p>
              </div>
              <Link className="admin-insight-link" to="/admin/catalog">View catalog <Icon name="arrow-up-right" /></Link>
            </div>
            <div className="table-scroll mt-20">
              <table className="data-table compact">
                <thead><tr><th>Product</th><th>Category</th><th>Store</th><th>Price</th><th>Stock</th><th>Status</th></tr></thead>
                <tbody>
                  {products.slice(0, 6).map(product => (
                    <tr key={product.id}>
                      <td className="admin-product-cell">
                        {product.image
                          ? <img className="admin-product-thumb" src={product.image} alt="" loading="lazy" />
                          : <span className="admin-product-thumb admin-product-placeholder" aria-hidden="true">M</span>}
                        <span><strong>{product.name}</strong><br />{product.sku || 'No SKU'}</span>
                      </td>
                      <td>{product.category_name || '-'}</td>
                      <td>{product.store_name || '-'}</td>
                      <td>{Number(product.base_price).toLocaleString('en-PH', { style: 'currency', currency: 'PHP' })}</td>
                      <td>{product.stock}</td>
                      <td><span className={`admin-status-pill is-${String(product.status).toLowerCase()}`}>{product.status}</span></td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr><td className="admin-empty-row" colSpan="6">No products have been added to the catalog yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </AdminShell>
  );
}

const EMPTY_PRODUCT = {
  id: null, store_id: '', category_id: '', name: '', brand: '', description: '',
  base_price: '', sale_price: '', status: 'draft', sku: '', stock: 0, image_url: '',
};

export function AdminCatalogPage() {
  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stores, setStores] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [productModal, setProductModal] = useState(null);
  const [categoryModal, setCategoryModal] = useState(null);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [productResponse, categoryResponse, storeResponse] = await Promise.all([
        adminApi.catalog({ keyword, category_id: categoryFilter }),
        adminApi.categories(),
        adminApi.stores(),
      ]);
      setProducts(productResponse.data?.products || []);
      setCategories(categoryResponse.data?.categories || []);
      setStores(storeResponse.data?.stores || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function saveProduct(event) {
    event.preventDefault();
    setError('');
    try {
      await adminApi.catalogMutation({
        action: productModal.id ? 'update-product' : 'create-product',
        ...productModal,
        product_id: productModal.id,
      });
      setProductModal(null);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeProduct(product) {
    if (!window.confirm(`Remove ${product.name}?`)) return;
    try {
      await adminApi.catalogMutation({ action: 'delete-product', product_id: product.id });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function saveCategory(event) {
    event.preventDefault();
    setError('');
    try {
      await adminApi.catalogMutation({
        action: categoryModal.id ? 'update-category' : 'create-category',
        category_id: categoryModal.id,
        name: categoryModal.name,
        description: categoryModal.description,
        parent_id: categoryModal.parent_id || null,
        sort_order: categoryModal.sort_order || 0,
      });
      setCategoryModal(null);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeCategory(category) {
    if (!window.confirm(`Delete ${category.name}?`)) return;
    try {
      await adminApi.catalogMutation({ action: 'delete-category', category_id: category.id });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <AdminShell>
      <section className="page-banner">
        <div>
          <h1>Product catalog</h1>
          <p>Your catalog, categories and product details in one place.</p>
        </div>
        <button className="btn-primary" type="button" onClick={() => tab === 'products'
          ? setProductModal({ ...EMPTY_PRODUCT, category_id: categoryFilter || '' })
          : setCategoryModal({ id: null, name: '', description: '', parent_id: '', sort_order: 0 })}>
          {tab === 'products' ? 'Add product' : 'Add category'}
        </button>
      </section>
      {error && <div className="admin-error" role="alert">{error}</div>}
      <div className="admin-tabs">
        <button type="button" className={tab === 'products' ? 'active' : ''} onClick={() => setTab('products')}>Products</button>
        <button type="button" className={tab === 'categories' ? 'active' : ''} onClick={() => setTab('categories')}>Categories</button>
      </div>
      {loading ? <div className="panel">Loading catalog...</div> : tab === 'products' ? (
        <section className="panel">
          <div className="admin-toolbar">
            <input value={keyword} onChange={event => setKeyword(event.target.value)} onBlur={load} placeholder="Search products" />
            <select value={categoryFilter} onChange={event => { setCategoryFilter(event.target.value); }}>
              <option value="">All categories</option>
              {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            <button className="admin-secondary" type="button" onClick={load}>Apply</button>
          </div>
          <div className="table-scroll">
            <table className="data-table compact">
              <thead><tr><th>Product</th><th>Category</th><th>Store</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {products.map(product => (
                  <tr key={product.id}>
                    <td className="admin-product-cell">
                      {product.image
                        ? <img className="admin-product-thumb" src={product.image} alt="" loading="lazy" />
                        : <span className="admin-product-thumb admin-product-placeholder" aria-hidden="true">M</span>}
                      <span><strong>{product.name}</strong><br />{product.sku || 'No SKU'}</span>
                    </td>
                    <td>{product.category_name || '-'}</td>
                    <td>{product.store_name || '-'}</td>
                    <td>{Number(product.base_price).toLocaleString('en-PH', { style: 'currency', currency: 'PHP' })}</td>
                    <td>{product.stock}</td>
                    <td>{product.status}</td>
                    <td>
                      <div className="admin-actions">
                        <button type="button" onClick={() => setProductModal({
                          id: product.id, store_id: product.store_id, category_id: product.category_id,
                          name: product.name, brand: product.brand || '', description: product.description || '',
                          base_price: product.base_price, sale_price: product.sale_price || '', status: product.status,
                          sku: product.sku || '', stock: product.stock, image_url: product.image || '',
                        })}>Edit</button>
                        <button className="danger" type="button" onClick={() => removeProduct(product)}>Remove</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="panel">
          <div className="table-scroll">
            <table className="data-table compact">
              <thead><tr><th>Name</th><th>Type</th><th>Products</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {categories.map(category => (
                  <tr key={category.id}>
                    <td><strong>{category.name}</strong><br />{category.description || ''}</td>
                    <td>{category.parent_id ? 'Subcategory' : 'Category'}</td>
                    <td>{category.product_count}</td>
                    <td>{category.is_active ? 'Active' : 'Inactive'}</td>
                    <td>
                      <div className="admin-actions">
                        {!category.parent_id && (
                          <button type="button" onClick={() => setCategoryModal({
                            id: null, name: '', description: '',
                            parent_id: category.id, sort_order: 0,
                          })}>Add subcategory</button>
                        )}
                        <button type="button" onClick={() => setCategoryModal({
                          id: category.id, name: category.name, description: category.description || '',
                          parent_id: category.parent_id || '', sort_order: category.sort_order || 0,
                        })}>Edit</button>
                        <button className="danger" type="button" onClick={() => removeCategory(category)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {productModal && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setProductModal(null)}>
          <form className="admin-modal" onSubmit={saveProduct}>
            <h2 style={{ marginTop: 0 }}>{productModal.id ? 'Edit product' : 'Add product'}</h2>
            <div className="admin-modal-grid">
              <div className="admin-field"><label>Name</label><input value={productModal.name} onChange={event => setProductModal({ ...productModal, name: event.target.value })} required /></div>
              <div className="admin-field"><label>Brand</label><input value={productModal.brand} onChange={event => setProductModal({ ...productModal, brand: event.target.value })} /></div>
              <div className="admin-field"><label>Store</label><select value={productModal.store_id} onChange={event => setProductModal({ ...productModal, store_id: event.target.value })} required><option value="">Select store</option>{stores.map(store => <option key={store.id} value={store.id}>{store.name}</option>)}</select></div>
              <div className="admin-field"><label>Category</label><select value={productModal.category_id} onChange={event => setProductModal({ ...productModal, category_id: event.target.value })} required><option value="">Select category</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
              <div className="admin-field"><label>Price</label><input type="number" min="0" step="0.01" value={productModal.base_price} onChange={event => setProductModal({ ...productModal, base_price: event.target.value })} required /></div>
              <div className="admin-field"><label>Sale price</label><input type="number" min="0" step="0.01" value={productModal.sale_price} onChange={event => setProductModal({ ...productModal, sale_price: event.target.value })} /></div>
              <div className="admin-field"><label>SKU/Product ID</label><input value={productModal.sku} onChange={event => setProductModal({ ...productModal, sku: event.target.value })} /></div>
              <div className="admin-field"><label>Stock quantity</label><input type="number" min="0" value={productModal.stock} onChange={event => setProductModal({ ...productModal, stock: event.target.value })} /></div>
              <div className="admin-field"><label>Status</label><select value={productModal.status} onChange={event => setProductModal({ ...productModal, status: event.target.value })}><option value="draft">Draft</option><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
              <div className="admin-field"><label>Image URL</label><input value={productModal.image_url} onChange={event => setProductModal({ ...productModal, image_url: event.target.value })} /></div>
            </div>
            <div className="admin-field" style={{ marginTop: 12 }}><label>Description</label><textarea value={productModal.description} onChange={event => setProductModal({ ...productModal, description: event.target.value })} /></div>
            <div className="admin-modal-actions"><button className="admin-secondary" type="button" onClick={() => setProductModal(null)}>Cancel</button><button className="admin-primary" type="submit">Save product</button></div>
          </form>
        </div>
      )}

      {categoryModal && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setCategoryModal(null)}>
          <form className="admin-modal" onSubmit={saveCategory}>
            <h2 style={{ marginTop: 0 }}>{categoryModal.id ? 'Edit category' : 'Add category'}</h2>
            <div className="admin-field"><label>Name</label><input value={categoryModal.name} onChange={event => setCategoryModal({ ...categoryModal, name: event.target.value })} required /></div>
            <div className="admin-field"><label>Parent category</label><select value={categoryModal.parent_id} onChange={event => setCategoryModal({ ...categoryModal, parent_id: event.target.value })}><option value="">No parent (main category)</option>{categories.filter(category => category.id !== categoryModal.id).map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
            <div className="admin-field"><label>Sort order</label><input type="number" value={categoryModal.sort_order} onChange={event => setCategoryModal({ ...categoryModal, sort_order: event.target.value })} /></div>
            <div className="admin-field"><label>Description</label><textarea value={categoryModal.description} onChange={event => setCategoryModal({ ...categoryModal, description: event.target.value })} /></div>
            <div className="admin-modal-actions"><button className="admin-secondary" type="button" onClick={() => setCategoryModal(null)}>Cancel</button><button className="admin-primary" type="submit">Save category</button></div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
