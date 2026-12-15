import { findCanonicalCategory } from '../../utils/categories';

export default function CategoryIcon({ category }) {
  const categoryKey = category?.key || findCanonicalCategory(category)?.key
    || (String(category?.slug || category?.name || '').toLowerCase().includes('jewel') ? 'jewelry' : '');
  const shape = ({
    electronics: 'electronics',
    fashion: 'fashion',
    'beauty-personal-care': 'beauty',
    'home-living': 'home',
    'groceries-food': 'groceries',
    'health-wellness': 'wellness',
    'sports-outdoor': 'sports',
    jewelry: 'jewelry',
    'toys-kids-baby': 'toys',
    automotive: 'automotive',
    'books-media-education': 'books',
    pets: 'pets',
    services: 'services',
  })[categoryKey] || 'bag';

  return (
    <svg
      className="cat-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {shape === 'electronics' && (
        <>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="M9 6h6m-4 12h2" />
        </>
      )}
      {shape === 'home' && (
        <>
          <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
        </>
      )}
      {shape === 'wellness' && (
        <>
          <path d="M20.5 3.5C12 4 6 8 6 14a6 6 0 0 0 6 6c6 0 10-6 8.5-16.5Z" />
          <path d="M4 21c3-5 7-8 12-11" />
        </>
      )}
      {shape === 'beauty' && (
        <>
          <path d="m12 3 2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1z" />
          <path d="M19 3v3m1.5-1.5h-3M5 18v2m1-1H4" />
        </>
      )}
      {shape === 'jewelry' && (
        <>
          <path d="m12 3 7 6-7 12L5 9l7-6Z" />
          <path d="M5 9h14M9 4l3 5 3-5m-3 5v12" />
        </>
      )}
      {shape === 'sports' && (
        <>
          <path d="M7 8v8m-3-6v4m16-4v4m-3-6v8M4 12h3m10 0h3m-10 0h4" />
        </>
      )}
      {shape === 'fashion' && (
        <>
          <path d="m8 4 4 2 4-2 5 4-3 4-2-1v9H8v-9l-2 1-3-4z" />
        </>
      )}
      {shape === 'groceries' && (
        <>
          <path d="M4 10h16l-1.5 10h-13z" />
          <path d="M3 7l1 3m17-3-1 3M8 10l2 10m4-10-2 10m3-10 2 10" />
          <path d="M7 7c.5-2 2-3 3.5-3S13 5 13 7m0 0c.5-2 2-3 3.5-3S20 5 20 7" />
        </>
      )}
      {shape === 'toys' && (
        <>
          <circle cx="7.5" cy="6.5" r="2.5" />
          <circle cx="16.5" cy="6.5" r="2.5" />
          <circle cx="12" cy="11" r="6" />
          <path d="M10 11h.01m4 0h.01m-3 2a1.5 1.5 0 0 0 2 0m-6 4c-2 1-3 2-3 4m12-4c2 1 3 2 3 4" />
        </>
      )}
      {shape === 'automotive' && (
        <>
          <path d="m4 14 2-6h12l2 6v5h-2v-2H6v2H4z" />
          <path d="m7 8 1-3h8l1 3M5 14h14m-12 2h.01m10 0h.01" />
        </>
      )}
      {shape === 'books' && (
        <>
          <path d="M12 7c-2-2-5-3-9-2v13c4-1 7 0 9 2m0-13c2-2 5-3 9-2v13c-4-1-7 0-9 2z" />
          <path d="M12 7v13m-5-11h2m5 0h3m-10 3h2m5 0h3" />
        </>
      )}
      {shape === 'pets' && (
        <>
          <ellipse cx="12" cy="16" rx="4.5" ry="3.5" />
          <circle cx="6.5" cy="10" r="2" />
          <circle cx="10" cy="6.5" r="2" />
          <circle cx="14" cy="6.5" r="2" />
          <circle cx="17.5" cy="10" r="2" />
        </>
      )}
      {shape === 'services' && (
        <>
          <rect x="3" y="8" width="18" height="12" rx="2" />
          <path d="M9 8V5h6v3M3 13h18m-11 0v2h4v-2" />
        </>
      )}
      {shape === 'bag' && (
        <>
          <path d="M5 8h14l1 13H4z" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
        </>
      )}
    </svg>
  );
}
