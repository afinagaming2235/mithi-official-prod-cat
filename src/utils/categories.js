export const CATEGORIES = [
  { key: 'electronics', label: 'Electronics', aliases: ['electronics'], fallbackSlug: 'electronics' },
  { key: 'fashion', label: 'Fashion & Accessories', aliases: ['fashion', 'fashion-accessories', 'fashion-and-accessories'], fallbackSlug: 'fashion-accessories' },
  { key: 'beauty-personal-care', label: 'Beauty & Personal Care', aliases: ['beauty', 'beauty-personal-care', 'beauty-and-personal-care'], fallbackSlug: 'beauty-personal-care' },
  { key: 'home-living', label: 'Arts, Crafts & Home', aliases: ['home-living', 'home-and-living', 'arts-crafts-home', 'arts-and-crafts-home'], fallbackSlug: 'arts-crafts-home' },
  { key: 'groceries-food', label: 'Food & Beverages', aliases: ['groceries-food', 'groceries-and-food', 'groceries', 'food', 'food-beverages', 'food-and-beverages'], fallbackSlug: 'food-beverages' },
  { key: 'health-wellness', label: 'Health & Wellness', aliases: ['wellness', 'health'], fallbackSlug: 'health-wellness' },
  { key: 'sports-outdoor', label: 'Sports & Outdoors', aliases: ['sports-outdoors', 'sports-and-outdoors', 'sports'], fallbackSlug: 'sports-outdoors' },
  { key: 'jewelry', label: 'Jewelry & Accessories', aliases: ['jewelry', 'jewelry-accessories', 'jewelry-and-accessories'], fallbackSlug: 'jewelry-accessories' },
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
