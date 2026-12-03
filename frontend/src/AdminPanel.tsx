import React, { useCallback, useEffect, useState } from 'react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'makemythali_admin_token';

type AdminTab = 'orders' | 'menu' | 'offers' | 'home';

interface AdminSnapshot {
  stats: {
    total_orders: number;
    total_users: number;
    total_food_items: number;
    available_items_count: number;
    total_revenue: number;
    preparing_orders: number;
    on_the_way_orders: number;
    delivered_orders: number;
    thali_orders_count: number;
    active_offers_count: number;
  };
  recent_orders: any[];
  food_items: any[];
  offers: any[];
  home_config: any;
  resolved_meal_type?: string;
}

async function adminFetch(path: string, token: string | null, options: RequestInit = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Backend connect nahi hai. Vercel me VITE_API_BASE_URL set karein.');
  }
  const data = await res.json();
  if (!res.ok || data?.success === false) {
    const err = new Error(data?.message || `Request failed (${res.status})`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data;
}

export default function AdminPanel() {
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(TOKEN_KEY));
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);

  const [tab, setTab] = useState<AdminTab>('orders');
  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [notice, setNotice] = useState('');

  // Add food item form
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemSize, setItemSize] = useState('300 grams');
  const [itemMealType, setItemMealType] = useState<'lunch' | 'dinner'>('lunch');
  const [itemCuisine, setItemCuisine] = useState('north-indian');
  const [itemVeg, setItemVeg] = useState(true);
  const [itemDesc, setItemDesc] = useState('');

  // Add offer form
  const [offerTitle, setOfferTitle] = useState('');
  const [offerCode, setOfferCode] = useState('');
  const [offerType, setOfferType] = useState<'percentage' | 'flat'>('percentage');
  const [offerValue, setOfferValue] = useState('20');
  const [offerMinOrder, setOfferMinOrder] = useState('150');

  // Home config form
  const [mealOverride, setMealOverride] = useState('auto');
  const [heroTitle, setHeroTitle] = useState('');
  const [heroSubtitle, setHeroSubtitle] = useState('');
  const [promoText, setPromoText] = useState('');

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(prev => (prev === msg ? '' : prev)), 3000);
  };

  const loadSnapshot = useCallback(
    async (activeToken: string | null) => {
      if (!activeToken) return;
      setLoading(true);
      try {
        const data = await adminFetch('/admin/api/live-snapshot', activeToken);
        setSnapshot(data);
        if (data.home_config) {
          setMealOverride(data.home_config.meal_mode_override || 'auto');
          setHeroTitle(data.home_config.hero_title || '');
          setHeroSubtitle(data.home_config.hero_subtitle || '');
          setPromoText(data.home_config.promo_banner_text || '');
        }
      } catch (err: any) {
        if (err?.status === 401) {
          sessionStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setAuthError('Session expired. Dobara login karein.');
        } else {
          setAuthError(err?.message || 'Backend load nahi ho paaya');
        }
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (token) {
      loadSnapshot(token);
    }
  }, [token, loadSnapshot]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);
    try {
      const res = await adminFetch('/admin/api/login', null, {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      sessionStorage.setItem(TOKEN_KEY, res.token);
      setToken(res.token);
      setPassword('');
    } catch (err: any) {
      setAuthError(err?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setSnapshot(null);
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      const res = await adminFetch(`/admin/api/orders/${orderId}/status`, token, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      if (res.snapshot) setSnapshot(res.snapshot);
      flash(`Order status -> ${status}`);
    } catch (err: any) {
      flash(err?.message || 'Status update failed');
    }
  };

  const quickToggle = async (target: 'food_item' | 'offer', id: string) => {
    try {
      const res = await adminFetch('/admin/api/quick-toggle', token, {
        method: 'POST',
        body: JSON.stringify({ target, id }),
      });
      if (res.snapshot) setSnapshot(res.snapshot);
      flash('Updated!');
    } catch (err: any) {
      flash(err?.message || 'Toggle failed');
    }
  };

  const addFoodItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/admin/api/food-items', token, {
        method: 'POST',
        body: JSON.stringify({
          name: itemName,
          price: Number(itemPrice),
          size: itemSize,
          meal_type: itemMealType,
          cuisine_type: itemCuisine,
          is_veg: itemVeg,
          description: itemDesc,
        }),
      });
      if (res.snapshot) setSnapshot(res.snapshot);
      setItemName('');
      setItemPrice('');
      setItemDesc('');
      flash('Food item added!');
    } catch (err: any) {
      flash(err?.message || 'Add item failed');
    }
  };

  const deleteFoodItem = async (id: string) => {
    try {
      const res = await adminFetch(`/admin/api/food-items/${id}`, token, { method: 'DELETE' });
      if (res.snapshot) setSnapshot(res.snapshot);
      flash('Food item deleted');
    } catch (err: any) {
      flash(err?.message || 'Delete failed');
    }
  };

  const addOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/admin/api/offers', token, {
        method: 'POST',
        body: JSON.stringify({
          title: offerTitle,
          code: offerCode,
          discount_type: offerType,
          discount_value: Number(offerValue),
          min_order: Number(offerMinOrder),
        }),
      });
      if (res.snapshot) setSnapshot(res.snapshot);
      setOfferTitle('');
      setOfferCode('');
      flash('Offer added!');
    } catch (err: any) {
      flash(err?.message || 'Add offer failed');
    }
  };

  const deleteOffer = async (id: string) => {
    try {
      const res = await adminFetch(`/admin/api/offers/${id}`, token, { method: 'DELETE' });
      if (res.snapshot) setSnapshot(res.snapshot);
      flash('Offer deleted');
    } catch (err: any) {
      flash(err?.message || 'Delete failed');
    }
  };

  const saveHomeConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminFetch('/admin/api/home-config', token, {
        method: 'POST',
        body: JSON.stringify({
          meal_mode_override: mealOverride,
          hero_title: heroTitle,
          hero_subtitle: heroSubtitle,
          promo_banner_text: promoText,
        }),
      });
      await loadSnapshot(token);
      flash('Home config saved!');
    } catch (err: any) {
      flash(err?.message || 'Save failed');
    }
  };

  const shellStyle: React.CSSProperties = {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, #0f172a 100%)',
    color: '#f8fafc',
    padding: '24px 16px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  };

  const cardStyle: React.CSSProperties = {
    background: 'rgba(15, 23, 42, 0.72)',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: 18,
    padding: 20,
    backdropFilter: 'blur(12px)',
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.18)',
    background: 'rgba(255,255,255,0.06)',
    color: '#fff',
    fontSize: 14,
    boxSizing: 'border-box',
  };

  const btnPrimary: React.CSSProperties = {
    background: 'linear-gradient(135deg, #ff6b35, #f97316)',
    color: '#fff',
    border: 'none',
    borderRadius: 10,
    padding: '10px 16px',
    fontWeight: 700,
    cursor: 'pointer',
  };

  if (!token) {
    return (
      <div style={{ ...shellStyle, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <form onSubmit={handleLogin} style={{ ...cardStyle, width: '100%', maxWidth: 400 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h1 style={{ margin: 0, fontSize: 22 }}>MakeMyThali Admin</h1>
            <a href="/" style={{ color: '#fb923c', fontSize: 13, textDecoration: 'none', fontWeight: 700 }}>
              ← Store
            </a>
          </div>
          <p style={{ margin: '0 0 18px', fontSize: 13, color: '#cbd5e1' }}>
            Admin panel access karne ke liye login karein.
          </p>
          {authError && (
            <div style={{ background: 'rgba(239,68,68,0.2)', border: '1px solid #ef4444', padding: 10, borderRadius: 10, marginBottom: 12, fontSize: 13 }}>
              {authError}
            </div>
          )}
          <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>Username</label>
          <input
            style={{ ...inputStyle, marginBottom: 12 }}
            value={username}
            onChange={e => setUsername(e.target.value)}
            required
          />
          <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>Password</label>
          <input
            type="password"
            style={{ ...inputStyle, marginBottom: 18 }}
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />
          <button type="submit" style={{ ...btnPrimary, width: '100%' }} disabled={loading}>
            {loading ? 'Logging in...' : 'Login to Admin Panel'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div style={shellStyle}>
      <div style={{ maxWidth: 1140, margin: '0 auto' }}>
        <header style={{ ...cardStyle, display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22 }}>MakeMyThali Admin Panel</h1>
            <div style={{ fontSize: 13, color: '#94a3b8' }}>
              Backend: {API_BASE || 'Same-origin (/admin/api)'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => loadSnapshot(token)} style={{ ...btnPrimary, background: 'rgba(255,255,255,0.1)' }}>
              🔄 Refresh
            </button>
            <a href="/" style={{ ...btnPrimary, background: 'rgba(255,255,255,0.1)', textDecoration: 'none' }}>
              🏠 Store
            </a>
            <button onClick={handleLogout} style={{ ...btnPrimary, background: '#dc2626' }}>
              Logout
            </button>
          </div>
        </header>

        {notice && (
          <div style={{ background: 'rgba(34,197,94,0.2)', border: '1px solid #22c55e', padding: '10px 14px', borderRadius: 12, marginBottom: 16 }}>
            {notice}
          </div>
        )}

        {snapshot && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 20 }}>
            {[
              ['Total Orders', snapshot.stats.total_orders],
              ['Revenue', `₹${snapshot.stats.total_revenue}`],
              ['Preparing', snapshot.stats.preparing_orders],
              ['On The Way', snapshot.stats.on_the_way_orders],
              ['Delivered', snapshot.stats.delivered_orders],
              ['Menu Items', `${snapshot.stats.available_items_count}/${snapshot.stats.total_food_items}`],
            ].map(([label, val]) => (
              <div key={String(label)} style={cardStyle}>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>{label}</div>
                <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{val}</div>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
          {(
            [
              ['orders', '📦 Orders'],
              ['menu', '🍽️ Menu Items'],
              ['offers', '🏷️ Offers'],
              ['home', '🎛️ Home Control'],
            ] as [AdminTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              style={{
                ...btnPrimary,
                background: tab === key ? 'linear-gradient(135deg, #ff6b35, #f97316)' : 'rgba(255,255,255,0.08)',
              }}>
              {label}
            </button>
          ))}
        </div>

        {tab === 'orders' && (
          <div style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>Recent Orders ({snapshot?.recent_orders?.length || 0})</h2>
            <div style={{ display: 'grid', gap: 12 }}>
              {(snapshot?.recent_orders || []).map(order => (
                <div key={order._id} style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <strong>
                      #{order._id} · {order.user_name || 'Customer'} · ₹{order.total_amount}
                    </strong>
                    <span style={{ textTransform: 'uppercase', fontSize: 12, fontWeight: 700, color: '#fb923c' }}>
                      {order.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: '#cbd5e1', margin: '6px 0' }}>
                    {(order.order_items || []).map((i: any) => `${i.name} × ${i.quantity}`).join(', ')}
                  </div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 10 }}>
                    📍 {order.delivery_address || 'No address'}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {(['preparing', 'on-the-way', 'delivered', 'cancelled'] as const).map(st => (
                      <button
                        key={st}
                        onClick={() => updateOrderStatus(order._id, st)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 8,
                          border: '1px solid rgba(255,255,255,0.15)',
                          background: order.status === st ? '#ff6b35' : 'rgba(255,255,255,0.06)',
                          color: '#fff',
                          cursor: 'pointer',
                          fontSize: 12,
                          fontWeight: 600,
                        }}>
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'menu' && (
          <div style={{ display: 'grid', gap: 16 }}>
            <form onSubmit={addFoodItem} style={cardStyle}>
              <h2 style={{ marginTop: 0 }}>Add Food Item</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                <input style={inputStyle} placeholder="Item Name" value={itemName} onChange={e => setItemName(e.target.value)} required />
                <input style={inputStyle} type="number" placeholder="Price (₹)" value={itemPrice} onChange={e => setItemPrice(e.target.value)} required />
                <input style={inputStyle} placeholder="Size (e.g. 300 grams)" value={itemSize} onChange={e => setItemSize(e.target.value)} />
                <select style={inputStyle} value={itemMealType} onChange={e => setItemMealType(e.target.value as 'lunch' | 'dinner')}>
                  <option value="lunch">Lunch</option>
                  <option value="dinner">Dinner</option>
                </select>
                <input style={inputStyle} placeholder="Cuisine (punjabi, thali, etc.)" value={itemCuisine} onChange={e => setItemCuisine(e.target.value)} />
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                  <input type="checkbox" checked={itemVeg} onChange={e => setItemVeg(e.target.checked)} />
                  Pure Veg
                </label>
              </div>
              <input style={{ ...inputStyle, marginTop: 10 }} placeholder="Description" value={itemDesc} onChange={e => setItemDesc(e.target.value)} />
              <button type="submit" style={{ ...btnPrimary, marginTop: 12 }}>+ Add Item</button>
            </form>

            <div style={cardStyle}>
              <h2 style={{ marginTop: 0 }}>Menu Items ({snapshot?.food_items?.length || 0})</h2>
              <div style={{ display: 'grid', gap: 10 }}>
                {(snapshot?.food_items || []).map(item => (
                  <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.04)' }}>
                    <div>
                      <strong>{item.name}</strong> · ₹{item.price} · <span style={{ fontSize: 12, color: '#94a3b8' }}>{item.meal_type} · {item.cuisine_type}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        onClick={() => quickToggle('food_item', item._id)}
                        style={{ ...btnPrimary, padding: '6px 12px', fontSize: 12, background: item.is_available !== false ? '#16a34a' : '#64748b' }}>
                        {item.is_available !== false ? 'Available' : 'Unavailable'}
                      </button>
                      <button
                        onClick={() => deleteFoodItem(item._id)}
                        style={{ ...btnPrimary, padding: '6px 12px', fontSize: 12, background: '#dc2626' }}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'offers' && (
          <div style={{ display: 'grid', gap: 16 }}>
            <form onSubmit={addOffer} style={cardStyle}>
              <h2 style={{ marginTop: 0 }}>Add Offer</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                <input style={inputStyle} placeholder="Offer Title" value={offerTitle} onChange={e => setOfferTitle(e.target.value)} required />
                <input style={inputStyle} placeholder="Code (e.g. WELCOME20)" value={offerCode} onChange={e => setOfferCode(e.target.value)} required />
                <select style={inputStyle} value={offerType} onChange={e => setOfferType(e.target.value as 'percentage' | 'flat')}>
                  <option value="percentage">Percentage (%)</option>
                  <option value="flat">Flat (₹)</option>
                </select>
                <input style={inputStyle} type="number" placeholder="Value" value={offerValue} onChange={e => setOfferValue(e.target.value)} required />
                <input style={inputStyle} type="number" placeholder="Min Order (₹)" value={offerMinOrder} onChange={e => setOfferMinOrder(e.target.value)} />
              </div>
              <button type="submit" style={{ ...btnPrimary, marginTop: 12 }}>+ Add Offer</button>
            </form>

            <div style={cardStyle}>
              <h2 style={{ marginTop: 0 }}>Offers ({snapshot?.offers?.length || 0})</h2>
              <div style={{ display: 'grid', gap: 10 }}>
                {(snapshot?.offers || []).map(offer => (
                  <div key={offer._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.04)' }}>
                    <div>
                      <strong>{offer.code}</strong> — {offer.title}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        onClick={() => quickToggle('offer', offer._id)}
                        style={{ ...btnPrimary, padding: '6px 12px', fontSize: 12, background: offer.is_active !== false ? '#16a34a' : '#64748b' }}>
                        {offer.is_active !== false ? 'Active' : 'Paused'}
                      </button>
                      <button
                        onClick={() => deleteOffer(offer._id)}
                        style={{ ...btnPrimary, padding: '6px 12px', fontSize: 12, background: '#dc2626' }}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'home' && (
          <form onSubmit={saveHomeConfig} style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>Home Screen Control</h2>
            <div style={{ display: 'grid', gap: 12, maxWidth: 520 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>Meal Mode Override</label>
                <select style={inputStyle} value={mealOverride} onChange={e => setMealOverride(e.target.value)}>
                  <option value="auto">Auto (Time-based)</option>
                  <option value="lunch">Force Lunch</option>
                  <option value="dinner">Force Dinner</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>Hero Title</label>
                <input style={inputStyle} value={heroTitle} onChange={e => setHeroTitle(e.target.value)} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>Hero Subtitle</label>
                <input style={inputStyle} value={heroSubtitle} onChange={e => setHeroSubtitle(e.target.value)} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>Promo Banner Text</label>
                <input style={inputStyle} value={promoText} onChange={e => setPromoText(e.target.value)} />
              </div>
              <button type="submit" style={btnPrimary}>Save Home Control</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
