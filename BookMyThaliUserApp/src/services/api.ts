import {
  FoodItem,
  HomeScreenConfig,
  MealType,
  OfferItem,
  Order,
  OrderItem,
  ThaliComponent,
  UserPreferences,
  UserProfile,
} from '../types';

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 3500,
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(id);
  }
}

function base(apiUrl: string): string {
  return apiUrl.replace(/\/$/, '');
}

export const MakeMyThaliApi = {
  async fetchMenu(
    apiUrl: string,
    mealType?: MealType | 'all',
  ): Promise<{
    items: FoodItem[];
    offers: OfferItem[];
    meal_type: MealType;
    auto_meal_type?: MealType;
    home_config?: HomeScreenConfig;
  }> {
    const query = mealType ? `?meal_type=${encodeURIComponent(mealType)}` : '';
    const res = await fetchWithTimeout(`${base(apiUrl)}/api/menu${query}`);
    if (!res.ok) throw new Error(`Menu HTTP ${res.status}`);
    const data = await res.json();
    return {
      items: data.items || [],
      offers: data.offers || [],
      meal_type: data.meal_type || 'lunch',
      auto_meal_type: data.auto_meal_type,
      home_config: data.home_config,
    };
  },

  async searchFood(
    apiUrl: string,
    params: { q?: string; meal_type?: string; veg?: string },
  ): Promise<FoodItem[]> {
    const qs = new URLSearchParams();
    if (params.q) qs.append('q', params.q);
    if (params.meal_type) qs.append('meal_type', params.meal_type);
    if (params.veg) qs.append('veg', params.veg);
    const res = await fetchWithTimeout(`${base(apiUrl)}/search?${qs.toString()}`);
    if (!res.ok) throw new Error(`Search HTTP ${res.status}`);
    return await res.json();
  },

  async fetchThaliComponents(apiUrl: string): Promise<ThaliComponent[]> {
    const res = await fetchWithTimeout(`${base(apiUrl)}/api/thali-components`);
    if (!res.ok) throw new Error(`Thali components HTTP ${res.status}`);
    return await res.json();
  },

  async fetchOrders(apiUrl: string, mealType?: MealType): Promise<Order[]> {
    const query = mealType ? `?meal_type=${encodeURIComponent(mealType)}` : '';
    const res = await fetchWithTimeout(`${base(apiUrl)}/api/orders${query}`);
    if (!res.ok) throw new Error(`Orders HTTP ${res.status}`);
    const data = await res.json();
    return data.orders || [];
  },

  async placeOrder(
    apiUrl: string,
    payload: {
      items: OrderItem[];
      total_amount: number;
      meal_type: MealType;
      delivery_type: 'regular' | 'instant';
      promo_code?: string;
      promo_discount?: number;
      delivery_address?: string;
      payment_method?: string;
      payment_status?: string;
    },
  ): Promise<{ success: boolean; order_id: string; order?: Order }> {
    const res = await fetchWithTimeout(`${base(apiUrl)}/api/place_order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Place order HTTP ${res.status}`);
    return await res.json();
  },

  async makeThaliOrder(
    apiUrl: string,
    payload: {
      items: OrderItem[];
      meal_type: MealType;
      thali_name: string;
      delivery_address?: string;
    },
  ): Promise<{
    success: boolean;
    order_id: string;
    total_amount: number;
    order?: Order;
  }> {
    const res = await fetchWithTimeout(`${base(apiUrl)}/api/make_thali`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Make thali HTTP ${res.status}`);
    return await res.json();
  },

  async validateOffer(
    apiUrl: string,
    payload: { code: string; subtotal: number; delivery_type: 'regular' | 'instant' },
  ): Promise<{
    valid: boolean;
    code?: string;
    discount: number;
    free_delivery: boolean;
    message: string;
  }> {
    const res = await fetchWithTimeout(`${base(apiUrl)}/api/offers/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Offer HTTP ${res.status}`);
    return await res.json();
  },

  async fetchProfile(apiUrl: string): Promise<UserProfile> {
    const res = await fetchWithTimeout(`${base(apiUrl)}/api/profile`);
    if (!res.ok) throw new Error(`Profile HTTP ${res.status}`);
    const data = await res.json();
    return data.user;
  },

  async updateProfile(
    apiUrl: string,
    payload: { name: string; email: string; phone: string },
  ): Promise<UserProfile> {
    const res = await fetchWithTimeout(`${base(apiUrl)}/api/profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Update profile HTTP ${res.status}`);
    const data = await res.json();
    return data.user;
  },

  async updatePreferences(
    apiUrl: string,
    payload: UserPreferences,
  ): Promise<UserProfile> {
    const res = await fetchWithTimeout(`${base(apiUrl)}/api/profile/preferences`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Update preferences HTTP ${res.status}`);
    const data = await res.json();
    return data.user;
  },

  async addAddress(
    apiUrl: string,
    payload: { type: string; address: string; is_default: boolean },
  ): Promise<UserProfile> {
    const res = await fetchWithTimeout(`${base(apiUrl)}/api/profile/addresses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Add address HTTP ${res.status}`);
    const data = await res.json();
    return data.user;
  },

  async deleteAddress(apiUrl: string, index: number): Promise<UserProfile> {
    const res = await fetchWithTimeout(
      `${base(apiUrl)}/api/profile/addresses/${index}`,
      { method: 'DELETE' },
    );
    if (!res.ok) throw new Error(`Delete address HTTP ${res.status}`);
    const data = await res.json();
    return data.user;
  },

  async setDefaultAddress(apiUrl: string, index: number): Promise<UserProfile> {
    const res = await fetchWithTimeout(
      `${base(apiUrl)}/api/profile/addresses/${index}/default`,
      { method: 'POST' },
    );
    if (!res.ok) throw new Error(`Default address HTTP ${res.status}`);
    const data = await res.json();
    return data.user;
  },

  async createCashfreeOrder(
    apiUrl: string,
    payload: {
      items: OrderItem[];
      total_amount: number;
      meal_type: MealType;
      delivery_type: 'regular' | 'instant';
      promo_code?: string;
      promo_discount?: number;
      delivery_address?: string;
      customer_name?: string;
      customer_email?: string;
      customer_phone?: string;
    },
  ): Promise<{
    success: boolean;
    order_id: string;
    cf_order_id: string;
    payment_session_id: string;
    checkout_url: string;
    cashfree_env: 'sandbox' | 'production';
    message?: string;
  }> {
    const res = await fetchWithTimeout(
      `${base(apiUrl)}/api/payment/create-order`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      12000,
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.message || `Cashfree order HTTP ${res.status}`);
    }
    return data;
  },

  async getPaymentStatus(
    apiUrl: string,
    orderId: string,
  ): Promise<{
    success: boolean;
    order_id: string;
    payment_status: 'PENDING' | 'PAID' | 'FAILED';
    order_status: string;
    order?: Order;
    warning?: string;
  }> {
    const res = await fetchWithTimeout(
      `${base(apiUrl)}/api/payment/status/${encodeURIComponent(orderId)}`,
      {},
      10000,
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.message || `Payment status HTTP ${res.status}`);
    }
    return data;
  },
};
