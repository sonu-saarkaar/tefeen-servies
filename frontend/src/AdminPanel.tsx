import React, { useCallback, useEffect, useMemo, useState } from 'react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'makemythali_admin_token';

type AdminTab = 'dashboard' | 'orders' | 'menu' | 'thali' | 'offers' | 'users' | 'home';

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
  popular_foods?: { name: string; quantity: number }[];
  food_items: any[];
  thali_components?: any[];
  offers: any[];
  users?: any[];
  home_config: any;
  s3_configured?: boolean;
  resolved_meal_type?: string;
}

async function adminFetch(path: string, token: string | null, options: RequestInit = {}) {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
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

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [notice, setNotice] = useState('');
  const [orderFilter, setOrderFilter] = useState<string>('all');

  // Food item add/edit state
  const [editingFoodId, setEditingFoodId] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemSize, setItemSize] = useState('300 grams');
  const [itemMealType, setItemMealType] = useState<'lunch' | 'dinner'>('lunch');
  const [itemCuisine, setItemCuisine] = useState('north-indian');
  const [itemVeg, setItemVeg] = useState(true);
  const [itemShowThali, setItemShowThali] = useState(true);
  const [itemImageUrl, setItemImageUrl] = useState('');
  const [itemDesc, setItemDesc] = useState('');

  // Thali component add/edit state
  const [editingCompId, setEditingCompId] = useState<string | null>(null);
  const [compName, setCompName] = useState('');
  const [compPrice, setCompPrice] = useState('');
  const [compCategory, setCompCategory] = useState('Sabji');
  const [compDesc, setCompDesc] = useState('');
  const [compCustomQty, setCompCustomQty] = useState(true);
  const [compUnit, setCompUnit] = useState('gm');
  const [compDefaultQty, setCompDefaultQty] = useState('100');
  const [compVeg, setCompVeg] = useState(true);

  // Offer add state
  const [offerTitle, setOfferTitle] = useState('');
  const [offerCode, setOfferCode] = useState('');
  const [offerType, setOfferType] = useState<'percentage' | 'flat'>('percentage');
  const [offerValue, setOfferValue] = useState('20');
  const [offerMinOrder, setOfferMinOrder] = useState('150');

  // Home control state
  const [homeDraft, setHomeDraft] = useState<any>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(prev => (prev === msg ? '' : prev)), 3200);
  };

  const loadSnapshot = useCallback(async (activeToken: string | null, silent = false) => {
    if (!activeToken) return;
    if (!silent) setLoading(true);
    try {
      const data = await adminFetch('/admin/api/live-snapshot', activeToken);
      setSnapshot(data);
      if (data.home_config) {
        setHomeDraft((prev: any) => prev || data.home_config);
      }
    } catch (err: any) {
      if (err?.status === 401) {
        sessionStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setAuthError('Session expired. Dobara login karein.');
      } else if (!silent) {
        setAuthError(err?.message || 'Backend load nahi ho paaya');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    loadSnapshot(token);
    const id = setInterval(() => loadSnapshot(token, true), 15000);
    return () => clearInterval(id);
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
    setHomeDraft(null);
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      const res = await adminFetch(`/admin/api/orders/${orderId}/status`, token, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      if (res.snapshot) setSnapshot(res.snapshot);
      flash(`Order #${orderId} -> ${status}`);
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
      flash('Status updated!');
    } catch (err: any) {
      flash(err?.message || 'Toggle failed');
    }
  };

  const uploadFoodImage = async (file: File) => {
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('folder', 'food-items');
      const res = await adminFetch('/admin/upload-image', token, { method: 'POST', body: fd });
      if (res.image_url) {
        setItemImageUrl(res.image_url);
        flash('Image uploaded!');
      }
    } catch (err: any) {
      flash(err?.message || 'Image upload failed');
    }
  };

  const resetFoodForm = () => {
    setEditingFoodId(null);
    setItemName('');
    setItemPrice('');
    setItemSize('300 grams');
    setItemMealType('lunch');
    setItemCuisine('north-indian');
    setItemVeg(true);
    setItemShowThali(true);
    setItemImageUrl('');
    setItemDesc('');
  };

  const saveFoodItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: itemName,
        price: Number(itemPrice),
        size: itemSize,
        meal_type: itemMealType,
        cuisine_type: itemCuisine,
        is_veg: itemVeg,
        show_make_thali: itemShowThali,
        image_url: itemImageUrl,
        description: itemDesc,
      };
      const res = editingFoodId
        ? await adminFetch(`/admin/api/food-items/${editingFoodId}`, token, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await adminFetch('/admin/api/food-items', token, {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      if (res.snapshot) setSnapshot(res.snapshot);
      flash(editingFoodId ? 'Food item updated!' : 'Food item added!');
      resetFoodForm();
    } catch (err: any) {
      flash(err?.message || 'Save item failed');
    }
  };

  const startEditFood = (item: any) => {
    setEditingFoodId(item._id);
    setItemName(item.name || '');
    setItemPrice(String(item.price ?? ''));
    setItemSize(item.size || '300 grams');
    setItemMealType(item.meal_type === 'dinner' ? 'dinner' : 'lunch');
    setItemCuisine(item.cuisine_type || 'north-indian');
    setItemVeg(item.is_veg !== false);
    setItemShowThali(item.show_make_thali !== false);
    setItemImageUrl(item.image_url || '');
    setItemDesc(item.description || '');
    setTab('menu');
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

  const resetCompForm = () => {
    setEditingCompId(null);
    setCompName('');
    setCompPrice('');
    setCompCategory('Sabji');
    setCompDesc('');
    setCompCustomQty(true);
    setCompUnit('gm');
    setCompDefaultQty('100');
    setCompVeg(true);
  };

  const saveThaliComponent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: compName,
        base_price: Number(compPrice),
        category: compCategory,
        description: compDesc,
        is_customizable_quantity: compCustomQty,
        quantity_unit: compUnit,
        default_quantity: Number(compDefaultQty || 1),
        is_veg: compVeg,
      };
      const res = editingCompId
        ? await adminFetch(`/admin/api/thali-components/${editingCompId}`, token, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await adminFetch('/admin/api/thali-components', token, {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      if (res.snapshot) setSnapshot(res.snapshot);
      flash(editingCompId ? 'Thali component updated!' : 'Thali component added!');
      resetCompForm();
    } catch (err: any) {
      flash(err?.message || 'Save component failed');
    }
  };

  const startEditComp = (c: any) => {
    setEditingCompId(c._id);
    setCompName(c.name || '');
    setCompPrice(String(c.base_price ?? ''));
    setCompCategory(c.category || 'Sabji');
    setCompDesc(c.description || '');
    setCompCustomQty(Boolean(c.is_customizable_quantity));
    setCompUnit(c.quantity_unit || 'gm');
    setCompDefaultQty(String(c.default_quantity ?? 1));
    setCompVeg(c.is_veg !== false);
  };

  const deleteThaliComponent = async (id: string) => {
    try {
      const res = await adminFetch(`/admin/api/thali-components/${id}`, token, { method: 'DELETE' });
      if (res.snapshot) setSnapshot(res.snapshot);
      flash('Thali component deleted');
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
    if (!homeDraft) return;
    try {
      const res = await adminFetch('/admin/api/home-config', token, {
        method: 'POST',
        body: JSON.stringify(homeDraft),
      });
      if (res.home_config) setHomeDraft(res.home_config);
      await loadSnapshot(token, true);
      flash('Home Control & UI Config saved!');
    } catch (err: any) {
      flash(err?.message || 'Save failed');
    }
  };

  const syncToS3 = async () => {
    try {
      const res = await adminFetch('/admin/api/sync-s3', token, { method: 'POST' });
      flash(res.message || 'S3 sync complete!');
      await loadSnapshot(token, true);
    } catch (err: any) {
      flash(err?.message || 'S3 sync failed');
    }
  };

  const filteredOrders = useMemo(() => {
    const list = snapshot?.recent_orders || [];
    if (orderFilter === 'all') return list;
    return list.filter(o => o.status === orderFilter);
  }, [snapshot, orderFilter]);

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
          <input style={{ ...inputStyle, marginBottom: 12 }} value={username} onChange={e => setUsername(e.target.value)} required />
          <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>Password</label>
          <input type="password" style={{ ...inputStyle, marginBottom: 18 }} value={password} onChange={e => setPassword(e.target.value)} required />
          <button type="submit" style={{ ...btnPrimary, width: '100%' }} disabled={loading}>
            {loading ? 'Logging in...' : 'Login to Admin Panel'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div style={shellStyle}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <header style={{ ...cardStyle, display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22 }}>MakeMyThali Admin Control Center</h1>
            <div style={{ fontSize: 13, color: '#94a3b8' }}>
              Live Meal: <strong>{snapshot?.resolved_meal_type || 'auto'}</strong> · S3: {snapshot?.s3_configured ? 'Connected' : 'Local'} · {API_BASE || 'Same-origin'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {snapshot?.s3_configured && (
              <button onClick={syncToS3} style={{ ...btnPrimary, background: '#0284c7' }}>
                ☁️ Sync S3
              </button>
            )}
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

        <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
          {(
            [
              ['dashboard', '📊 Dashboard'],
              ['orders', '📦 Orders'],
              ['menu', '🍽️ Food Items'],
              ['thali', '🥘 Thali Components'],
              ['offers', '🏷️ Offers'],
              ['users', '👥 Users'],
              ['home', '🎛️ Home Control & UI'],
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

        {tab === 'dashboard' && snapshot && (
          <div style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
              {[
                ['Total Orders', snapshot.stats.total_orders],
                ['Revenue', `₹${snapshot.stats.total_revenue}`],
                ['Preparing', snapshot.stats.preparing_orders],
                ['On The Way', snapshot.stats.on_the_way_orders],
                ['Delivered', snapshot.stats.delivered_orders],
                ['Thali Orders', snapshot.stats.thali_orders_count],
                ['Users', snapshot.stats.total_users],
                ['Menu Available', `${snapshot.stats.available_items_count}/${snapshot.stats.total_food_items}`],
              ].map(([label, val]) => (
                <div key={String(label)} style={cardStyle}>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>{label}</div>
                  <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{val}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
              <div style={cardStyle}>
                <h3 style={{ marginTop: 0 }}>🔥 Popular Foods</h3>
                {(snapshot.popular_foods || []).length === 0 ? (
                  <p style={{ color: '#94a3b8' }}>No order data yet.</p>
                ) : (
                  (snapshot.popular_foods || []).map(pf => (
                    <div key={pf.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                      <span>{pf.name}</span>
                      <strong>{pf.quantity} sold</strong>
                    </div>
                  ))
                )}
              </div>

              <div style={cardStyle}>
                <h3 style={{ marginTop: 0 }}>⚡ Quick Menu Toggles</h3>
                <div style={{ display: 'grid', gap: 8, maxHeight: 260, overflowY: 'auto' }}>
                  {(snapshot.food_items || []).slice(0, 8).map(item => (
                    <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13 }}>{item.name}</span>
                      <button
                        onClick={() => quickToggle('food_item', item._id)}
                        style={{ ...btnPrimary, padding: '4px 10px', fontSize: 12, background: item.is_available !== false ? '#16a34a' : '#64748b' }}>
                        {item.is_available !== false ? 'On' : 'Off'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              <h2 style={{ margin: 0 }}>Orders ({filteredOrders.length})</h2>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {['all', 'preparing', 'on-the-way', 'delivered', 'cancelled'].map(st => (
                  <button
                    key={st}
                    onClick={() => setOrderFilter(st)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 8,
                      border: '1px solid rgba(255,255,255,0.16)',
                      background: orderFilter === st ? '#ff6b35' : 'rgba(255,255,255,0.06)',
                      color: '#fff',
                      cursor: 'pointer',
                      fontSize: 12,
                    }}>
                    {st}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'grid', gap: 12 }}>
              {filteredOrders.map(order => (
                <div key={order._id} style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <strong>
                      #{order._id} · {order.user_name || 'Customer'} · ₹{order.total_amount}
                      {order.is_thali ? ' · 🥘 Custom Thali' : ''}
                    </strong>
                    <span style={{ textTransform: 'uppercase', fontSize: 12, fontWeight: 700, color: '#fb923c' }}>
                      {order.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: '#cbd5e1', margin: '6px 0' }}>
                    {(order.order_items || []).map((i: any) => `${i.name} × ${i.quantity}`).join(', ')}
                  </div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 10 }}>
                    📍 {order.delivery_address || 'No address'} · {order.meal_type} · {order.delivery_type || 'regular'}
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
            <form onSubmit={saveFoodItem} style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ marginTop: 0 }}>{editingFoodId ? 'Edit Food Item' : 'Add Food Item'}</h2>
                {editingFoodId && (
                  <button type="button" onClick={resetFoodForm} style={{ ...btnPrimary, background: '#64748b' }}>
                    Cancel Edit
                  </button>
                )}
              </div>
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
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                  <input type="checkbox" checked={itemShowThali} onChange={e => setItemShowThali(e.target.checked)} />
                  Show Make My Thali
                </label>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, marginTop: 10, alignItems: 'center' }}>
                <input style={inputStyle} placeholder="Image URL (or upload file ->)" value={itemImageUrl} onChange={e => setItemImageUrl(e.target.value)} />
                <input
                  type="file"
                  accept="image/*"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) uploadFoodImage(f);
                  }}
                />
              </div>
              <input style={{ ...inputStyle, marginTop: 10 }} placeholder="Description" value={itemDesc} onChange={e => setItemDesc(e.target.value)} />
              <button type="submit" style={{ ...btnPrimary, marginTop: 12 }}>
                {editingFoodId ? '💾 Update Item' : '+ Add Item'}
              </button>
            </form>

            <div style={cardStyle}>
              <h2 style={{ marginTop: 0 }}>Menu Items ({snapshot?.food_items?.length || 0})</h2>
              <div style={{ display: 'grid', gap: 10 }}>
                {(snapshot?.food_items || []).map(item => (
                  <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.04)' }}>
                    <div>
                      <strong>{item.name}</strong> · ₹{item.price} ·{' '}
                      <span style={{ fontSize: 12, color: '#94a3b8' }}>
                        {item.meal_type} · {item.cuisine_type} · {item.is_veg ? 'Veg' : 'Non-Veg'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => startEditFood(item)} style={{ ...btnPrimary, padding: '6px 12px', fontSize: 12, background: '#0284c7' }}>
                        Edit
                      </button>
                      <button
                        onClick={() => quickToggle('food_item', item._id)}
                        style={{ ...btnPrimary, padding: '6px 12px', fontSize: 12, background: item.is_available !== false ? '#16a34a' : '#64748b' }}>
                        {item.is_available !== false ? 'Available' : 'Unavailable'}
                      </button>
                      <button onClick={() => deleteFoodItem(item._id)} style={{ ...btnPrimary, padding: '6px 12px', fontSize: 12, background: '#dc2626' }}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'thali' && (
          <div style={{ display: 'grid', gap: 16 }}>
            <form onSubmit={saveThaliComponent} style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ marginTop: 0 }}>{editingCompId ? 'Edit Thali Component' : 'Add Thali Component'}</h2>
                {editingCompId && (
                  <button type="button" onClick={resetCompForm} style={{ ...btnPrimary, background: '#64748b' }}>
                    Cancel Edit
                  </button>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                <input style={inputStyle} placeholder="Component Name" value={compName} onChange={e => setCompName(e.target.value)} required />
                <input style={inputStyle} type="number" placeholder="Base Price (₹)" value={compPrice} onChange={e => setCompPrice(e.target.value)} required />
                <select style={inputStyle} value={compCategory} onChange={e => setCompCategory(e.target.value)}>
                  {['Sabji', 'Dal', 'Rice', 'Roti', 'Sweet', 'Salad', 'Drink'].map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                <input style={inputStyle} placeholder="Unit (gm / pics)" value={compUnit} onChange={e => setCompUnit(e.target.value)} />
                <input style={inputStyle} type="number" placeholder="Default Qty" value={compDefaultQty} onChange={e => setCompDefaultQty(e.target.value)} />
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                  <input type="checkbox" checked={compCustomQty} onChange={e => setCompCustomQty(e.target.checked)} />
                  Custom Qty
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                  <input type="checkbox" checked={compVeg} onChange={e => setCompVeg(e.target.checked)} />
                  Pure Veg
                </label>
              </div>
              <input style={{ ...inputStyle, marginTop: 10 }} placeholder="Description" value={compDesc} onChange={e => setCompDesc(e.target.value)} />
              <button type="submit" style={{ ...btnPrimary, marginTop: 12 }}>
                {editingCompId ? '💾 Update Component' : '+ Add Component'}
              </button>
            </form>

            <div style={cardStyle}>
              <h2 style={{ marginTop: 0 }}>Thali Components ({snapshot?.thali_components?.length || 0})</h2>
              <div style={{ display: 'grid', gap: 10 }}>
                {(snapshot?.thali_components || []).map(c => (
                  <div key={c._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.04)' }}>
                    <div>
                      <strong>{c.name}</strong> · ₹{c.base_price} ·{' '}
                      <span style={{ fontSize: 12, color: '#94a3b8' }}>
                        {c.category} {c.is_customizable_quantity ? `(${c.default_quantity} ${c.quantity_unit || ''})` : ''}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => startEditComp(c)} style={{ ...btnPrimary, padding: '6px 12px', fontSize: 12, background: '#0284c7' }}>
                        Edit
                      </button>
                      <button onClick={() => deleteThaliComponent(c._id)} style={{ ...btnPrimary, padding: '6px 12px', fontSize: 12, background: '#dc2626' }}>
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
                      <button onClick={() => deleteOffer(offer._id)} style={{ ...btnPrimary, padding: '6px 12px', fontSize: 12, background: '#dc2626' }}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>Registered Users ({snapshot?.users?.length || 0})</h2>
            <div style={{ display: 'grid', gap: 10 }}>
              {(snapshot?.users || []).map(u => (
                <div key={u._id} style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <strong>{u.name}</strong>
                    <span style={{ fontSize: 13, color: '#fb923c' }}>
                      Orders: {u.total_orders ?? 0} · Spent: ₹{u.total_spent ?? 0}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: '#cbd5e1', marginTop: 4 }}>
                    {u.email || '—'} · {u.phone || '—'}
                  </div>
                  {(u.addresses || []).length > 0 && (
                    <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                      📍 {(u.addresses || []).map((a: any) => a.address).join(' | ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'home' && homeDraft && (
          <form onSubmit={saveHomeConfig} style={{ display: 'grid', gap: 16 }}>
            <div style={cardStyle}>
              <h2 style={{ marginTop: 0 }}>Meal Mode & Store Controls</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>Meal Mode Override</label>
                  <select
                    style={inputStyle}
                    value={homeDraft.meal_mode_override || 'auto'}
                    onChange={e => setHomeDraft({ ...homeDraft, meal_mode_override: e.target.value })}>
                    <option value="auto">Auto (Time-based)</option>
                    <option value="lunch">Force Lunch</option>
                    <option value="dinner">Force Dinner</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>Default Home Mode</label>
                  <select
                    style={inputStyle}
                    value={homeDraft.default_home_mode || 'meal'}
                    onChange={e => setHomeDraft({ ...homeDraft, default_home_mode: e.target.value })}>
                    <option value="meal">Meal (Lunch/Dinner)</option>
                    <option value="thali">Make My Thali</option>
                    <option value="antykitch">Antykitch</option>
                  </select>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, paddingTop: 22 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(homeDraft.instant_delivery_enabled)}
                    onChange={e => setHomeDraft({ ...homeDraft, instant_delivery_enabled: e.target.checked })}
                  />
                  Instant Delivery Enabled
                </label>
              </div>
            </div>

            {homeDraft.sections && (
              <div style={cardStyle}>
                <h2 style={{ marginTop: 0 }}>Show / Hide Home Sections</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                  {Object.keys(homeDraft.sections).map(secKey => (
                    <label key={secKey} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(homeDraft.sections[secKey])}
                        onChange={e =>
                          setHomeDraft({
                            ...homeDraft,
                            sections: { ...homeDraft.sections, [secKey]: e.target.checked },
                          })
                        }
                      />
                      {secKey}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {homeDraft.banners && (
              <div style={cardStyle}>
                <h2 style={{ marginTop: 0 }}>Lunch & Dinner Banner Editor</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                  {(['lunch', 'dinner'] as const).map(meal => (
                    <div key={meal} style={{ display: 'grid', gap: 8 }}>
                      <strong style={{ textTransform: 'uppercase', color: '#fb923c' }}>{meal} Banner</strong>
                      {(['pill', 'title', 'subtitle', 'hours', 'cta_text'] as const).map(field => (
                        <input
                          key={field}
                          style={inputStyle}
                          placeholder={`${meal} ${field}`}
                          value={homeDraft.banners?.[meal]?.[field] || ''}
                          onChange={e =>
                            setHomeDraft({
                              ...homeDraft,
                              banners: {
                                ...homeDraft.banners,
                                [meal]: {
                                  ...(homeDraft.banners?.[meal] || {}),
                                  [field]: e.target.value,
                                },
                              },
                            })
                          }
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button type="submit" style={btnPrimary}>
              💾 Save All Home Control Settings
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
