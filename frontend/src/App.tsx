import React, { useEffect, useMemo, useState } from 'react';
import {
  CartItem,
  FALLBACK_USER,
  FoodItem,
  getFoodEmoji,
  getFoodImageUrl,
  HomeMode,
  MealType,
  OfferItem,
  OrderRecord,
  PageTab,
  SubScreen,
  ThaliComponent,
  UserProfile,
} from './data';
import Footer from './Footer';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const CUISINE_FILTERS = [
  { key: 'thali', label: '🍛 Thali' },
  { key: 'bihari', label: '🍲 Bihari' },
  { key: 'biryani-rice', label: '🍚 Biryani & Rice' },
  { key: 'punjabi', label: '🧈 Punjabi' },
  { key: 'north-indian', label: '🥘 North Indian' },
  { key: 'south-indian', label: '🌶️ South Indian' },
  { key: 'gujarati', label: '🥬 Gujarati' },
];

export default function App() {
  const hour = new Date().getHours();
  // Match MakeMyThali App: Lunch 1:00 AM - 2:59 PM, Dinner 3:00 PM - 12:59 AM
  const autoMealType: MealType = hour >= 1 && hour < 15 ? 'lunch' : 'dinner';
  const [homeConfig, setHomeConfig] = useState<any>(null);
  const mealType: MealType =
    homeConfig?.meal_mode_override === 'lunch' || homeConfig?.meal_mode_override === 'dinner'
      ? homeConfig.meal_mode_override
      : autoMealType;

  const [clockText, setClockText] = useState('');
  const [activeTab, setActiveTab] = useState<PageTab>('home');
  const [subScreen, setSubScreen] = useState<SubScreen>('none');
  const [homeMode, setHomeMode] = useState<HomeMode>('meal');

  const [searchQuery, setSearchQuery] = useState('');
  const [vegFilter, setVegFilter] = useState<'all' | 'veg' | 'non-veg'>('all');
  const [under150, setUnder150] = useState(false);
  const [selectedCuisine, setSelectedCuisine] = useState('');

  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [thaliComponents, setThaliComponents] = useState<ThaliComponent[]>([]);
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [user, setUser] = useState<UserProfile>(FALLBACK_USER);
  const [locationText, setLocationText] = useState('Patna, Bihar');
  const [isConnected, setIsConnected] = useState(false);
  const [isSyncing, setIsSyncing] = useState(true);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [deliveryType, setDeliveryType] = useState<'regular' | 'instant'>('regular');
  const [promoInput, setPromoInput] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoMsg, setPromoMsg] = useState('');

  const [inboxOpen, setInboxOpen] = useState(false);
  const [locModalOpen, setLocModalOpen] = useState(false);
  const [locDraft, setLocDraft] = useState(locationText);
  const [thaliOpen, setThaliOpen] = useState(false);
  const [thaliName, setThaliName] = useState('Our 1st Thali');
  const [selectedThaliQty, setSelectedThaliQty] = useState<Record<string, number>>({});

  const [openMenuOrderId, setOpenMenuOrderId] = useState<string | null>(null);
  const [favOrderIds, setFavOrderIds] = useState<string[]>([]);
  const [detailsOrder, setDetailsOrder] = useState<OrderRecord | null>(null);
  const [complaintOrder, setComplaintOrder] = useState<OrderRecord | null>(null);
  const [complaintReason, setComplaintReason] = useState('Food quality issue');
  const [complaints, setComplaints] = useState<Record<string, string>>({});

  const [addAddrOpen, setAddAddrOpen] = useState(false);
  const [newAddrType, setNewAddrType] = useState<'home' | 'work' | 'other'>('home');
  const [newAddrText, setNewAddrText] = useState('');
  const [dismissedOrderBannerId, setDismissedOrderBannerId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(prev => (prev === msg ? null : prev)), 2500);
  };

  useEffect(() => {
    const updateClock = () => {
      setClockText(
        new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }),
      );
    };
    updateClock();
    const id = setInterval(updateClock, 20000);
    return () => clearInterval(id);
  }, []);

  // Sync exact same data from Flask backend (/api/menu, /api/thali-components, /api/orders, /api/profile)
  const loadBackendData = async () => {
    setIsSyncing(true);
    const fetchJson = async (url: string) => {
      const res = await fetch(url);
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error(`Invalid backend response (${res.status})`);
      }
      return res.json();
    };

    try {
      const [menuRes, compRes, ordRes, profRes] = await Promise.all([
        fetchJson(`${API_BASE}/api/menu?meal_type=all`),
        fetchJson(`${API_BASE}/api/thali-components`),
        fetchJson(`${API_BASE}/api/orders`),
        fetchJson(`${API_BASE}/api/profile`),
      ]);
      setFoods(Array.isArray(menuRes?.items) ? menuRes.items : []);
      setOffers(Array.isArray(menuRes?.offers) ? menuRes.offers : []);
      if (menuRes?.home_config) {
        setHomeConfig(menuRes.home_config);
        if (menuRes.home_config.default_home_mode) {
          setHomeMode(menuRes.home_config.default_home_mode);
        }
      }
      setThaliComponents(Array.isArray(compRes?.components) ? compRes.components : []);
      setOrders(Array.isArray(ordRes?.orders) ? ordRes.orders : []);
      if (profRes?.user) {
        setUser(profRes.user);
      }
      setIsConnected(true);
    } catch {
      setFoods([]);
      setOffers([]);
      setThaliComponents([]);
      setOrders([]);
      setUser(FALLBACK_USER);
      setIsConnected(false);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    loadBackendData();
  }, []);

  const modeFoods = useMemo(() => {
    if (!isConnected) return [];
    switch (homeMode) {
      case 'thali':
        return foods.filter(
          f => f.cuisine_type === 'thali' || f.name.toLowerCase().includes('thali'),
        );
      case 'antykitch':
        return foods.filter(f => f.cuisine_type === 'antykitch');
      default:
        return foods.filter(f => f.meal_type === mealType && f.is_available !== false);
    }
  }, [homeMode, foods, mealType, isConnected]);

  const filteredFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return modeFoods.filter(item => {
      if (vegFilter === 'veg' && !item.is_veg) return false;
      if (vegFilter === 'non-veg' && item.is_veg) return false;
      if (under150 && item.price > 150) return false;
      if (selectedCuisine && item.cuisine_type !== selectedCuisine) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [modeFoods, vegFilter, under150, selectedCuisine, searchQuery]);

  const addToCart = (item: { id: string; name: string; price: number }) => {
    setCart(prev => {
      const existing = prev.find(c => c.id === item.id);
      if (existing) {
        return prev.map(c => (c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    showToast(`${item.name} added to cart!`);
  };

  const defaultAddr =
    user.addresses.find(a => a.is_default) || user.addresses[0] || null;
  const subtotal = cart.reduce((s, c) => s + c.price * c.quantity, 0);
  const deliveryFee = deliveryType === 'instant' ? 50 : 0;
  const finalTotal = Math.max(0, subtotal + deliveryFee - promoDiscount);
  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);

  const thaliSelectedEntries = thaliComponents
    .filter(c => (selectedThaliQty[c._id] || 0) > 0)
    .map(c => {
      const qty = selectedThaliQty[c._id];
      const price = c.is_customizable_quantity
        ? c.quantity_unit === 'gm'
          ? (c.base_price / 100) * qty
          : c.base_price * qty
        : c.base_price;
      return { comp: c, qty, price };
    });

  const thaliTotal = thaliSelectedEntries.reduce((s, e) => s + e.price, 0);
  const hasSabji = thaliSelectedEntries.some(e => e.comp.category === 'sabji');
  const thaliComplete = hasSabji && thaliSelectedEntries.length >= 2;

  const applyPromo = async (codeOverride?: string) => {
    const code = (codeOverride ?? promoInput).trim().toUpperCase();
    setPromoInput(code);
    try {
      const res = await fetch(`${API_BASE}/api/offers/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal, delivery_type: deliveryType }),
      });
      const data = await res.json();
      if (data.valid) {
        setPromoDiscount(data.free_delivery ? deliveryFee : data.discount);
        setPromoMsg(data.message);
        return;
      }
      setPromoDiscount(0);
      setPromoMsg(data.message || 'Invalid promo code');
    } catch {
      if (code === 'WELCOME20') {
        const disc = Math.min(100, Number((subtotal * 0.2).toFixed(2)));
        setPromoDiscount(disc);
        setPromoMsg(`WELCOME20 applied! Saved ₹${disc}`);
      } else {
        setPromoDiscount(0);
        setPromoMsg('Invalid promo code');
      }
    }
  };

  const placeOrder = async () => {
    if (cart.length === 0) return;
    const payload = {
      items: cart.map(c => ({ name: c.name, price: c.price, quantity: c.quantity })),
      meal_type: mealType,
      delivery_type: deliveryType,
      delivery_address: defaultAddr?.address || locationText,
    };
    try {
      const res = await fetch(`${API_BASE}/api/place-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data?.order) setOrders(prev => [data.order, ...prev]);
    } catch {
      setOrders(prev => [
        {
          _id: `order_${Date.now().toString().slice(-4)}`,
          user_name: user.name,
          order_items: payload.items,
          total_amount: finalTotal,
          status: 'preparing',
          meal_type: mealType,
          delivery_type: deliveryType,
          delivery_address: payload.delivery_address,
          created_at: new Date().toISOString(),
          estimated_delivery: new Date(Date.now() + 35 * 60000).toISOString(),
        },
        ...prev,
      ]);
    }
    setCart([]);
    setSubScreen('none');
    setActiveTab('orders');
    showToast('Order placed successfully!');
  };

  return (
    <div className="desktop-shell" data-theme={mealType}>
      {/* Desktop Top Pop Sheet Navigation */}
      <header className="top-popsheet">
        <div className="top-popsheet-inner">
          <div className="brand-left">
            <div className="emblem-wrap">
              <div className="emblem-circle">{mealType === 'lunch' ? '☀️' : '🌙'}</div>
              <span
                className="status-dot"
                style={{ background: isConnected ? '#22c55e' : '#f59e0b' }}
              />
            </div>
            <div>
              <h1 className="brand-title">
                MakeMyThali
                <span className="live-tag">
                  {mealType === 'lunch' ? 'Lunch Time' : 'Dinner Time'} · {clockText}
                </span>
              </h1>
              <button
                className="loc-btn"
                onClick={() => {
                  setLocDraft(locationText);
                  setLocModalOpen(true);
                }}>
                📍 {locationText} ▾
              </button>
            </div>
          </div>

          <div className="header-search-wrap">
            <span>🔍</span>
            <input
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setSubScreen('none');
                setActiveTab('home');
              }}
              placeholder="Search for food items, thali, bihari, biryani..."
            />
            {searchQuery && (
              <button
                style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
                onClick={() => setSearchQuery('')}>
                ✕
              </button>
            )}
          </div>
        </div>
        <div className="cutout-notch" />
      </header>

      <main className="main-container">
        {subScreen === 'cart' ? (
          <div className="two-col-grid">
            <div>
              <div className="surface-card">
                <h2 style={{ marginTop: 0 }}>Your Cart ({cartCount} items)</h2>
                {cart.length === 0 ? (
                  <p>
                    Your cart is empty.{' '}
                    <button
                      className="chip active"
                      onClick={() => {
                        setSubScreen('none');
                        setActiveTab('home');
                      }}>
                      Browse Menu
                    </button>
                  </p>
                ) : (
                  cart.map(c => (
                    <div
                      key={c.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 0',
                        borderBottom: '1px solid #f3f4f6',
                      }}>
                      <div>
                        <strong>{c.name}</strong>
                        <div style={{ fontSize: 12, color: '#ff6b35', fontWeight: 700 }}>
                          ₹{c.price} each
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button
                          className="chip"
                          onClick={() =>
                            setCart(prev =>
                              prev
                                .map(x =>
                                  x.id === c.id ? { ...x, quantity: x.quantity - 1 } : x,
                                )
                                .filter(x => x.quantity > 0),
                            )
                          }>
                          −
                        </button>
                        <strong>{c.quantity}</strong>
                        <button
                          className="chip"
                          onClick={() =>
                            setCart(prev =>
                              prev.map(x =>
                                x.id === c.id ? { ...x, quantity: x.quantity + 1 } : x,
                              ),
                            )
                          }>
                          +
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Delivery Address Box above Delivery Options */}
              <div className="surface-card">
                {!defaultAddr ? (
                  <button
                    style={{
                      border: 'none',
                      background: 'transparent',
                      fontWeight: 800,
                      color: '#e23744',
                      cursor: 'pointer',
                    }}
                    onClick={() => setSubScreen('addresses')}>
                    + Add Address
                  </button>
                ) : (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong>
                        {user.name} · +91 {user.phone}
                      </strong>
                      <button
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: '#ff6b35',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                        onClick={() => setSubScreen('addresses')}>
                        Change
                      </button>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 13, marginTop: 4 }}>
                      🏠 {defaultAddr.type.toUpperCase()}
                    </div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>
                      {defaultAddr.address}
                    </div>
                  </div>
                )}
              </div>

              <div className="surface-card">
                <h3 style={{ marginTop: 0 }}>Delivery Options</h3>
                <label style={{ display: 'block', marginBottom: 8, cursor: 'pointer' }}>
                  <input
                    type="radio"
                    checked={deliveryType === 'regular'}
                    onChange={() => setDeliveryType('regular')}
                  />{' '}
                  🕒 Regular Delivery (Free · 12:00 PM - 2:00 PM)
                </label>
                <label style={{ display: 'block', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    checked={deliveryType === 'instant'}
                    onChange={() => setDeliveryType('instant')}
                  />{' '}
                  ⚡ Instant Delivery (+₹50 · 30 mins)
                </label>
              </div>
            </div>

            <div>
              <div className="surface-card">
                <h3 style={{ marginTop: 0 }}>Promo Code</h3>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    value={promoInput}
                    onChange={e => setPromoInput(e.target.value)}
                    placeholder="WELCOME20 or FREEDEL"
                    style={{
                      flex: 1,
                      padding: 10,
                      borderRadius: 10,
                      border: '1px solid #d1d5db',
                    }}
                  />
                  <button className="btn-cart" style={{ flex: 0 }} onClick={() => applyPromo()}>
                    Apply
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <button className="chip" onClick={() => applyPromo('WELCOME20')}>
                    WELCOME20
                  </button>
                  <button className="chip" onClick={() => applyPromo('FREEDEL')}>
                    FREEDEL
                  </button>
                </div>
                {promoMsg && (
                  <p style={{ margin: '8px 0 0', fontSize: 12, fontWeight: 700 }}>
                    {promoMsg}
                  </p>
                )}
              </div>

              <div className="surface-card">
                <h3 style={{ marginTop: 0 }}>Order Summary</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal</span>
                  <strong>₹{subtotal}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                  <span>Delivery Fee</span>
                  <strong>₹{deliveryFee}</strong>
                </div>
                {promoDiscount > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      color: '#16a34a',
                      marginTop: 6,
                    }}>
                    <span>Discount</span>
                    <strong>-₹{promoDiscount}</strong>
                  </div>
                )}
                <hr />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20 }}>
                  <strong>Total</strong>
                  <strong style={{ color: '#f44600' }}>₹{finalTotal}</strong>
                </div>
                <button
                  className="btn-cart"
                  style={{ width: '100%', marginTop: 14, padding: 14 }}
                  onClick={placeOrder}>
                  Proceed to Pay · ₹{finalTotal} →
                </button>
              </div>
            </div>
          </div>
        ) : subScreen === 'addresses' ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <button className="chip" onClick={() => setSubScreen('none')}>
                ⌄ Back
              </button>
              <h2 style={{ margin: 0 }}>My Addresses</h2>
              <button className="chip active" onClick={() => setAddAddrOpen(true)}>
                + Add Address
              </button>
            </div>
            <div className="orders-grid">
              {user.addresses.map((addr, idx) => (
                <div key={idx} className="glass-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>
                      {addr.type === 'home' ? '🏠 Home' : addr.type === 'work' ? '💼 Work' : '📍 Other'}
                      {addr.is_default ? ' · Default' : ''}
                    </strong>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {!addr.is_default && (
                        <button
                          className="chip"
                          onClick={() =>
                            setUser(prev => ({
                              ...prev,
                              addresses: prev.addresses.map((a, i) => ({
                                ...a,
                                is_default: i === idx,
                              })),
                            }))
                          }>
                          ⋯ Default
                        </button>
                      )}
                      <button
                        className="chip"
                        onClick={() =>
                          setUser(prev => ({
                            ...prev,
                            addresses: prev.addresses.filter((_, i) => i !== idx),
                          }))
                        }>
                        🗑️
                      </button>
                    </div>
                  </div>
                  <p style={{ margin: '8px 0 4px', fontSize: 14 }}>
                    {user.name}, {addr.address}
                  </p>
                  <p style={{ margin: 0, fontSize: 12, color: '#4b5563' }}>
                    Phone number: +91 {user.phone}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : activeTab === 'orders' ? (
          <div>
            <div className="section-header">
              <h2>Your Orders ({orders.length})</h2>
            </div>
            <div className="orders-grid">
              {orders.map(order => {
                const isFav = favOrderIds.includes(order._id);
                const menuOpen = openMenuOrderId === order._id;
                return (
                  <div key={order._id} className="glass-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <strong>
                          Order #{order._id} {isFav ? '❤️' : ''}
                        </strong>
                        <div style={{ fontSize: 12, color: '#4b5563' }}>
                          {order.meal_type.toUpperCase()} · {order.status.toUpperCase()}
                        </div>
                      </div>
                      <button
                        className="dots-btn"
                        onClick={() => setOpenMenuOrderId(menuOpen ? null : order._id)}>
                        ⋮
                      </button>
                    </div>

                    {menuOpen && (
                      <div className="dropdown-box">
                        <button
                          className="dropdown-item"
                          onClick={() => {
                            setOpenMenuOrderId(null);
                            setFavOrderIds(prev =>
                              prev.includes(order._id)
                                ? prev.filter(x => x !== order._id)
                                : [...prev, order._id],
                            );
                          }}>
                          {isFav ? '💔 Remove Fav' : '❤️ Add Fav'}
                        </button>
                        <button
                          className="dropdown-item"
                          onClick={() => {
                            setOpenMenuOrderId(null);
                            order.order_items.forEach(i =>
                              addToCart({ id: `re_${i.name}`, name: i.name, price: i.price }),
                            );
                            setSubScreen('cart');
                          }}>
                          🔄 Re-Order
                        </button>
                        <button
                          className="dropdown-item"
                          onClick={() => {
                            setOpenMenuOrderId(null);
                            setDetailsOrder(order);
                          }}>
                          🧾 Order Details
                        </button>
                        <button
                          className="dropdown-item"
                          style={{ color: '#dc2626' }}
                          onClick={() => {
                            setOpenMenuOrderId(null);
                            setComplaintOrder(order);
                          }}>
                          ⚠️ Raise Complaint
                        </button>
                      </div>
                    )}

                    {complaints[order._id] && (
                      <div style={{ fontSize: 11, color: '#dc2626', fontWeight: 700, marginTop: 6 }}>
                        ⚠️ {complaints[order._id]}
                      </div>
                    )}

                    <div style={{ margin: '10px 0', borderTop: '1px solid rgba(255,255,255,0.5)', paddingTop: 8 }}>
                      {order.order_items.map((item, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                          <span>
                            {item.quantity} × {item.name}
                          </span>
                          <strong>₹{item.price * item.quantity}</strong>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 14 }}>
                      <span>Total: ₹{order.total_amount}</span>
                      <span>📍 {order.delivery_address || defaultAddr?.address}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : activeTab === 'profile' ? (
          <div className="two-col-grid">
            <div className="glass-card" style={{ textAlign: 'center' }}>
              <div
                style={{
                  width: 74,
                  height: 74,
                  borderRadius: 37,
                  background: '#ff6b35',
                  color: '#fff',
                  fontSize: 30,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 10px',
                }}>
                {user.name.charAt(0).toUpperCase()}
              </div>
              <h2 style={{ margin: 0 }}>{user.name || 'Guest User'}</h2>
              <p style={{ margin: '4px 0 12px', fontSize: 13, color: 'var(--text-secondary)' }}>
                {[user.email, user.phone].filter(Boolean).join(' · ') || 'Guest mode'}
              </p>
              <div style={{ display: 'flex', justifyContent: 'space-around' }}>
                <div>
                  <strong>{orders.length}</strong>
                  <div style={{ fontSize: 12 }}>Orders</div>
                </div>
                <div>
                  <strong>₹{user.total_spent}</strong>
                  <div style={{ fontSize: 12 }}>Total Spent</div>
                </div>
              </div>
            </div>

            <div className="glass-card">
              <div className="profile-actions-head">
                <strong>Quick Navigation &amp; Account</strong>
                <span>All menu &amp; account shortcuts</span>
              </div>
              <div className="profile-glass-grid">
                <button
                  type="button"
                  className="profile-glass-btn"
                  onClick={() => {
                    setSubScreen('none');
                    setActiveTab('home');
                  }}>
                  <span>🍽️</span>
                  <span>Menu</span>
                </button>
                <button
                  type="button"
                  className="profile-glass-btn"
                  onClick={() => setThaliOpen(true)}>
                  <span>✨</span>
                  <span>Make Thali</span>
                </button>
                <button
                  type="button"
                  className="profile-glass-btn"
                  onClick={() => setSubScreen('cart')}>
                  <span>🛒</span>
                  <span>Cart ({cartCount})</span>
                </button>
                <button
                  type="button"
                  className="profile-glass-btn"
                  onClick={() => setActiveTab('orders')}>
                  <span>📦</span>
                  <span>Orders ({orders.length})</span>
                </button>
                <button
                  type="button"
                  className="profile-glass-btn"
                  onClick={() => setInboxOpen(true)}>
                  <span>🔔</span>
                  <span>Offers &amp; Inbox ({offers.length + orders.length})</span>
                </button>
                <button
                  type="button"
                  className="profile-glass-btn"
                  onClick={() => setSubScreen('addresses')}>
                  <span>📍</span>
                  <span>Manage Addresses</span>
                </button>
                <button
                  type="button"
                  className="profile-glass-btn"
                  onClick={() => {
                    setLocDraft(locationText);
                    setLocModalOpen(true);
                  }}>
                  <span>📌</span>
                  <span>{locationText}</span>
                </button>
                <button
                  type="button"
                  className="profile-glass-btn bmg-glass"
                  onClick={() =>
                    window.open(
                      'https://play.google.com/store/apps/details?id=com.bookmygadi.user',
                      '_blank',
                    )
                  }>
                  <span>🚗</span>
                  <span>BMG ↗ BookMyGadi</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* DESKTOP HOME SCREEN */
          <>
            {(homeConfig?.sections?.show_announcements ?? true) && (
              <div className="ticker-bar">
                <span>🍽️</span>
                <span>
                  {homeConfig?.announcements?.find((a: any) => a.is_active)?.text ||
                    'Lunch Delivery: 12:00 PM - 2:00 PM | Dinner Delivery: 8:00 PM - 10:00 PM'}
                </span>
              </div>
            )}

            {(homeConfig?.sections?.show_banner ?? true) && (
              <section className="hero-banner-center">
                <span className="hero-float-icon f1">🍽️</span>
                <span className="hero-float-icon f2">🍗</span>
                <span className="hero-float-icon f3">🍷</span>
                <span className="hero-pill-badge">
                  {homeConfig?.banners?.[mealType]?.pill ||
                    (mealType === 'lunch' ? '☀️ LUNCH SPECIAL' : '🌙 DINNER SPECIAL')}
                </span>
                <h2 className="hero-center-title">
                  {homeConfig?.banners?.[mealType]?.title || 'MakeMyThali'}
                </h2>
                <div className="hero-center-time">
                  {mealType === 'lunch' ? 'Lunch Time' : 'Dinner Time'}
                </div>
                <p className="hero-center-sub">
                  {homeConfig?.banners?.[mealType]?.subtitle ||
                    (mealType === 'lunch'
                      ? 'Fresh Home-Style Indian Meals'
                      : 'Premium Indian Cuisine Delivered Fresh')}
                </p>
                <p className="hero-center-hours">
                  Delivery Time:{' '}
                  {homeConfig?.banners?.[mealType]?.hours ||
                    (mealType === 'lunch' ? '12:00 PM - 2:00 PM' : '8:00 PM - 10:00 PM')}
                </p>
                <button className="hero-white-cta" onClick={() => setThaliOpen(true)}>
                  {homeConfig?.banners?.[mealType]?.cta_text || 'Order Now'}
                </button>
              </section>
            )}

            {(homeConfig?.sections?.show_offers_strip ?? true) &&
              offers.filter(o => o.is_active !== false && o.show_on_home !== false).length > 0 && (
                <section className="offers-strip-wrap">
                  {offers
                    .filter(o => o.is_active !== false && o.show_on_home !== false)
                    .map(o => (
                      <div key={o._id} className="offer-strip-card">
                        <div className="offer-strip-title">🎁 {o.title}</div>
                        <div className="offer-strip-code">
                          Use Code: <span>{o.code}</span>
                        </div>
                        {o.min_order_amount > 0 && (
                          <div className="offer-strip-min">Min order ₹{o.min_order_amount}</div>
                        )}
                      </div>
                    ))}
                </section>
              )}

            {(homeConfig?.sections?.show_search ?? true) && (
              <div className="home-search-bar">
                <span className="home-search-icon">🔍</span>
                <input
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search for food items..."
                />
                {searchQuery && (
                  <button
                    className="home-search-clear"
                    onClick={() => setSearchQuery('')}>
                    ✕
                  </button>
                )}
                <button className="home-search-btn" onClick={() => showToast('Menu filtered')}>
                  Search
                </button>
              </div>
            )}

            {(homeConfig?.sections?.show_thali_cta ?? true) && (
              <div className="thali-cta-center">
                <button className="thali-cta-glow" onClick={() => setThaliOpen(true)}>
                  🍴 {homeConfig?.mode_labels?.thali?.replace('🍴 ', '') || 'Make My Thali'}
                </button>
              </div>
            )}

            {/* Filters + 3-Way Transparent Switch */}
            <div className="toolbar-row">
              {(homeConfig?.sections?.show_filters ?? true) && (
                <div className="filter-row">
                  {(homeConfig?.sections?.show_all_filter ?? true) && (
                    <button
                      className={`chip ${vegFilter === 'all' && !under150 && !selectedCuisine ? 'active' : ''}`}
                      onClick={() => {
                        setVegFilter('all');
                        setUnder150(false);
                        setSelectedCuisine('');
                      }}>
                      All
                    </button>
                  )}
                  {(homeConfig?.sections?.show_veg_filter ?? true) && (
                    <button
                      className={`chip veg ${vegFilter === 'veg' ? 'active' : ''}`}
                      onClick={() => setVegFilter(vegFilter === 'veg' ? 'all' : 'veg')}>
                      🟢 Veg
                    </button>
                  )}
                  {(homeConfig?.sections?.show_non_veg_filter ?? true) && (
                    <button
                      className={`chip nonveg ${vegFilter === 'non-veg' ? 'active' : ''}`}
                      onClick={() =>
                        setVegFilter(vegFilter === 'non-veg' ? 'all' : 'non-veg')
                      }>
                      🔴 Non-Veg
                    </button>
                  )}
                  {(homeConfig?.sections?.show_under150_filter ?? true) && (
                    <button
                      className={`chip ${under150 ? 'active' : ''}`}
                      onClick={() => setUnder150(!under150)}>
                      💰 Under ₹150
                    </button>
                  )}
                  {CUISINE_FILTERS.filter(
                    c =>
                      !homeConfig?.visible_categories ||
                      homeConfig.visible_categories.includes(c.key),
                  ).map(c => (
                    <button
                      key={c.key}
                      className={`chip ${selectedCuisine === c.key ? 'active' : ''}`}
                      onClick={() =>
                        setSelectedCuisine(selectedCuisine === c.key ? '' : c.key)
                      }>
                      {c.label}
                    </button>
                  ))}
                </div>
              )}

              {(homeConfig?.sections?.show_mode_switch ?? true) && (
                <div className="mode-switch">
                  {(homeConfig?.enabled_modes?.thali ?? true) && (
                    <button
                      className={`mode-btn ${homeMode === 'thali' ? 'active' : ''}`}
                      onClick={() => setHomeMode('thali')}>
                      {homeConfig?.mode_labels?.thali || '🍴 Make My Thali'}
                    </button>
                  )}
                  {(homeConfig?.enabled_modes?.meal ?? true) && (
                    <button
                      className={`mode-btn ${homeMode === 'meal' ? 'active' : ''}`}
                      onClick={() => setHomeMode('meal')}>
                      {mealType === 'lunch'
                        ? homeConfig?.mode_labels?.meal_lunch || '☀️ Lunch'
                        : homeConfig?.mode_labels?.meal_dinner || '🌙 Dinner'}
                    </button>
                  )}
                  {(homeConfig?.enabled_modes?.antykitch ?? true) && (
                    <button
                      className={`mode-btn ${homeMode === 'antykitch' ? 'active' : ''}`}
                      onClick={() => setHomeMode('antykitch')}>
                      {homeConfig?.mode_labels?.antykitch || '🍲 Antykitch'}
                    </button>
                  )}
                </div>
              )}
            </div>

            {(homeConfig?.sections?.show_menu_grid ?? true) && (
              <>
                <div className="section-header">
                  <h2>
                    {homeMode === 'thali'
                      ? 'Make My Thali'
                      : homeMode === 'antykitch'
                      ? 'Antykitch · Ghar Ka Khana'
                      : mealType === 'lunch'
                      ? 'Lunch Menu'
                      : 'Dinner Menu'}
                  </h2>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>
                    {filteredFoods.length} items
                  </span>
                </div>

                {!isConnected ? (
                  <div
                    style={{
                      padding: '40px 24px',
                      textAlign: 'center',
                      borderRadius: 20,
                      border: '1px dashed rgba(255,255,255,0.2)',
                      background: 'rgba(15, 23, 42, 0.35)',
                    }}>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>📡</div>
                    <h3 style={{ margin: '0 0 6px', fontSize: 18 }}>
                      {isSyncing ? 'Connecting to Backend...' : 'Backend Server Offline'}
                    </h3>
                    <p style={{ margin: '0 0 16px', opacity: 0.75, fontSize: 14 }}>
                      {isSyncing
                        ? 'Menu aur orders load ho rahe hain...'
                        : 'Backend connect nahi hai. Items load karne ke liye backend server connect karein.'}
                    </p>
                    {!isSyncing && (
                      <button className="btn-cart" onClick={loadBackendData}>
                        🔄 Retry Connection
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="menu-grid">
                    {filteredFoods.map(item => (
                    <article key={item._id} className="food-card">
                      <div className="food-img-frame">
                        <div className="food-img-wrap">
                          <img
                            src={getFoodImageUrl(item.name, item.image_url)}
                            alt={item.name}
                            className="food-img"
                          />
                          <div className={`veg-badge ${!item.is_veg ? 'nonveg' : ''}`}>
                            <span className="veg-dot" />
                          </div>
                          <span className="cuisine-tag">{item.cuisine_type.toUpperCase()}</span>
                        </div>
                      </div>
                      <div className="food-body">
                        <h3 className="food-name">{item.name}</h3>
                        <p className="food-desc">{item.description}</p>
                        <div className="food-size">Size: {item.size}</div>
                        <div className="food-bottom-row">
                          <span className="food-price">₹{item.price}</span>
                          <div className="food-actions">
                            <button
                              className="btn-cart"
                              onClick={() =>
                                addToCart({ id: item._id, name: item.name, price: item.price })
                              }>
                              Add to Cart
                            </button>
                            {item.show_make_thali !== false && (
                              <button className="btn-thali" onClick={() => setThaliOpen(true)}>
                                Make My Thali
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>

      <Footer
        mealType={mealType}
        cartCount={cartCount}
        onNavigateTab={tab => {
          setSubScreen('none');
          setActiveTab(tab);
        }}
        onOpenSubScreen={screen => setSubScreen(screen)}
        onSelectHomeMode={mode => {
          setSubScreen('none');
          setActiveTab('home');
          setHomeMode(mode);
        }}
        onSelectCuisine={cuisine => {
          setSubScreen('none');
          setActiveTab('home');
          setHomeMode('meal');
          setSelectedCuisine(cuisine);
        }}
        onSelectVegOnly={() => {
          setSubScreen('none');
          setActiveTab('home');
          setHomeMode('meal');
          setVegFilter('veg');
        }}
        onOpenThaliBuilder={() => setThaliOpen(true)}
        onOpenOffers={() => setInboxOpen(true)}
        onShowToast={showToast}
      />

      {/* Live Active Order Floating Box Above Bottom Navigation */}
      {(() => {
        const activeOrder = orders.find(
          o => o.status === 'on-the-way' || o.status === 'preparing',
        );
        if (!activeOrder || dismissedOrderBannerId === activeOrder._id) return null;
        const isOnWay = activeOrder.status === 'on-the-way';
        const etaMins = Math.max(
          5,
          Math.round(
            (new Date(activeOrder.estimated_delivery).getTime() - Date.now()) / 60000,
          ),
        );
        const itemsPreview = activeOrder.order_items
          .map(i => `${i.name}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`)
          .join(', ');

        return (
          <div
            className={`live-order-float ${isOnWay ? 'on-way' : 'preparing'}`}
            role="status"
            aria-live="polite"
            onClick={() => {
              setSubScreen('none');
              setActiveTab('orders');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}>
            <div className="live-order-top">
              <div className="live-order-left">
                <div className="live-order-icon-box">
                  <span className="live-order-emoji">{isOnWay ? '🛵' : '🍳'}</span>
                  <span className="live-order-pulse" />
                </div>
                <div className="live-order-text">
                  <div className="live-order-title-row">
                    <span className="live-order-badge">
                      {isOnWay ? 'ORDER AA RAHA HAI' : 'ORDER BAN RAHA HAI'}
                    </span>
                    <span className="live-order-eta">
                      {Number.isFinite(etaMins) ? `~${etaMins} min` : 'Soon'}
                    </span>
                  </div>
                  <div className="live-order-sub">
                    <strong>#{activeOrder._id}</strong> · {itemsPreview}
                  </div>
                </div>
              </div>

              <div className="live-order-actions" onClick={e => e.stopPropagation()}>
                <button
                  type="button"
                  className="live-order-track-btn"
                  onClick={() => setDetailsOrder(activeOrder)}>
                  Track ↗
                </button>
                <button
                  type="button"
                  className="live-order-close"
                  aria-label="Hide order status"
                  onClick={() => setDismissedOrderBannerId(activeOrder._id)}>
                  ✕
                </button>
              </div>
            </div>

            <div className="live-order-progress-wrap">
              <div className="live-order-progress-track">
                <div
                  className="live-order-progress-fill"
                  style={{ width: isOnWay ? '76%' : '42%' }}
                />
              </div>
              <div className="live-order-steps">
                <span className="done">✓ Confirmed</span>
                <span className={isOnWay ? 'done' : 'current'}>
                  {isOnWay ? '✓ Prepared' : '🍳 Preparing'}
                </span>
                <span className={isOnWay ? 'current' : ''}>
                  {isOnWay ? '🛵 On the way' : '🛵 Dispatch'}
                </span>
                <span>🏠 Delivered</span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* App-Style Floating Bottom Navigation (CurvedBottomNav) */}
      <nav className="app-bottom-nav" aria-label="Bottom Navigation">
        <div className="app-nav-pill">
          <button
            type="button"
            className={`app-pill-item ${subScreen !== 'cart' && !searchQuery && activeTab === 'home' ? 'active' : ''}`}
            onClick={() => {
              setSubScreen('none');
              setActiveTab('home');
              setSearchQuery('');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}>
            <span className="app-pill-icon">🍛</span>
            <span className="app-pill-label">Make Thali</span>
          </button>

          <button
            type="button"
            className={`app-pill-item ${subScreen === 'cart' ? 'active' : ''}`}
            onClick={() => {
              setSubScreen('cart');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}>
            <span className="app-pill-icon-wrap">
              <span className="app-pill-icon">🛒</span>
              {cartCount > 0 && <span className="app-cart-badge">{cartCount}</span>}
            </span>
            <span className="app-pill-label">Cart</span>
          </button>

          <button
            type="button"
            className={`app-pill-item ${subScreen !== 'cart' && activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => {
              setSubScreen('none');
              setActiveTab('profile');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}>
            <span className="app-pill-icon">👤</span>
            <span className="app-pill-label">Profile</span>
          </button>
        </div>

        <button
          type="button"
          className="app-bmg-pill"
          onClick={() =>
            window.open(
              'https://play.google.com/store/apps/details?id=com.bookmygadi.user',
              '_blank',
            )
          }>
          <span className="app-bmg-title">BMG ↗</span>
          <span className="app-bmg-tagline">bookmygadi</span>
        </button>
      </nav>

      {/* Desktop 2-Column Make My Thali Modal */}
      {thaliOpen && (
        <div className="modal-backdrop" onClick={() => setThaliOpen(false)}>
          <div className="thali-desktop-modal" onClick={e => e.stopPropagation()}>
            <div className="thali-left-pane">
              <strong style={{ fontSize: 20 }}>🍽️ Make My Thali</strong>
              <span style={{ fontSize: 12, opacity: 0.9 }}>
                Real-time Live Plate Preview
              </span>
              <div className="plate-circle">
                {(() => {
                  const sabji = thaliSelectedEntries.find(
                    e => e.comp.category === 'sabji',
                  );
                  const periphs = thaliSelectedEntries.filter(
                    e => e.comp.category !== 'sabji',
                  );
                  return (
                    <>
                      <div className={`plate-center ${sabji ? 'filled' : ''}`}>
                        {sabji ? (
                          <>
                            <span>{getFoodEmoji(sabji.comp.name)}</span>
                            <span>{sabji.comp.name.split(' ')[0]}</span>
                          </>
                        ) : (
                          <span>Sabji</span>
                        )}
                      </div>
                      {periphs.map((e, idx) => {
                        const angle =
                          ((360 / periphs.length) * idx - 90) * (Math.PI / 180);
                        const r = 84;
                        const x = 120 + r * Math.cos(angle) - 30;
                        const y = 120 + r * Math.sin(angle) - 30;
                        return (
                          <div
                            key={e.comp._id}
                            className="plate-periph"
                            style={{ left: x, top: y }}>
                            <span>{getFoodEmoji(e.comp.name)}</span>
                            <span>{e.comp.name.split(' ')[0]}</span>
                          </div>
                        );
                      })}
                    </>
                  );
                })()}
              </div>
            </div>

            <div className="thali-right-pane">
              <div className="thali-scroll">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <input
                    value={thaliName}
                    onChange={e => setThaliName(e.target.value)}
                    style={{
                      flex: 1,
                      padding: 10,
                      borderRadius: 10,
                      border: '1px solid #e5e7eb',
                      fontWeight: 800,
                      marginRight: 10,
                    }}
                  />
                  <button className="chip" onClick={() => setThaliOpen(false)}>
                    ✕ Close
                  </button>
                </div>
                {thaliComponents.map(comp => {
                  const qty = selectedThaliQty[comp._id] || 0;
                  return (
                    <div
                      key={comp._id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 0',
                        borderBottom: '1px solid #f3f4f6',
                      }}>
                      <div>
                        <strong>{comp.name}</strong>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>
                          {comp.description} · ₹{comp.base_price}
                          {comp.quantity_unit ? ` / ${comp.quantity_unit}` : ''}
                        </div>
                      </div>
                      <button
                        className={`chip ${qty > 0 ? 'active' : ''}`}
                        onClick={() =>
                          setSelectedThaliQty(prev => ({
                            ...prev,
                            [comp._id]: qty > 0 ? 0 : comp.default_quantity,
                          }))
                        }>
                        {qty > 0 ? '✓ Added' : '+ Add'}
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="thali-action-bar">
                {thaliComplete ? (
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <strong style={{ fontSize: 18 }}>₹{thaliTotal.toFixed(0)}</strong>
                    <button
                      className="btn-cart"
                      onClick={() => {
                        addToCart({
                          id: `thali_${Date.now()}`,
                          name: thaliName || 'Custom Thali',
                          price: thaliTotal,
                        });
                        setThaliOpen(false);
                      }}>
                      🛒 Add Custom Thali to Cart
                    </button>
                  </div>
                ) : (
                  <div style={{ fontSize: 13, color: '#856404', fontWeight: 700 }}>
                    Select a Sabji and at least one more item to complete your thali.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inbox Modal */}
      {inboxOpen && (
        <div className="modal-backdrop" onClick={() => setInboxOpen(false)}>
          <div
            className="surface-card"
            style={{ width: '100%', maxWidth: 460 }}
            onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>🔔 Inbox &amp; Notifications</h3>
              <button className="chip" onClick={() => setInboxOpen(false)}>
                ✕
              </button>
            </div>
            <p style={{ fontSize: 12, fontWeight: 800, color: '#6b7280' }}>
              OFFERS &amp; PROMO CODES
            </p>
            {offers.map(o => (
              <div key={o._id} style={{ padding: 10, border: '1px solid #eee', borderRadius: 10, marginBottom: 8 }}>
                <strong>🎁 {o.title}</strong>
                <div style={{ fontSize: 12, color: '#ff6b35', fontWeight: 700 }}>
                  Use Code: {o.code}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Location Modal */}
      {locModalOpen && (
        <div className="modal-backdrop" onClick={() => setLocModalOpen(false)}>
          <div className="surface-card" style={{ width: '100%', maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>📍 Current Location</h3>
            <input
              value={locDraft}
              onChange={e => setLocDraft(e.target.value)}
              style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid #d1d5db', marginBottom: 10 }}
            />
            <button
              className="btn-cart"
              style={{ width: '100%' }}
              onClick={() => {
                setLocationText(locDraft || locationText);
                setLocModalOpen(false);
              }}>
              Save Location
            </button>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      {detailsOrder && (
        <div className="modal-backdrop" onClick={() => setDetailsOrder(null)}>
          <div
            className="surface-card"
            style={{ width: '100%', maxWidth: 480 }}
            onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button className="chip" onClick={() => setDetailsOrder(null)}>
                ← Back
              </button>
              <strong>Order Details</strong>
              <button
                className="chip"
                style={{ color: '#e23744' }}
                onClick={() => {
                  const target = detailsOrder;
                  setDetailsOrder(null);
                  setComplaintOrder(target);
                }}>
                💬 Support
              </button>
            </div>
            <hr />
            <p>
              <strong>Order ID:</strong> #{detailsOrder._id}
            </p>
            {detailsOrder.order_items.map((i, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                <span>
                  🟩 {i.quantity} × {i.name}
                </span>
                <strong>₹{i.price * i.quantity}</strong>
              </div>
            ))}
            <hr />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
              <span>Paid</span>
              <span>₹{detailsOrder.total_amount}</span>
            </div>
            <p style={{ fontSize: 12, color: '#6b7280', marginTop: 10 }}>
              Delivery address: {detailsOrder.delivery_address || defaultAddr?.address}
            </p>
          </div>
        </div>
      )}

      {/* Raise Complaint Modal */}
      {complaintOrder && (
        <div className="modal-backdrop" onClick={() => setComplaintOrder(null)}>
          <div
            className="surface-card"
            style={{ width: '100%', maxWidth: 460 }}
            onClick={e => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>Raise Complaint · #{complaintOrder._id}</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {['Food quality issue', 'Missing item', 'Late delivery', 'Packaging damaged'].map(r => (
                <button
                  key={r}
                  className={`chip ${complaintReason === r ? 'active' : ''}`}
                  onClick={() => setComplaintReason(r)}>
                  {r}
                </button>
              ))}
            </div>
            <button
              className="btn-cart"
              style={{ width: '100%' }}
              onClick={() => {
                const ticket = `CMP${Date.now().toString().slice(-5)}`;
                setComplaints(prev => ({
                  ...prev,
                  [complaintOrder._id]: `Complaint #${ticket} · ${complaintReason}`,
                }));
                setComplaintOrder(null);
                showToast(`Complaint #${ticket} submitted!`);
              }}>
              Submit Complaint
            </button>
          </div>
        </div>
      )}

      {/* Add Address Modal */}
      {addAddrOpen && (
        <div className="modal-backdrop" onClick={() => setAddAddrOpen(false)}>
          <div
            className="surface-card"
            style={{ width: '100%', maxWidth: 460 }}
            onClick={e => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>Add New Address</h3>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              {(['home', 'work', 'other'] as const).map(t => (
                <button
                  key={t}
                  className={`chip ${newAddrType === t ? 'active' : ''}`}
                  onClick={() => setNewAddrType(t)}>
                  {t.toUpperCase()}
                </button>
              ))}
            </div>
            <textarea
              value={newAddrText}
              onChange={e => setNewAddrText(e.target.value)}
              placeholder="House / Flat No., Building, Street, Area..."
              style={{ width: '100%', minHeight: 74, padding: 10, borderRadius: 10, border: '1px solid #d1d5db', marginBottom: 10 }}
            />
            <button
              className="btn-cart"
              style={{ width: '100%' }}
              onClick={() => {
                if (!newAddrText.trim()) return;
                setUser(prev => ({
                  ...prev,
                  addresses: [
                    ...prev.addresses.map(a => ({ ...a, is_default: false })),
                    { type: newAddrType, address: newAddrText.trim(), is_default: true },
                  ],
                }));
                setNewAddrText('');
                setAddAddrOpen(false);
                showToast('Address saved!');
              }}>
              Save Address
            </button>
          </div>
        </div>
      )}

      {toast && <div className="toast-banner">{toast}</div>}
    </div>
  );
}
