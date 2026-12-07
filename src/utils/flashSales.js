export const LAST_VIEWED_KEY = 'mithi_last_viewed';

function readHistory(key) {
  try {
    const items = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(items) ? items.filter(item => item && item.id != null) : [];
  } catch {
    return [];
  }
}

export function readRecentlyViewed(userId = null) {
  const key = userId == null ? LAST_VIEWED_KEY : `${LAST_VIEWED_KEY}:user:${userId}`;
  return readHistory(key);
}

export function rememberViewed(item, userId = null) {
  try {
    const entry = {
      id: item.id,
      name: item.name,
      price: item.price,
      image: item.image || null,
      at: Date.now(),
    };
    const keys = new Set([LAST_VIEWED_KEY]);
    if (userId != null) keys.add(`${LAST_VIEWED_KEY}:user:${userId}`);
    for (const key of keys) {
      const items = readHistory(key).filter(viewed => String(viewed.id) !== String(item.id));
      items.unshift(entry);
      localStorage.setItem(key, JSON.stringify(items.slice(0, 30)));
    }
  } catch {
    // Product browsing still works when storage is unavailable.
  }
}

export function rankFlashSaleProducts(products, preferredIds = new Set()) {
  const preferenceOrder = new Map(Array.from(preferredIds, (id, index) => [String(id), index]));
  return (Array.isArray(products) ? products : [])
    .filter(product => (
      Number(product.sale_price) > 0
      && Number(product.base_price) > Number(product.sale_price)
    ))
    .sort((a, b) => {
      const aRank = preferenceOrder.get(String(a.id));
      const bRank = preferenceOrder.get(String(b.id));
      if (aRank !== undefined || bRank !== undefined) {
        if (aRank === undefined) return 1;
        if (bRank === undefined) return -1;
        if (aRank !== bRank) return aRank - bRank;
      }
      return (Number(a.sale_price) / Number(a.base_price))
        - (Number(b.sale_price) / Number(b.base_price));
    })
    .map(product => ({
      ...product,
      price: Number(product.sale_price),
      off: Math.round((1 - Number(product.sale_price) / Number(product.base_price)) * 100),
    }));
}
