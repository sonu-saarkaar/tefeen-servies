import React, { useCallback, useEffect, useMemo, useState } from 'react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'makemythali_admin_token';

type AdminTab =
  | 'dashboard'
  | 'designer'
  | 'home'
  | 'menu'
  | 'thali'
  | 'orders'
  | 'users'
  | 'offers';

type DesignerSubTab = 'theme' | 'visibility' | 'buttons' | 'offers';

const SECTION_LABELS: [string, string][] = [
  ['show_header', 'Top Header / Popsheet'],
  ['show_banner', 'Hero Banner'],
  ['show_announcements', 'Announcements Ticker'],
  ['show_search', 'Search Bar'],
  ['show_filters', 'Filter Chips Row'],
  ['show_all_filter', '"All" Filter Chip'],
  ['show_veg_filter', '"Veg" Filter Chip'],
  ['show_non_veg_filter', '"Non-Veg" Filter Chip'],
  ['show_under150_filter', '"Under ₹150" Chip'],
  ['show_mode_switch', '3 Mode Buttons'],
  ['show_offers_strip', 'Offers Strip'],
  ['show_thali_cta', 'Build Custom Thali CTA'],
  ['show_menu_grid', 'Food Menu Grid'],
];

const DEFAULT_HOME_CONFIG = {
  meal_mode_override: 'auto',
  default_home_mode: 'meal',
  instant_delivery_enabled: true,
  offers_section_title: 'Special Offers for You',
  sections: {
    show_header: true,
    show_banner: true,
    show_announcements: true,
    show_search: true,
    show_filters: true,
    show_all_filter: true,
    show_veg_filter: true,
    show_non_veg_filter: true,
    show_under150_filter: true,
    show_mode_switch: true,
    show_offers_strip: true,
    show_thali_cta: true,
    show_menu_grid: true,
  },
  enabled_modes: { thali: true, meal: true, antykitch: true },
  mode_labels: {
    thali: '🍴 Make My Thali',
    meal_lunch: '☀️ Lunch',
    meal_dinner: '🌙 Dinner',
    antykitch: '🍲 Antykitch',
  },
  theme_colors: {
    lunch: {
      popsheet_bg: '#FF924C',
      popsheet_text: '#FFFFFF',
      primary: '#FF6B35',
      secondary: '#F7931E',
      banner_bg: '#FF7A3D',
      gradient_start: '#FF9A56',
      gradient_mid: '#FFAD56',
      gradient_end: '#FFC947',
      card_bg: '#FFFFFF',
      nav_bg: '#FFFFFF',
    },
    dinner: {
      popsheet_bg: '#1A1A2E',
      popsheet_text: '#FFFFFF',
      primary: '#6366F1',
      secondary: '#8B5CF6',
      banner_bg: '#26345A',
      gradient_start: '#1A1A2E',
      gradient_mid: '#16213E',
      gradient_end: '#0F3460',
      card_bg: '#1E2746',
      nav_bg: '#12182E',
    },
  },
  banners: {
    lunch: {
      pill: 'LUNCH SPECIAL',
      title: 'Tefeen Service',
      subtitle: 'Fresh Home-Style Indian Meals',
      hours: '12:00 PM - 2:00 PM',
      cta_text: 'Order Now',
    },
    dinner: {
      pill: 'DINNER SPECIAL',
      title: 'Tefeen Service',
      subtitle: 'Premium Indian Cuisine Delivered Fresh',
      hours: '8:00 PM - 10:00 PM',
      cta_text: 'Order Now',
    },
  },
};

function mergeHomeConfig(incoming: any) {
  const src = incoming || {};
  return {
    ...DEFAULT_HOME_CONFIG,
    ...src,
    sections: { ...DEFAULT_HOME_CONFIG.sections, ...(src.sections || {}) },
    enabled_modes: { ...DEFAULT_HOME_CONFIG.enabled_modes, ...(src.enabled_modes || {}) },
    mode_labels: { ...DEFAULT_HOME_CONFIG.mode_labels, ...(src.mode_labels || {}) },
    theme_colors: {
      lunch: { ...DEFAULT_HOME_CONFIG.theme_colors.lunch, ...(src.theme_colors?.lunch || {}) },
      dinner: { ...DEFAULT_HOME_CONFIG.theme_colors.dinner, ...(src.theme_colors?.dinner || {}) },
    },
    banners: {
      lunch: { ...DEFAULT_HOME_CONFIG.banners.lunch, ...(src.banners?.lunch || {}) },
      dinner: { ...DEFAULT_HOME_CONFIG.banners.dinner, ...(src.banners?.dinner || {}) },
    },
  };
}

const THEME_PRESETS: Record<
  string,
  {
    label: string;
    colors: Record<string, string>;
  }
