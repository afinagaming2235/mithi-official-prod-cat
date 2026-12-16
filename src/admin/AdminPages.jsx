import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { adminApi } from '../api/auth';
import CategoryIcon from '../components/shared/CategoryIcon';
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

const CATALOG_SECTION_TITLES = {
  products: 'Products',
  categories: 'Product categories',
  brands: 'Product brands',
  terms: 'Tags & keywords',
  attributes: 'Product attributes',
  reports: 'Catalog report',
  analytics: 'Product analytics report',
};

function AdminShell({ children, pageTitle = 'Admin Center' }) {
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
        label={pageTitle}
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
    <AdminShell pageTitle="Dashboard">
      <section className="admin-dashboard-hero">
        <div className="admin-dashboard-intro">
          <span className="admin-dashboard-eyebrow">MARKETPLACE OPERATIONS</span>
          <h1>Catalog overview</h1>
          <p>Keep Mithi’s products organized, visible, and ready for shoppers.</p>
          <div className="admin-dashboard-actions">
            <Link className="admin-dashboard-primary" to="/admin/catalog">
              <Icon name="box" /> Manage catalog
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
                        {getCatalogProductImage(product)
                          ? <img className="admin-product-thumb" src={getCatalogProductImage(product)} alt="" loading="lazy" />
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

const PRODUCT_IMAGE_OVERRIDES = {
  'MTH-70-01': '/images/products/filipino-inspired-sun-necklace.jfif',
};

function getCatalogProductImage(product) {
  return PRODUCT_IMAGE_OVERRIDES[product.sku] || product.image;
}

const EMPTY_PRODUCT = {
  id: null, store_id: '', category_id: '', name: '', brand_id: '', description: '',
  base_price: '', sale_price: '', status: 'draft', is_featured: false,
  sku: '', stock: 0, image_url: '', term_ids: [], attribute_values: [],
};

export function AdminCatalogPage() {
  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stores, setStores] = useState([]);
  const [brands, setBrands] = useState([]);
  const [terms, setTerms] = useState([]);
  const [attributes, setAttributes] = useState([]);
  const [report, setReport] = useState(null);
  const [keyword, setKeyword] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryKeyword, setCategoryKeyword] = useState('');
  const [categoryStatus, setCategoryStatus] = useState('');
  const [termFilter, setTermFilter] = useState('tag');
  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);
  const [error, setError] = useState('');
  const [reportError, setReportError] = useState('');
  const [productModal, setProductModal] = useState(null);
  const [categoryModal, setCategoryModal] = useState(null);
  const [categoryImageFile, setCategoryImageFile] = useState(null);
  const [categoryImageUploading, setCategoryImageUploading] = useState(false);
  const categoryImageInputRef = useRef(null);
  const [brandModal, setBrandModal] = useState(null);
  const [termModal, setTermModal] = useState(null);
  const [attributeModal, setAttributeModal] = useState(null);
  const selectedProductCategory = productModal
    ? categories.find(category => Number(category.id) === Number(productModal.category_id))
    : null;
  const selectedProductParentId = selectedProductCategory?.parent_id || productModal?.category_id || '';

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [productResponse, categoryResponse, storeResponse, brandResponse, termResponse, attributeResponse] = await Promise.all([
        adminApi.catalog({ keyword, category_id: categoryFilter, brand_id: brandFilter, status: statusFilter }),
        adminApi.categories(),
        adminApi.stores(),
        adminApi.brands(),
        adminApi.terms(),
        adminApi.attributes(),
      ]);
      setProducts(productResponse.data?.products || []);
      setCategories(categoryResponse.data?.categories || []);
      setStores(storeResponse.data?.stores || []);
      setBrands(brandResponse.data?.brands || []);
      setTerms(termResponse.data?.terms || []);
      setAttributes(attributeResponse.data?.attributes || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadReport() {
    setReportLoading(true);
    setReportError('');
    try {
      const response = await adminApi.catalogReports();
      setReport(response.data || null);
    } catch (requestError) {
      setReportError(requestError.message);
    } finally {
      setReportLoading(false);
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
        attribute_values: productModal.attribute_values.filter(value => {
          const definition = attributes.find(attribute => Number(attribute.id) === Number(value.attribute_id));
          const assignedCategories = String(definition?.category_ids || '').split(',').filter(Boolean).map(Number);
          return String(value.attribute_value || '').trim() !== ''
            && (assignedCategories.length === 0 || assignedCategories.includes(Number(productModal.category_id)));
        }),
        product_id: productModal.id,
      });
      setProductModal(null);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeProduct(product) {
    if (!window.confirm(`Move ${product.name} to draft?`)) return;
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
        image_url: categoryModal.image_url || '',
        is_active: categoryModal.is_active,
        is_featured: categoryModal.is_featured,
        featured_sort_order: categoryModal.featured_sort_order || 0,
      });
      setCategoryModal(null);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function uploadCategoryImage() {
    if (!categoryImageFile) {
      setError('Choose an image file before uploading.');
      return;
    }
    setCategoryImageUploading(true);
    setError('');
    try {
      const response = await adminApi.uploadCategoryImage(categoryImageFile);
      setCategoryModal(current => current
        ? { ...current, image_url: response.data.url }
        : current);
      setCategoryImageFile(null);
      if (categoryImageInputRef.current) categoryImageInputRef.current.value = '';
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setCategoryImageUploading(false);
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

  async function toggleCategory(category, field) {
    setError('');
    try {
      await adminApi.catalogMutation({
        action: field === 'is_featured' ? 'set-category-featured' : 'set-category-status',
        category_id: category.id,
        [field]: Number(category[field]) !== 1,
        featured_sort_order: category.featured_sort_order || 0,
      });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function editProduct(product) {
    setError('');
    try {
      const response = await adminApi.productDetails(product.id);
      const attributeValues = response.data?.attribute_values || [];
      setProductModal({
        ...EMPTY_PRODUCT,
        id: product.id,
        store_id: product.store_id,
        category_id: product.category_id || '',
        name: product.name,
        brand_id: product.brand_id || '',
        brand: product.brand || '',
        description: product.description || '',
        base_price: product.base_price,
        sale_price: product.sale_price || '',
        status: product.status,
        is_featured: Number(product.is_featured) === 1,
        sku: product.sku || '',
        stock: product.stock,
        image_url: product.image || '',
        term_ids: (response.data?.terms || []).map(term => Number(term.id)),
        attribute_values: attributes.map(attribute => {
          const current = attributeValues.find(value => Number(value.attribute_id) === Number(attribute.id));
          return {
            attribute_id: Number(attribute.id),
            attribute_value: current?.attribute_value || '',
          };
        }),
      });
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function saveBrand(event) {
    event.preventDefault();
    try {
      await adminApi.catalogMutation({
        action: brandModal.id ? 'update-brand' : 'create-brand',
        brand_id: brandModal.id,
        name: brandModal.name,
        is_active: brandModal.is_active,
      });
      setBrandModal(null);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeBrand(brand) {
    if (!window.confirm(`Delete brand "${brand.name}"?`)) return;
    try {
      await adminApi.catalogMutation({ action: 'delete-brand', brand_id: brand.id });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function saveTerm(event) {
    event.preventDefault();
    try {
      await adminApi.catalogMutation({
        action: termModal.id ? 'update-term' : 'create-term',
        term_id: termModal.id,
        term: termModal.term,
        term_type: termModal.term_type,
      });
      setTermModal(null);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeTerm(term) {
    if (!window.confirm(`Delete "${term.term}"? This removes its product assignments.`)) return;
    try {
      await adminApi.catalogMutation({ action: 'delete-term', term_id: term.id });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function saveAttribute(event) {
    event.preventDefault();
    try {
      await adminApi.catalogMutation({
        action: attributeModal.id ? 'update-attribute' : 'create-attribute',
        attribute_id: attributeModal.id,
        name: attributeModal.name,
        value_type: attributeModal.value_type,
        is_filterable: attributeModal.is_filterable,
        category_ids: attributeModal.category_ids,
      });
      setAttributeModal(null);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeAttribute(attribute) {
    if (!window.confirm(`Delete attribute "${attribute.name}" and its saved values?`)) return;
    try {
      await adminApi.catalogMutation({ action: 'delete-attribute', attribute_id: attribute.id });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function toggleProductTerm(termId) {
    setProductModal(current => {
      const ids = current.term_ids || [];
      return {
        ...current,
        term_ids: ids.includes(Number(termId))
          ? ids.filter(id => id !== Number(termId))
          : [...ids, Number(termId)],
      };
    });
  }

  function setProductAttribute(attributeId, value) {
    setProductModal(current => ({
      ...current,
      attribute_values: current.attribute_values.map(item =>
        Number(item.attribute_id) === Number(attributeId)
          ? { ...item, attribute_value: value }
          : item
      ),
    }));
  }

  const visibleCategories = categories.filter(category => {
    const parentCategory = category.parent_id
      ? categories.find(parent => Number(parent.id) === Number(category.parent_id))
      : null;
    const matchesText = `${category.name} ${category.description || ''} ${parentCategory?.name || ''} ${parentCategory?.description || ''}`
      .toLowerCase().includes(categoryKeyword.trim().toLowerCase());
    const isActive = Number(category.is_active) === 1;
    return matchesText && (
      categoryStatus === ''
      || (categoryStatus === 'active' ? isActive : !isActive)
    );
  });
  const sectionTitle = CATALOG_SECTION_TITLES[tab] || 'Catalog';

  return (
    <AdminShell pageTitle={sectionTitle}>
      <section className="page-banner">
        <div>
          <h1>{sectionTitle}</h1>
          <p>Manage products, category structure, brands, search terms, attributes, and reports.</p>
        </div>
        {['products', 'categories', 'brands', 'terms', 'attributes'].includes(tab) && (
          <button className="btn-primary" type="button" onClick={() => {
            if (tab === 'products') setProductModal({
              ...EMPTY_PRODUCT,
              category_id: categoryFilter || '',
              attribute_values: attributes.map(attribute => ({
                attribute_id: Number(attribute.id), attribute_value: '',
              })),
            });
            if (tab === 'categories') {
              setCategoryImageFile(null);
              setCategoryModal({
                id: null, name: '', description: '', parent_id: '', sort_order: 0,
                image_url: '', is_active: true, is_featured: false, featured_sort_order: 0,
              });
            }
            if (tab === 'brands') setBrandModal({ id: null, name: '', is_active: true });
            if (tab === 'terms') setTermModal({ id: null, term: '', term_type: termFilter });
            if (tab === 'attributes') setAttributeModal({
              id: null, name: '', value_type: 'text', is_filterable: true, category_ids: [],
            });
          }}>
            {tab === 'products' ? 'Add catalog item' : tab === 'categories' ? 'Add category' : `Add ${tab === 'terms' ? termFilter : tab.slice(0, -1)}`}
          </button>
        )}
      </section>
      {error && <div className="admin-error" role="alert">{error}</div>}
      <div className="admin-tabs">
        <button type="button" className={tab === 'products' ? 'active' : ''} onClick={() => setTab('products')}>Products</button>
        <button type="button" className={tab === 'categories' ? 'active' : ''} onClick={() => setTab('categories')}>Categories</button>
        <button type="button" className={tab === 'terms' ? 'active' : ''} onClick={() => setTab('terms')}>Tags & keywords</button>
        <button type="button" className={tab === 'attributes' ? 'active' : ''} onClick={() => setTab('attributes')}>Attributes</button>
        <button type="button" className={tab === 'reports' ? 'active' : ''} onClick={() => { setTab('reports'); loadReport(); }}>Catalog report</button>
        <button type="button" className={tab === 'analytics' ? 'active' : ''} onClick={() => { setTab('analytics'); loadReport(); }}>Analytics</button>
      </div>
      {loading && ['products', 'categories', 'brands', 'terms', 'attributes'].includes(tab) ? <div className="panel">Loading catalog...</div> : tab === 'products' ? (
        <section className="panel">
          <div className="admin-toolbar">
            <input value={keyword} onChange={event => setKeyword(event.target.value)} placeholder="Search product names, brands, tags, or keywords" />
            <select value={categoryFilter} onChange={event => { setCategoryFilter(event.target.value); }}>
              <option value="">All categories</option>
              {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            <select value={brandFilter} onChange={event => setBrandFilter(event.target.value)}>
              <option value="">All brands</option>
              {brands.filter(brand => Number(brand.is_active) === 1).map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
            </select>
            <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
              <option value="">All statuses</option><option value="active">Active</option><option value="draft">Draft</option>
            </select>
            <button className="admin-secondary" type="button" onClick={load}>Apply</button>
          </div>
          <div className="table-scroll">
            <table className="data-table compact">
              <thead><tr><th>Product</th><th>Category</th><th>Subcategory</th><th>Store</th><th>Price</th><th>Stock</th><th>Status</th><th>Featured</th><th>Tags / keywords</th><th>Actions</th></tr></thead>
              <tbody>
                {products.map(product => {
                  const productCategory = categories.find(category => Number(category.id) === Number(product.category_id));
                  const parentCategory = productCategory?.parent_id
                    ? categories.find(category => Number(category.id) === Number(productCategory.parent_id))
                    : null;
                  return (
                    <tr key={product.id}>
                      <td className="admin-product-cell">
                        {getCatalogProductImage(product)
                          ? <img className="admin-product-thumb" src={getCatalogProductImage(product)} alt="" loading="lazy" />
                          : <span className="admin-product-thumb admin-product-placeholder" aria-hidden="true">M</span>}
                        <span><strong>{product.name}</strong><br />{product.sku || 'No SKU'}</span>
                      </td>
                      <td>{parentCategory?.name || productCategory?.name || product.category_name || '-'}</td>
                      <td>{parentCategory ? productCategory.name : '-'}</td>
                      <td>{product.store_name || '-'}</td>
                      <td>{Number(product.base_price).toLocaleString('en-PH', { style: 'currency', currency: 'PHP' })}</td>
                      <td>{product.stock}</td>
                      <td>{product.status}</td>
                      <td>{Number(product.is_featured) === 1 ? 'Yes' : 'No'}</td>
                      <td>{product.catalog_terms || '-'}</td>
                      <td>
                        <div className="admin-actions">
                          <button type="button" onClick={() => editProduct(product)}>Edit</button>
                          <button className="danger" type="button" onClick={() => removeProduct(product)}>Move to draft</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : tab === 'categories' ? (
        <section className="panel">
          <div className="admin-toolbar">
            <input value={categoryKeyword} onChange={event => setCategoryKeyword(event.target.value)} placeholder="Search categories" />
            <select value={categoryStatus} onChange={event => setCategoryStatus(event.target.value)}>
              <option value="">All statuses</option><option value="active">Active</option><option value="draft">Draft</option>
            </select>
          </div>
          <div className="table-scroll">
            <table className="data-table compact">
              <thead><tr><th>Image</th><th>Name</th><th>Type</th><th>Subcategories</th><th>Products</th><th>Active</th><th>Featured</th><th>Actions</th></tr></thead>
              <tbody>
                {visibleCategories.map(category => (
                  <tr key={category.id}>
                    <td>
                      <span className="admin-product-thumb admin-product-placeholder admin-category-image">
                        <CategoryIcon category={category} />
                      </span>
                    </td>
                    <td><strong>{category.name}</strong><br />{category.description || ''}</td>
                    <td>{category.parent_id ? 'Subcategory' : 'Category'}</td>
                    <td>{Number(category.subcategory_count) || 0}</td>
                    <td>{category.product_count}</td>
                    <td>{Number(category.is_active) === 1 ? 'Active' : 'Inactive'}</td>
                    <td>{Number(category.is_featured) === 1 ? 'Yes' : 'No'}</td>
                    <td>
                      <div className="admin-actions">
                        {!category.parent_id && (
                          <button type="button" onClick={() => {
                            setCategoryImageFile(null);
                            setCategoryModal({
                              id: null, name: '', description: '',
                              parent_id: category.id, sort_order: 0, image_url: '',
                              is_active: true, is_featured: false, featured_sort_order: 0,
                            });
                          }}>Add subcategory</button>
                        )}
                        <button type="button" onClick={() => {
                          setCategoryImageFile(null);
                          setCategoryModal({
                            id: category.id, name: category.name, description: category.description || '',
                            parent_id: category.parent_id || '', sort_order: category.sort_order || 0,
                            image_url: category.image_url || '',
                            is_active: Number(category.is_active) === 1,
                            is_featured: Number(category.is_featured) === 1,
                            featured_sort_order: category.featured_sort_order || 0,
                          });
                        }}>Edit</button>
                        <button type="button" onClick={() => toggleCategory(category, 'is_active')}>
                          {Number(category.is_active) === 1 ? 'Deactivate' : 'Activate'}
                        </button>
                        <button type="button" onClick={() => toggleCategory(category, 'is_featured')}>
                          {Number(category.is_featured) === 1 ? 'Unfeature' : 'Feature'}
                        </button>
                        <button className="danger" type="button" onClick={() => removeCategory(category)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : tab === 'brands' ? (
        <section className="panel">
          <div className="table-scroll"><table className="data-table compact">
            <thead><tr><th>Brand</th><th>Slug</th><th>Products</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>{brands.map(brand => (
              <tr key={brand.id}>
                <td>{brand.name}</td><td>{brand.slug}</td><td>{Number(brand.product_count)}</td>
                <td>{Number(brand.is_active) === 1 ? 'Active' : 'Inactive'}</td>
                <td><div className="admin-actions">
                  <button type="button" onClick={() => setBrandModal({
                    id: brand.id, name: brand.name, is_active: Number(brand.is_active) === 1,
                  })}>Edit</button>
                  <button className="danger" type="button" onClick={() => removeBrand(brand)}>Delete</button>
                </div></td>
              </tr>
            ))}</tbody>
          </table></div>
        </section>
      ) : tab === 'terms' ? (
        <section className="panel">
          <div className="admin-toolbar">
            <select value={termFilter} onChange={event => setTermFilter(event.target.value)}>
              <option value="tag">Tags</option><option value="keyword">Keywords</option>
            </select>
          </div>
          <div className="table-scroll"><table className="data-table compact">
            <thead><tr><th>Term</th><th>Slug</th><th>Products</th><th>Actions</th></tr></thead>
            <tbody>{terms.filter(term => term.term_type === termFilter).map(term => (
              <tr key={term.id}><td>{term.term}</td><td>{term.slug}</td><td>{Number(term.product_count)}</td>
                <td><div className="admin-actions">
                  <button type="button" onClick={() => setTermModal({
                    id: term.id, term: term.term, term_type: term.term_type,
                  })}>Edit</button>
                  <button className="danger" type="button" onClick={() => removeTerm(term)}>Delete</button>
                </div></td>
              </tr>
            ))}</tbody>
          </table></div>
        </section>
      ) : tab === 'attributes' ? (
        <section className="panel">
          <div className="table-scroll"><table className="data-table compact">
            <thead><tr><th>Attribute</th><th>Value type</th><th>Filterable</th><th>Categories</th><th>Actions</th></tr></thead>
            <tbody>{attributes.map(attribute => {
              const categoryIds = String(attribute.category_ids || '').split(',').filter(Boolean).map(Number);
              return (
                <tr key={attribute.id}>
                  <td>{attribute.name}</td><td>{attribute.value_type}</td>
                  <td>{Number(attribute.is_filterable) === 1 ? 'Yes' : 'No'}</td>
                  <td>{categories.filter(category => categoryIds.includes(Number(category.id))).map(category => category.name).join(', ') || 'All categories'}</td>
                  <td><div className="admin-actions">
                    <button type="button" onClick={() => setAttributeModal({
                      id: attribute.id, name: attribute.name, value_type: attribute.value_type,
                      is_filterable: Number(attribute.is_filterable) === 1, category_ids: categoryIds,
                    })}>Edit</button>
                    <button className="danger" type="button" onClick={() => removeAttribute(attribute)}>Delete</button>
                  </div></td>
                </tr>
              );
            })}</tbody>
          </table></div>
        </section>
      ) : (
        <section className="admin-report-content">
          {reportError && <div className="admin-error" role="alert">{reportError}</div>}
          {reportLoading ? <div className="panel">Loading report...</div> : report ? (
            <>
              <div className="stats-grid">
                {[
                  ['Products', report.summary?.total_products],
                  ['Active products', report.summary?.active_products],
                  ['Categories', report.summary?.total_categories],
                  ['Brands', report.summary?.active_brands],
                  ['Tags', report.summary?.total_tags],
                  ['Keywords', report.summary?.total_keywords],
                  ['Attributes', report.summary?.total_attributes],
                  ['Available stock', report.summary?.available_stock],
                ].map(([label, value]) => (
                  <article className="panel admin-stat-card" key={label}>
                    <p className="admin-stat-label">{label}</p>
                    <p className="admin-stat-value">{Number(value || 0).toLocaleString()}</p>
                  </article>
                ))}
              </div>
              {tab === 'reports' ? (
                <section className="panel">
                  <h2>Products by category</h2>
                  <div className="table-scroll"><table className="data-table compact">
                    <thead><tr><th>Category</th><th>Products</th><th>Active products</th><th>Featured</th></tr></thead>
                    <tbody>{(report.categories || []).map(category => (
                      <tr key={category.id}><td>{category.name}</td><td>{Number(category.product_count)}</td>
                        <td>{Number(category.active_product_count)}</td><td>{Number(category.is_featured) === 1 ? 'Yes' : 'No'}</td>
                      </tr>
                    ))}</tbody>
                  </table></div>
                </section>
              ) : (
                <section className="panel">
                  <h2>Top-selling products</h2>
                  <p className="panel-desc">Sales and item revenue exclude cancelled orders.</p>
                  <div className="table-scroll"><table className="data-table compact">
                    <thead><tr><th>Product</th><th>Category</th><th>Units sold</th><th>Revenue</th></tr></thead>
                    <tbody>{(report.top_products || []).map(product => (
                      <tr key={product.id}><td>{product.name}</td><td>{product.category_name || '-'}</td>
                        <td>{Number(product.units_sold)}</td>
                        <td>{Number(product.revenue).toLocaleString('en-PH', { style: 'currency', currency: 'PHP' })}</td>
                      </tr>
                    ))}</tbody>
                  </table></div>
                  <h2 className="admin-report-subheading">Products by brand</h2>
                  <div className="table-scroll"><table className="data-table compact">
                    <thead><tr><th>Brand</th><th>Product count</th></tr></thead>
                    <tbody>{(report.brands || []).map(brand => (
                      <tr key={brand.id}><td>{brand.name}</td><td>{Number(brand.product_count)}</td></tr>
                    ))}</tbody>
                  </table></div>
                </section>
              )}
            </>
          ) : !reportError ? <div className="panel">No report data is available.</div> : null}
        </section>
      )}

      {productModal && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setProductModal(null)}>
          <form className="admin-modal" onSubmit={saveProduct}>
            <h2 style={{ marginTop: 0 }}>{productModal.id ? 'Edit catalog item' : 'Add catalog item'}</h2>
            <div className="admin-modal-grid">
              <div className="admin-field"><label>Name</label><input value={productModal.name} onChange={event => setProductModal({ ...productModal, name: event.target.value })} required /></div>
              <div className="admin-field"><label>Brand</label><select value={productModal.brand_id} onChange={event => setProductModal({ ...productModal, brand_id: event.target.value, brand: '' })}><option value="">No managed brand</option>{brands.filter(brand => Number(brand.is_active) === 1).map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}</select></div>
              <div className="admin-field"><label>Store</label><select value={productModal.store_id} onChange={event => setProductModal({ ...productModal, store_id: event.target.value })} required><option value="">Select store</option>{stores.map(store => <option key={store.id} value={store.id}>{store.name}</option>)}</select></div>
              <div className="admin-field"><label>Category</label><select value={selectedProductParentId} onChange={event => setProductModal({ ...productModal, category_id: event.target.value })} required><option value="">Select category</option>{categories.filter(category => !category.parent_id && Number(category.is_active) === 1).map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
              <div className="admin-field"><label>Subcategory</label><select value={selectedProductCategory?.parent_id ? productModal.category_id : ''} onChange={event => setProductModal({ ...productModal, category_id: event.target.value || String(selectedProductParentId) })} disabled={!selectedProductParentId}><option value="">No subcategory</option>{categories.filter(category => Number(category.parent_id) === Number(selectedProductParentId) && Number(category.is_active) === 1).map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
              <div className="admin-field"><label>Price</label><input type="number" min="0" step="0.01" value={productModal.base_price} onChange={event => setProductModal({ ...productModal, base_price: event.target.value })} required /></div>
              <div className="admin-field"><label>Sale price</label><input type="number" min="0" step="0.01" value={productModal.sale_price} onChange={event => setProductModal({ ...productModal, sale_price: event.target.value })} /></div>
              <div className="admin-field"><label>SKU/Product ID</label><input value={productModal.sku} onChange={event => setProductModal({ ...productModal, sku: event.target.value })} /></div>
              <div className="admin-field"><label>Stock quantity</label><input type="number" min="0" value={productModal.stock} onChange={event => setProductModal({ ...productModal, stock: event.target.value })} /></div>
              <div className="admin-field"><label>Status</label><select value={productModal.status} onChange={event => setProductModal({ ...productModal, status: event.target.value })}><option value="draft">Draft</option><option value="active">Active</option></select></div>
              <div className="admin-field"><label>Image URL</label><input value={productModal.image_url} onChange={event => setProductModal({ ...productModal, image_url: event.target.value })} /></div>
            </div>
            <label className="admin-check-field"><input type="checkbox" checked={productModal.is_featured} onChange={event => setProductModal({ ...productModal, is_featured: event.target.checked })} /> Featured product</label>
            <div className="admin-field" style={{ marginTop: 12 }}><label>Description</label><textarea value={productModal.description} onChange={event => setProductModal({ ...productModal, description: event.target.value })} /></div>
            <section className="admin-form-section">
              <h3>Tags and search keywords</h3>
              <div className="admin-check-list">
                {terms.map(term => (
                  <label key={term.id}><input type="checkbox" checked={(productModal.term_ids || []).includes(Number(term.id))} onChange={() => toggleProductTerm(term.id)} />
                    {term.term} <small>({term.term_type})</small>
                  </label>
                ))}
                {terms.length === 0 && <p className="panel-desc">Create tags or keywords in the Tags & keywords tab first.</p>}
              </div>
            </section>
            <section className="admin-form-section">
              <h3>Product attributes</h3>
              <div className="admin-modal-grid">
                {attributes.filter(attribute => {
                  const assignedCategories = String(attribute.category_ids || '').split(',').filter(Boolean).map(Number);
                  return assignedCategories.length === 0 || assignedCategories.includes(Number(productModal.category_id));
                }).map(attribute => (
                  <div className="admin-field" key={attribute.id}>
                    <label>{attribute.name} ({attribute.value_type})</label>
                    <input
                      type={attribute.value_type === 'number' ? 'number' : 'text'}
                      value={productModal.attribute_values.find(value => Number(value.attribute_id) === Number(attribute.id))?.attribute_value || ''}
                      onChange={event => setProductAttribute(attribute.id, event.target.value)}
                    />
                  </div>
                ))}
                {attributes.length === 0 && <p className="panel-desc">Create attributes in the Attributes tab first.</p>}
              </div>
            </section>
            <div className="admin-modal-actions"><button className="admin-secondary" type="button" onClick={() => setProductModal(null)}>Cancel</button><button className="admin-primary" type="submit">Save catalog item</button></div>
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
            <div className="admin-field">
              <label htmlFor="category-image-file">Upload category image</label>
              <input
                ref={categoryImageInputRef}
                id="category-image-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={event => setCategoryImageFile(event.target.files?.[0] || null)}
              />
              <small>JPG, PNG, or WebP; maximum 5 MB.</small>
              <button
                className="admin-secondary"
                type="button"
                disabled={!categoryImageFile || categoryImageUploading}
                onClick={uploadCategoryImage}
              >
                {categoryImageUploading ? 'Uploading image...' : 'Upload image'}
              </button>
            </div>
            {categoryModal.image_url && (
              <div className="admin-category-upload-preview">
                <img src={categoryModal.image_url} alt="Category image preview" />
              </div>
            )}
            <div className="admin-field"><label>Category image URL</label><input type="text" value={categoryModal.image_url} onChange={event => setCategoryModal({ ...categoryModal, image_url: event.target.value })} placeholder="Uploaded image URL or https://..." /></div>
            <div className="admin-field"><label>Featured order</label><input type="number" value={categoryModal.featured_sort_order} onChange={event => setCategoryModal({ ...categoryModal, featured_sort_order: event.target.value })} /></div>
            <label className="admin-check-field"><input type="checkbox" checked={categoryModal.is_active} onChange={event => setCategoryModal({ ...categoryModal, is_active: event.target.checked })} /> Active category</label>
            <label className="admin-check-field"><input type="checkbox" checked={categoryModal.is_featured} onChange={event => setCategoryModal({ ...categoryModal, is_featured: event.target.checked })} /> Featured category</label>
            <div className="admin-field"><label>Description</label><textarea value={categoryModal.description} onChange={event => setCategoryModal({ ...categoryModal, description: event.target.value })} /></div>
            <div className="admin-modal-actions"><button className="admin-secondary" type="button" onClick={() => { setCategoryModal(null); setCategoryImageFile(null); }}>Cancel</button><button className="admin-primary" type="submit" disabled={categoryImageUploading}>Save category</button></div>
          </form>
        </div>
      )}
      {brandModal && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setBrandModal(null)}>
          <form className="admin-modal" onSubmit={saveBrand}>
            <h2>{brandModal.id ? 'Edit brand' : 'Add brand'}</h2>
            <div className="admin-field"><label>Brand name</label><input value={brandModal.name} onChange={event => setBrandModal({ ...brandModal, name: event.target.value })} required maxLength={100} /></div>
            <label className="admin-check-field"><input type="checkbox" checked={brandModal.is_active} onChange={event => setBrandModal({ ...brandModal, is_active: event.target.checked })} /> Active</label>
            <div className="admin-modal-actions"><button className="admin-secondary" type="button" onClick={() => setBrandModal(null)}>Cancel</button><button className="admin-primary" type="submit">Save brand</button></div>
          </form>
        </div>
      )}
      {termModal && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setTermModal(null)}>
          <form className="admin-modal" onSubmit={saveTerm}>
            <h2>{termModal.id ? 'Edit term' : 'Add term'}</h2>
            <div className="admin-field"><label>Term</label><input value={termModal.term} onChange={event => setTermModal({ ...termModal, term: event.target.value })} required maxLength={100} /></div>
            <div className="admin-field"><label>Type</label><select value={termModal.term_type} onChange={event => setTermModal({ ...termModal, term_type: event.target.value })}><option value="tag">Tag</option><option value="keyword">Keyword</option></select></div>
            <div className="admin-modal-actions"><button className="admin-secondary" type="button" onClick={() => setTermModal(null)}>Cancel</button><button className="admin-primary" type="submit">Save term</button></div>
          </form>
        </div>
      )}
      {attributeModal && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setAttributeModal(null)}>
          <form className="admin-modal" onSubmit={saveAttribute}>
            <h2>{attributeModal.id ? 'Edit attribute' : 'Add attribute'}</h2>
            <div className="admin-field"><label>Attribute name</label><input value={attributeModal.name} onChange={event => setAttributeModal({ ...attributeModal, name: event.target.value })} required maxLength={100} /></div>
            <div className="admin-field"><label>Value type</label><select value={attributeModal.value_type} onChange={event => setAttributeModal({ ...attributeModal, value_type: event.target.value })}><option value="text">Text</option><option value="number">Number</option><option value="boolean">Boolean</option></select></div>
            <label className="admin-check-field"><input type="checkbox" checked={attributeModal.is_filterable} onChange={event => setAttributeModal({ ...attributeModal, is_filterable: event.target.checked })} /> Allow filtering by this attribute</label>
            <div className="admin-form-section"><h3>Categories using this attribute</h3><div className="admin-check-list">
              {categories.map(category => {
                const id = Number(category.id);
                const selected = attributeModal.category_ids.includes(id);
                return <label key={id}><input type="checkbox" checked={selected} onChange={() => setAttributeModal(current => ({
                  ...current,
                  category_ids: selected
                    ? current.category_ids.filter(categoryId => categoryId !== id)
                    : [...current.category_ids, id],
                }))} />{category.name}</label>;
              })}
            </div></div>
            <div className="admin-modal-actions"><button className="admin-secondary" type="button" onClick={() => setAttributeModal(null)}>Cancel</button><button className="admin-primary" type="submit">Save attribute</button></div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
