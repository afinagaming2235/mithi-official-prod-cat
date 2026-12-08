export const CATEGORIES = [
  { key: 'electronics', label: 'Electronics', aliases: ['electronics'], fallbackSlug: 'electronics' },
  { key: 'fashion', label: 'Fashion', aliases: ['fashion'], fallbackSlug: 'fashion' },
  { key: 'beauty-personal-care', label: 'Beauty & Personal Care', aliases: ['beauty'], fallbackSlug: 'beauty' },
  { key: 'home-living', label: 'Home & Living', aliases: ['home-living'], fallbackSlug: 'home-living' },
  { key: 'groceries-food', label: 'Groceries & Food', aliases: ['groceries-food', 'groceries-and-food', 'groceries'] },
  { key: 'health-wellness', label: 'Health & Wellness', aliases: ['wellness', 'health'], fallbackSlug: 'wellness' },
  { key: 'sports-outdoor', label: 'Sports & Outdoor', aliases: ['sports-outdoors', 'sports-and-outdoors', 'sports'], fallbackSlug: 'sports-outdoors' },
  { key: 'toys-kids-baby', label: 'Toys, Kids & Baby', aliases: ['toys-kids-baby', 'toys-kids-and-baby', 'toys'] },
  { key: 'automotive', label: 'Automotive', aliases: ['automotive', 'auto'] },
  { key: 'books-media-education', label: 'Books, Media & Education', aliases: ['books-media-education', 'books-media-and-education', 'books'] },
  { key: 'pets', label: 'Pets', aliases: ['pets'] },
  { key: 'services', label: 'Services', aliases: ['services'] },
];

const normalizeCategoryKey = value => String(value || '')
  .toLowerCase()
  .replace(/&/g, 'and')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

function categoryTokens(category) {
  return [
    normalizeCategoryKey(category?.slug || category?.key),
    normalizeCategoryKey(category?.name || category?.label),
  ].filter(Boolean);
}

export function findCanonicalCategory(category) {
  const tokens = categoryTokens(typeof category === 'string' ? { slug: category } : category);
  return CATEGORIES.find(item => tokens.some(token => token === item.key || token === normalizeCategoryKey(item.label)))
    || CATEGORIES.find(item => tokens.some(token => item.aliases.includes(token)))
    || null;
}

export function findBackendCategory(categories, definition) {
  const isExactMatch = category => categoryTokens(category)
    .some(token => token === definition.key || token === normalizeCategoryKey(definition.label));
  const isAliasMatch = category => categoryTokens(category)
    .some(token => definition.aliases.includes(token));

  return categories.find(isExactMatch) || categories.find(isAliasMatch) || null;
}

export function getCategoryLabel(category) {
  const definition = findCanonicalCategory(category);
  if (definition) return definition.label;
  return typeof category === 'string' ? category : category?.name || category?.label || '';
}