> = {
  orange: {
    label: '🍊 Classic Orange',
    colors: {
      popsheet_bg: '#FF924C',
      popsheet_text: '#FFFFFF',
      primary: '#FF6B35',
      secondary: '#F7931E',
      banner_bg: '#FF7A3D',
      gradient_start: '#FF9A56',
      gradient_mid: '#FFAD56',
      gradient_end: '#FFC947',
      card_bg: '#FFFFFF',
      nav_bg: '#FFFFFF',
    },
  },
  dark: {
    label: '🌙 Midnight Dark',
    colors: {
      popsheet_bg: '#1A1A2E',
      popsheet_text: '#FFFFFF',
      primary: '#6366F1',
      secondary: '#8B5CF6',
      banner_bg: '#26345A',
      gradient_start: '#1A1A2E',
      gradient_mid: '#16213E',
      gradient_end: '#0F3460',
      card_bg: '#1E2746',
      nav_bg: '#12182E',
    },
  },
  saffron: {
    label: '🥘 Royal Saffron',
    colors: {
      popsheet_bg: '#D97706',
      popsheet_text: '#FFFFFF',
      primary: '#EA580C',
      secondary: '#F59E0B',
      banner_bg: '#C2410C',
      gradient_start: '#FDE68A',
      gradient_mid: '#FCD34D',
      gradient_end: '#F59E0B',
      card_bg: '#FFFBEB',
      nav_bg: '#FFFFFF',
    },
  },
  emerald: {
    label: '🌿 Emerald Fresh',
    colors: {
      popsheet_bg: '#047857',
      popsheet_text: '#FFFFFF',
      primary: '#059669',
      secondary: '#10B981',
      banner_bg: '#065F46',
      gradient_start: '#A7F3D0',
      gradient_mid: '#6EE7B7',
      gradient_end: '#34D399',
      card_bg: '#ECFDF5',
      nav_bg: '#FFFFFF',
    },
  },
  berry: {
    label: '🍇 Berry Violet',
    colors: {
      popsheet_bg: '#5B21B6',
      popsheet_text: '#FFFFFF',
      primary: '#7C3AED',
      secondary: '#EC4899',
      banner_bg: '#4C1D95',
      gradient_start: '#DDD6FE',
      gradient_mid: '#C4B5FD',
      gradient_end: '#A78BFA',
      card_bg: '#F5F3FF',
      nav_bg: '#FFFFFF',
    },
  },
};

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

  const [tab, setTab] = useState<AdminTab>('designer');
  const [designerTab, setDesignerTab] = useState<DesignerSubTab>('theme');
  const [editingMealTheme, setEditingMealTheme] = useState<'lunch' | 'dinner'>('lunch');
  const [sidebarOpen, setSidebarOpen] = useState(false);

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

  // Home config draft
  const [homeDraft, setHomeDraft] = useState<any>(() => mergeHomeConfig(null));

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
      if (data.home_config && !silent) {
        setHomeDraft(mergeHomeConfig(data.home_config));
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
      flash('Updated!');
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

  const saveHomeConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!homeDraft) return;
    try {
      const res = await adminFetch('/admin/api/home-config', token, {
        method: 'POST',
        body: JSON.stringify(homeDraft),
      });
      if (res.home_config) setHomeDraft(res.home_config);
      await loadSnapshot(token, true);
      flash('Saved & Published Live!');
    } catch (err: any) {
      flash(err?.message || 'Save failed');
    }
  };

  const applyPreset = (presetKey: string) => {
    const preset = THEME_PRESETS[presetKey];
    if (!preset || !homeDraft) return;
    setHomeDraft({
      ...homeDraft,
      theme_colors: {
        ...(homeDraft.theme_colors || {}),
        [editingMealTheme]: {
          ...(homeDraft.theme_colors?.[editingMealTheme] || {}),
          ...preset.colors,
        },
      },
    });
  };

  const updateThemeColor = (field: string, value: string) => {
    if (!homeDraft) return;
    setHomeDraft({
      ...homeDraft,
      theme_colors: {
        ...(homeDraft.theme_colors || {}),
        [editingMealTheme]: {
          ...(homeDraft.theme_colors?.[editingMealTheme] || {}),
          [field]: value,
        },
      },
    });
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

  const activeTheme = useMemo(() => {
    const fallback = THEME_PRESETS[editingMealTheme === 'dinner' ? 'dark' : 'orange'].colors;
    return {
      ...fallback,
      ...(homeDraft?.theme_colors?.[editingMealTheme] || {}),
    };
  }, [homeDraft, editingMealTheme]);

  const cardStyle: React.CSSProperties = {
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: 16,
    padding: 20,
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 10,
    border: '1px solid #cbd5e1',
    background: '#ffffff',
    color: '#0f172a',
    fontSize: 14,
    boxSizing: 'border-box',
  };

  const btnPrimary: React.CSSProperties = {
    background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
    color: '#ffffff',
    border: 'none',
    borderRadius: 10,
    padding: '10px 16px',
    fontWeight: 700,
    cursor: 'pointer',
    fontSize: 13,
  };

  if (!token) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16,
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}>
        <form onSubmit={handleLogin} style={{ ...cardStyle, width: '100%', maxWidth: 400 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h1 style={{ margin: 0, fontSize: 22, color: '#0f172a' }}>🍽️ Tefeen Admin</h1>
            <a href="/" style={{ color: '#4f46e5', fontSize: 13, textDecoration: 'none', fontWeight: 700 }}>
              ← Store
            </a>
          </div>
          <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
            Admin panel access karne ke liye login karein.
          </p>
          {authError && (
            <div style={{ background: '#fee2e2', border: '1px solid #ef4444', color: '#991b1b', padding: 10, borderRadius: 10, marginBottom: 12, fontSize: 13 }}>
              {authError}
            </div>
          )}
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
            Username
          </label>
          <input style={{ ...inputStyle, marginBottom: 12 }} value={username} onChange={e => setUsername(e.target.value)} required />
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
            Password
          </label>
          <input type="password" style={{ ...inputStyle, marginBottom: 18 }} value={password} onChange={e => setPassword(e.target.value)} required />
          <button type="submit" style={{ ...btnPrimary, width: '100%' }} disabled={loading}>
            {loading ? 'Logging in...' : 'Login to Tefeen Admin'}
          </button>
        </form>
      </div>
    );
  }

  const sidebarNavItems: [AdminTab, string, string][] = [
    ['dashboard', '📊', 'Dashboard'],
    ['designer', '🎨', 'Home UI Designer'],
    ['home', '🎛️', 'Home Control'],
    ['menu', '🍔', 'Food Items'],
    ['thali', '📌', 'Thali Components'],
    ['orders', '🛍️', 'Orders'],
    ['users', '👥', 'Users'],
    ['offers', '%', 'Offers'],
  ];

  const colorFields: [string, string][] = [
    ['Primary Accent', 'primary'],
    ['Secondary Accent', 'secondary'],
    ['Hero Card Bg', 'banner_bg'],
    ['Gradient Top', 'gradient_start'],
    ['Gradient Mid', 'gradient_mid'],
    ['Gradient Bottom', 'gradient_end'],
    ['Card Surface', 'card_bg'],
    ['Bottom Nav Bg', 'nav_bg'],
  ];

  const previewBanner = homeDraft?.banners?.[editingMealTheme] || {
    pill: editingMealTheme === 'dinner' ? 'DINNER SPECIAL' : 'LUNCH SPECIAL',
    title: 'Tefeen Service',
    subtitle: 'Fresh Home-Style Indian Meals',
    hours: editingMealTheme === 'dinner' ? 'Delivery Time: 8:00 PM - 10:00 PM' : 'Delivery Time: 12:00 PM - 2:00 PM',
    cta_text: 'Order Now',
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: '#f1f5f9', color: '#0f172a', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Mobile Slider Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 40 }}
        />
      )}

      {/* Left Fixed / Slider Sidebar */}
      <aside
        style={{
          width: 245,
          flexShrink: 0,
          background: 'linear-gradient(180deg, #27374d 0%, #1e293b 100%)',
          color: '#f8fafc',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '20px 0',
          position: 'sticky',
          top: 0,
          height: '100vh',
          zIndex: 50,
          transform: sidebarOpen ? 'translateX(0)' : undefined,
        }}>
        <div>
          <div style={{ padding: '0 20px 18px', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 22 }}>🍽️</span>
            <strong style={{ fontSize: 19 }}>Tefeen Admin</strong>
          </div>

          <nav style={{ marginTop: 12, display: 'grid', gap: 2 }}>
            {sidebarNavItems.map(([key, icon, label]) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  onClick={() => {
                    setTab(key);
                    setSidebarOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    width: '100%',
                    textAlign: 'left',
                    padding: '12px 20px',
                    border: 'none',
                    borderLeft: active ? '4px solid #38bdf8' : '4px solid transparent',
                    background: active ? 'rgba(255,255,255,0.1)' : 'transparent',
                    color: active ? '#ffffff' : '#cbd5e1',
                    fontWeight: active ? 700 : 500,
                    fontSize: 14,
                    cursor: 'pointer',
                  }}>
                  <span style={{ width: 20, textAlign: 'center' }}>{icon}</span>
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div style={{ padding: '14px 16px', borderTop: '1px solid rgba(255,255,255,0.1)', display: 'grid', gap: 8 }}>
          <a
            href="/"
            style={{
              display: 'block',
              textAlign: 'center',
              padding: '9px 12px',
              borderRadius: 10,
              background: 'rgba(255,255,255,0.1)',
              color: '#fff',
              textDecoration: 'none',
              fontSize: 13,
              fontWeight: 600,
            }}>
            🏠 View Store
          </a>
          <button
            onClick={handleLogout}
            style={{
              padding: '9px 12px',
              borderRadius: 10,
              border: 'none',
              background: '#ef4444',
              color: '#fff',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}>
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, minWidth: 0, padding: '22px 24px', overflowX: 'hidden' }}>
        {/* Mobile top bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              onClick={() => setSidebarOpen(s => !s)}
              style={{
                padding: '8px 12px',
                borderRadius: 10,
                border: '1px solid #cbd5e1',
                background: '#fff',
                cursor: 'pointer',
                fontWeight: 700,
              }}>
              ☰ Menu
            </button>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Meal: <strong>{snapshot?.resolved_meal_type || 'auto'}</strong> · S3: {snapshot?.s3_configured ? 'Connected' : 'Local'}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {snapshot?.s3_configured && (
              <button onClick={syncToS3} style={{ ...btnPrimary, background: '#0284c7' }}>
                ☁️ Sync S3
              </button>
            )}
            <button onClick={() => loadSnapshot(token)} style={{ ...btnPrimary, background: '#fff', color: '#0f172a', border: '1px solid #cbd5e1' }}>
              🔄 Refresh
            </button>
          </div>
        </div>

        {notice && (
          <div style={{ background: '#dcfce7', border: '1px solid #22c55e', color: '#166534', padding: '10px 14px', borderRadius: 12, marginBottom: 16, fontWeight: 600 }}>
            {notice}
          </div>
        )}

        {/* 1. HOME UI DESIGNER */}
        {tab === 'designer' && homeDraft && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <div>
                <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800 }}>Home Screen UI Designer</h1>
                <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                  Real-time phone preview · Top Popsheet &amp; Theme colors · Show/Hide every section, filter &amp; 3 mode buttons
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <span style={{ background: '#dcfce7', color: '#15803d', padding: '7px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>
                  ● LIVE PREVIEW
                </span>
                <button onClick={() => saveHomeConfig()} style={btnPrimary}>
                  💾 Save &amp; Publish Live
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 330px', gap: 22, alignItems: 'start' }}>
              {/* Left Designer Controls */}
              <div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
                  {(
                    [
                      ['theme', '🎨 Popsheet & Theme'],
                      ['visibility', '👁️ Show & Hide'],
                      ['buttons', '🔘 3 Buttons & Hero'],
                      ['offers', '🎁 Offers & Menu'],
                    ] as [DesignerSubTab, string][]
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      onClick={() => setDesignerTab(k)}
                      style={{
                        padding: '9px 16px',
                        borderRadius: 12,
                        border: '1px solid #e2e8f0',
                        background: designerTab === k ? 'linear-gradient(135deg, #6366f1, #7c3aed)' : '#fff',
                        color: designerTab === k ? '#fff' : '#334155',
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: 'pointer',
                      }}>
                      {lbl}
                    </button>
                  ))}
                </div>

                {designerTab === 'theme' && (
                  <div style={cardStyle}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                      <h2 style={{ margin: 0, fontSize: 18 }}>🎨 Theme &amp; Meal Mode</h2>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 13, color: '#64748b' }}>Editing:</span>
                        <select
                          style={{ ...inputStyle, width: 'auto', padding: '7px 12px' }}
                          value={editingMealTheme}
                          onChange={e => setEditingMealTheme(e.target.value as 'lunch' | 'dinner')}>
                          <option value="lunch">☀️ Lunch Theme</option>
                          <option value="dinner">🌙 Dinner Theme</option>
                        </select>
                      </div>
                    </div>

                    <label style={{ display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                      Active App Meal Override
                    </label>
                    <select
                      style={{ ...inputStyle, marginBottom: 16 }}
                      value={homeDraft.meal_mode_override || 'auto'}
                      onChange={e => setHomeDraft({ ...homeDraft, meal_mode_override: e.target.value })}>
                      <option value="auto">Auto (Time-Based)</option>
                      <option value="lunch">Force Lunch</option>
                      <option value="dinner">Force Dinner</option>
                    </select>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
                      {Object.entries(THEME_PRESETS).map(([pKey, preset]) => (
                        <button
                          key={pKey}
                          type="button"
                          onClick={() => applyPreset(pKey)}
                          style={{
                            padding: '8px 14px',
                            borderRadius: 999,
                            border: '1px solid #cbd5e1',
                            background: '#fff',
                            fontWeight: 600,
                            fontSize: 12,
                            cursor: 'pointer',
                          }}>
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <h4 style={{ margin: '0 0 10px', fontSize: 13, color: '#475569' }}>Top Popsheet / Header Colors</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 18 }}>
                      {[
                        ['Top Popsheet Bg', 'popsheet_bg'],
                        ['Popsheet Text/Icon', 'popsheet_text'],
                      ].map(([label, field]) => (
                        <div key={field} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', border: '1px solid #e2e8f0', borderRadius: 10 }}>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{label}</span>
                          <input
                            type="color"
                            value={activeTheme[field] || '#ffffff'}
                            onChange={e => updateThemeColor(field, e.target.value)}
                            style={{ width: 42, height: 28, border: 'none', background: 'transparent', cursor: 'pointer' }}
                          />
                        </div>
                      ))}
                    </div>

                    <h4 style={{ margin: '0 0 10px', fontSize: 13, color: '#475569' }}>Home Screen Theme Colors</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                      {colorFields.map(([label, field]) => (
                        <div key={field} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', border: '1px solid #e2e8f0', borderRadius: 10 }}>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{label}</span>
                          <input
                            type="color"
                            value={activeTheme[field] || '#ffffff'}
                            onChange={e => updateThemeColor(field, e.target.value)}
                            style={{ width: 42, height: 28, border: 'none', background: 'transparent', cursor: 'pointer' }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {designerTab === 'visibility' && (
                  <div style={cardStyle}>
                    <h2 style={{ marginTop: 0, fontSize: 18 }}>👁️ Show &amp; Hide Sections</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                      {SECTION_LABELS.map(([secKey, secLabel]) => (
                        <label key={secKey} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 10, border: '1px solid #e2e8f0', cursor: 'pointer' }}>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{secLabel}</span>
                          <input
                            type="checkbox"
                            checked={homeDraft.sections?.[secKey] !== false}
                            onChange={e =>
                              setHomeDraft({
                                ...homeDraft,
                                sections: { ...(homeDraft.sections || {}), [secKey]: e.target.checked },
                              })
                            }
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {designerTab === 'buttons' && (
                  <div style={{ display: 'grid', gap: 16 }}>
                    <div style={cardStyle}>
                      <h2 style={{ marginTop: 0, fontSize: 18 }}>🔘 3 Mode Buttons</h2>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
                        <div style={{ padding: 12, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 8 }}>
                            <input
                              type="checkbox"
                              checked={homeDraft.enabled_modes?.thali !== false}
                              onChange={e =>
                                setHomeDraft({
                                  ...homeDraft,
                                  enabled_modes: { ...(homeDraft.enabled_modes || {}), thali: e.target.checked },
                                })
                              }
                            />
                            THALI BUTTON
                          </label>
                          <input
                            style={inputStyle}
                            value={homeDraft.mode_labels?.thali || ''}
                            onChange={e =>
                              setHomeDraft({
                                ...homeDraft,
                                mode_labels: { ...(homeDraft.mode_labels || {}), thali: e.target.value },
                              })
                            }
                          />
                        </div>

                        <div style={{ padding: 12, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 8 }}>
                            <input
                              type="checkbox"
                              checked={homeDraft.enabled_modes?.meal !== false}
                              onChange={e =>
                                setHomeDraft({
                                  ...homeDraft,
                                  enabled_modes: { ...(homeDraft.enabled_modes || {}), meal: e.target.checked },
                                })
                              }
                            />
                            MEAL BUTTON (Lunch/Dinner)
                          </label>
                          <input
                            style={{ ...inputStyle, marginBottom: 8 }}
                            placeholder="Lunch label"
                            value={homeDraft.mode_labels?.meal_lunch || ''}
                            onChange={e =>
                              setHomeDraft({
                                ...homeDraft,
                                mode_labels: { ...(homeDraft.mode_labels || {}), meal_lunch: e.target.value },
                              })
                            }
                          />
                          <input
                            style={inputStyle}
                            placeholder="Dinner label"
                            value={homeDraft.mode_labels?.meal_dinner || ''}
                            onChange={e =>
                              setHomeDraft({
                                ...homeDraft,
                                mode_labels: { ...(homeDraft.mode_labels || {}), meal_dinner: e.target.value },
                              })
                            }
                          />
                        </div>

                        <div style={{ padding: 12, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 8 }}>
                            <input
                              type="checkbox"
                              checked={homeDraft.enabled_modes?.antykitch !== false}
                              onChange={e =>
                                setHomeDraft({
                                  ...homeDraft,
                                  enabled_modes: { ...(homeDraft.enabled_modes || {}), antykitch: e.target.checked },
                                })
                              }
                            />
                            ANTYKITCH BUTTON
                          </label>
                          <input
                            style={inputStyle}
                            value={homeDraft.mode_labels?.antykitch || ''}
                            onChange={e =>
                              setHomeDraft({
                                ...homeDraft,
                                mode_labels: { ...(homeDraft.mode_labels || {}), antykitch: e.target.value },
                              })
                            }
                          />
                        </div>
                      </div>
                    </div>

                    <div style={cardStyle}>
                      <h2 style={{ marginTop: 0, fontSize: 18 }}>Hero Banner ({editingMealTheme.toUpperCase()})</h2>
                      <div style={{ display: 'grid', gap: 10 }}>
                        {(['pill', 'title', 'subtitle', 'hours', 'cta_text'] as const).map(field => (
                          <input
                            key={field}
                            style={inputStyle}
                            placeholder={field}
                            value={homeDraft.banners?.[editingMealTheme]?.[field] || ''}
                            onChange={e =>
                              setHomeDraft({
                                ...homeDraft,
                                banners: {
                                  ...(homeDraft.banners || {}),
                                  [editingMealTheme]: {
                                    ...(homeDraft.banners?.[editingMealTheme] || {}),
                                    [field]: e.target.value,
                                  },
                                },
                              })
                            }
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {designerTab === 'offers' && (
                  <div style={{ display: 'grid', gap: 16 }}>
                    <div style={cardStyle}>
                      <h2 style={{ marginTop: 0, fontSize: 18 }}>🎁 Offers &amp; Delivery</h2>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Offers Section Title</label>
                      <input
                        style={{ ...inputStyle, marginBottom: 14 }}
                        value={homeDraft.offers_section_title || ''}
                        onChange={e => setHomeDraft({ ...homeDraft, offers_section_title: e.target.value })}
                      />
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                        <input
                          type="checkbox"
                          checked={Boolean(homeDraft.instant_delivery_enabled)}
                          onChange={e => setHomeDraft({ ...homeDraft, instant_delivery_enabled: e.target.checked })}
                        />
                        Instant Delivery Enabled
                      </label>
                    </div>

                    <div style={cardStyle}>
                      <h2 style={{ marginTop: 0, fontSize: 18 }}>⚡ Quick Offers &amp; Menu Toggles</h2>
                      <div style={{ display: 'grid', gap: 8, maxHeight: 280, overflowY: 'auto' }}>
                        {(snapshot?.offers || []).map(offer => (
                          <div key={offer._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>
                            <span style={{ fontSize: 13 }}><strong>{offer.code}</strong> · {offer.title}</span>
                            <button
                              type="button"
                              onClick={() => quickToggle('offer', offer._id)}
                              style={{ ...btnPrimary, padding: '4px 10px', fontSize: 12, background: offer.is_active !== false ? '#16a34a' : '#64748b' }}>
                              {offer.is_active !== false ? 'Active' : 'Paused'}
                            </button>
                          </div>
                        ))}
                        {(snapshot?.food_items || []).map(item => (
                          <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>
                            <span style={{ fontSize: 13 }}>{item.name} · ₹{item.price}</span>
                            <button
                              type="button"
                              onClick={() => quickToggle('food_item', item._id)}
                              style={{ ...btnPrimary, padding: '4px 10px', fontSize: 12, background: item.is_available !== false ? '#16a34a' : '#64748b' }}>
                              {item.is_available !== false ? 'Available' : 'Off'}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Live Phone Preview */}
              <div
                style={{
                  width: 320,
                  borderRadius: 34,
                  border: '8px solid #0f172a',
                  overflow: 'hidden',
                  background: `linear-gradient(180deg, ${activeTheme.gradient_start}, ${activeTheme.gradient_mid}, ${activeTheme.gradient_end})`,
                  boxShadow: '0 24px 50px rgba(15, 23, 42, 0.25)',
                }}>
                <div style={{ background: activeTheme.popsheet_bg, color: activeTheme.popsheet_text, padding: '12px 14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, opacity: 0.9, marginBottom: 6 }}>
                    <span>9:41</span>
                    <span>100%</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>● Tefeen Service</div>
                      <div style={{ fontSize: 11, opacity: 0.9 }}>📍 Patna, Bihar · Live</div>
                    </div>
                    <span style={{ background: 'rgba(255,255,255,0.2)', padding: '4px 8px', borderRadius: 999, fontSize: 11 }}>
                      🔔 2
                    </span>
                  </div>
                </div>

                <div style={{ padding: 12, display: 'grid', gap: 10 }}>
                  {homeDraft.sections?.show_banner !== false && (
                    <div style={{ background: activeTheme.banner_bg, color: '#fff', borderRadius: 14, padding: 14, textAlign: 'center' }}>
                      <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.9 }}>{previewBanner.pill}</div>
                      <div style={{ fontSize: 17, fontWeight: 800, margin: '4px 0' }}>{previewBanner.title}</div>
                      <div style={{ fontSize: 11, opacity: 0.9 }}>{previewBanner.subtitle}</div>
                      <div style={{ fontSize: 10, opacity: 0.85, margin: '4px 0 8px' }}>{previewBanner.hours}</div>
                      <span style={{ display: 'inline-block', background: '#fff', color: activeTheme.primary, padding: '5px 14px', borderRadius: 999, fontSize: 11, fontWeight: 800 }}>
                        {previewBanner.cta_text}
                      </span>
                    </div>
                  )}

                  {homeDraft.sections?.show_search !== false && (
                    <div style={{ background: '#fff', borderRadius: 10, padding: '7px 10px', display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748b' }}>
                      <span>🔍 Search for food items...</span>
                      <span style={{ background: activeTheme.primary, color: '#fff', padding: '2px 8px', borderRadius: 6, fontWeight: 700 }}>
                        Search
                      </span>
                    </div>
                  )}

                  {homeDraft.sections?.show_mode_switch !== false && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                      {homeDraft.enabled_modes?.thali !== false && (
                        <div style={{ textAlign: 'center', padding: '6px 4px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#fff', color: '#0f172a' }}>
                          {homeDraft.mode_labels?.thali || 'Make My Thali'}
                        </div>
                      )}
                      {homeDraft.enabled_modes?.meal !== false && (
                        <div style={{ textAlign: 'center', padding: '6px 4px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: activeTheme.primary, color: '#fff' }}>
                          {editingMealTheme === 'dinner'
                            ? homeDraft.mode_labels?.meal_dinner || '🌙 Dinner'
                            : homeDraft.mode_labels?.meal_lunch || '☀️ Lunch'}
                        </div>
                      )}
                      {homeDraft.enabled_modes?.antykitch !== false && (
                        <div style={{ textAlign: 'center', padding: '6px 4px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#fff', color: '#0f172a' }}>
                          {homeDraft.mode_labels?.antykitch || 'Antykitch'}
                        </div>
                      )}
                    </div>
                  )}

                  {homeDraft.sections?.show_thali_cta !== false && (
                    <div style={{ background: activeTheme.primary, color: '#fff', borderRadius: 10, padding: '7px 10px', textAlign: 'center', fontSize: 11, fontWeight: 700 }}>
                      ✨ Build Your Own Custom Thali →
                    </div>
                  )}

                  {homeDraft.sections?.show_menu_grid !== false && (
                    <div style={{ display: 'grid', gap: 6 }}>
                      {(snapshot?.food_items || []).slice(0, 4).map(f => (
                        <div key={f._id} style={{ background: activeTheme.card_bg, color: editingMealTheme === 'dinner' ? '#f8fafc' : '#0f172a', borderRadius: 10, padding: '8px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 700 }}>{f.name}</div>
                            <div style={{ fontSize: 10, opacity: 0.7 }}>{f.cuisine_type} · ₹{f.price}</div>
                          </div>
                          <span style={{ background: activeTheme.primary, color: '#fff', padding: '3px 9px', borderRadius: 999, fontSize: 10, fontWeight: 700 }}>
                            + Add
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. DASHBOARD */}
        {tab === 'dashboard' && snapshot && (
          <div style={{ display: 'grid', gap: 16 }}>
            <h1 style={{ margin: 0, fontSize: 24 }}>Dashboard Overview</h1>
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
                  <div style={{ fontSize: 12, color: '#64748b' }}>{label}</div>
                  <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{val}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. HOME CONTROL */}
        {tab === 'home' && homeDraft && (
          <form onSubmit={saveHomeConfig} style={{ ...cardStyle, maxWidth: 620, display: 'grid', gap: 14 }}>
            <h1 style={{ margin: 0, fontSize: 22 }}>Home Control</h1>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Meal Mode Override</label>
              <select style={inputStyle} value={homeDraft.meal_mode_override || 'auto'} onChange={e => setHomeDraft({ ...homeDraft, meal_mode_override: e.target.value })}>
                <option value="auto">Auto (Time-based)</option>
                <option value="lunch">Force Lunch</option>
                <option value="dinner">Force Dinner</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Default Home Mode</label>
              <select style={inputStyle} value={homeDraft.default_home_mode || 'meal'} onChange={e => setHomeDraft({ ...homeDraft, default_home_mode: e.target.value })}>
                <option value="meal">Meal (Lunch/Dinner)</option>
                <option value="thali">Make My Thali</option>
                <option value="antykitch">Antykitch</option>
              </select>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
              <input type="checkbox" checked={Boolean(homeDraft.instant_delivery_enabled)} onChange={e => setHomeDraft({ ...homeDraft, instant_delivery_enabled: e.target.checked })} />
              Instant Delivery Enabled
            </label>
            <button type="submit" style={btnPrimary}>💾 Save Home Control</button>
          </form>
        )}

        {/* 4. ORDERS */}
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
                      border: '1px solid #cbd5e1',
                      background: orderFilter === st ? '#4f46e5' : '#fff',
                      color: orderFilter === st ? '#fff' : '#0f172a',
                      cursor: 'pointer',
                      fontSize: 12,
                      fontWeight: 600,
                    }}>
                    {st}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'grid', gap: 12 }}>
              {filteredOrders.map(order => (
                <div key={order._id} style={{ padding: 14, borderRadius: 12, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <strong>#{order._id} · {order.user_name || 'Customer'} · ₹{order.total_amount}</strong>
                    <span style={{ textTransform: 'uppercase', fontSize: 12, fontWeight: 700, color: '#ea580c' }}>{order.status}</span>
                  </div>
                  <div style={{ fontSize: 13, color: '#334155', margin: '6px 0' }}>
                    {(order.order_items || []).map((i: any) => `${i.name} × ${i.quantity}`).join(', ')}
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b', marginBottom: 10 }}>
                    📍 {order.delivery_address || 'No address'} · {order.meal_type}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {(['preparing', 'on-the-way', 'delivered', 'cancelled'] as const).map(st => (
                      <button
                        key={st}
                        onClick={() => updateOrderStatus(order._id, st)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 8,
                          border: '1px solid #cbd5e1',
                          background: order.status === st ? '#4f46e5' : '#fff',
                          color: order.status === st ? '#fff' : '#0f172a',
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

        {/* 5. FOOD ITEMS */}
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
                <input style={inputStyle} placeholder="Cuisine" value={itemCuisine} onChange={e => setItemCuisine(e.target.value)} />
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
                <input style={inputStyle} placeholder="Image URL" value={itemImageUrl} onChange={e => setItemImageUrl(e.target.value)} />
                <input type="file" accept="image/*" onChange={e => e.target.files?.[0] && uploadFoodImage(e.target.files[0])} />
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
                  <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: 12, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                    <div>
                      <strong>{item.name}</strong> · ₹{item.price} · <span style={{ fontSize: 12, color: '#64748b' }}>{item.meal_type} · {item.cuisine_type}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => startEditFood(item)} style={{ ...btnPrimary, padding: '6px 12px', background: '#0284c7' }}>Edit</button>
                      <button onClick={() => quickToggle('food_item', item._id)} style={{ ...btnPrimary, padding: '6px 12px', background: item.is_available !== false ? '#16a34a' : '#64748b' }}>
                        {item.is_available !== false ? 'Available' : 'Unavailable'}
                      </button>
                      <button onClick={() => deleteFoodItem(item._id)} style={{ ...btnPrimary, padding: '6px 12px', background: '#dc2626' }}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 6. THALI COMPONENTS */}
        {tab === 'thali' && (
          <div style={{ display: 'grid', gap: 16 }}>
            <form onSubmit={saveThaliComponent} style={cardStyle}>
              <h2 style={{ marginTop: 0 }}>{editingCompId ? 'Edit Thali Component' : 'Add Thali Component'}</h2>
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
              <button type="submit" style={{ ...btnPrimary, marginTop: 12 }}>{editingCompId ? '💾 Update' : '+ Add Component'}</button>
            </form>

            <div style={cardStyle}>
              <h2 style={{ marginTop: 0 }}>Thali Components ({snapshot?.thali_components?.length || 0})</h2>
              <div style={{ display: 'grid', gap: 10 }}>
                {(snapshot?.thali_components || []).map(c => (
                  <div key={c._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: 12, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                    <div><strong>{c.name}</strong> · ₹{c.base_price} · <span style={{ fontSize: 12, color: '#64748b' }}>{c.category}</span></div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => startEditComp(c)} style={{ ...btnPrimary, padding: '6px 12px', background: '#0284c7' }}>Edit</button>
                      <button onClick={() => deleteThaliComponent(c._id)} style={{ ...btnPrimary, padding: '6px 12px', background: '#dc2626' }}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 7. USERS */}
        {tab === 'users' && (
          <div style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>Users ({snapshot?.users?.length || 0})</h2>
            <div style={{ display: 'grid', gap: 10 }}>
              {(snapshot?.users || []).map(u => (
                <div key={u._id} style={{ padding: 14, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <strong>{u.name}</strong>
                    <span style={{ fontSize: 13, color: '#ea580c', fontWeight: 700 }}>Orders: {u.total_orders ?? 0} · Spent: ₹{u.total_spent ?? 0}</span>
                  </div>
                  <div style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>{u.email || '—'} · {u.phone || '—'}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 8. OFFERS */}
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
                  <div key={offer._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: 12, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                    <div><strong>{offer.code}</strong> — {offer.title}</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => quickToggle('offer', offer._id)} style={{ ...btnPrimary, padding: '6px 12px', background: offer.is_active !== false ? '#16a34a' : '#64748b' }}>
                        {offer.is_active !== false ? 'Active' : 'Paused'}
                      </button>
                      <button onClick={() => deleteOffer(offer._id)} style={{ ...btnPrimary, padding: '6px 12px', background: '#dc2626' }}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
