export type MealType = 'lunch' | 'dinner';
export type ThemeMode = 'orange' | 'dark';
export type AppTab = 'home' | 'lunch' | 'dinner' | 'orders' | 'profile';
export type SubScreen =
  | 'none'
  | 'cart'
  | 'editProfile'
  | 'preferences'
  | 'addresses'
  | 'payments';

export interface FoodItem {
  _id: string;
  name: string;
  description: string;
  size: string;
  price: number;
  meal_type: MealType;
  cuisine_type: string;
  is_veg: boolean;
  image_url?: string;
  is_available?: boolean;
}

export interface ThaliComponent {
  _id: string;
  name: string;
  description: string;
  base_price: number;
  category: string;
  is_customizable_quantity: boolean;
  quantity_unit: 'gm' | 'pics' | string | null;
  default_quantity: number;
  image_url?: string;
  is_veg: boolean;
  is_available?: boolean;
}

export interface ThaliSelectedEntry {
  component: ThaliComponent;
  quantity: number;
  price: number;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  type?: 'standard' | 'custom_thali';
  thaliSummary?: string;
  items?: Record<string, ThaliSelectedEntry>;
}

export interface OrderItem {
  name: string;
  price: number;
  quantity: number;
}

export type OrderStatus = 'preparing' | 'on-the-way' | 'delivered';

export interface Order {
  _id: string;
  user_id?: string;
  user_name?: string;
  order_items: OrderItem[];
  total_amount: number;
  status: OrderStatus;
  meal_type: MealType;
  delivery_type?: 'regular' | 'instant';
  delivery_address?: string;
  thali_name?: string;
  created_at: string;
  estimated_delivery: string;
}

export interface AddressItem {
  type: 'home' | 'work' | 'other' | string;
  address: string;
  is_default: boolean;
}

export interface UserPreferences {
  veg: boolean;
  favorite_cuisines: string[];
  allergies: string[];
}

export interface UserProfile {
  _id: string;
  name: string;
  email: string;
  phone: string;
  preferences: UserPreferences;
  addresses: AddressItem[];
  created_at: string;
  total_orders: number;
  total_spent: number;
}

export interface OfferItem {
  _id: string;
  title: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  max_discount: number;
  is_active: boolean;
  show_on_home?: boolean;
}

export interface HomeBannerConfig {
  pill: string;
  title: string;
  subtitle: string;
  hours: string;
  cta_text: string;
}

export interface HomeAnnouncement {
  id: string;
  icon: string;
  text: string;
  is_active: boolean;
}

export interface HomeThemeColors {
  popsheet_bg: string;
  popsheet_text: string;
  primary: string;
  secondary: string;
  banner_bg: string;
  gradient_start: string;
  gradient_mid: string;
  gradient_end: string;
  card_bg: string;
  nav_bg: string;
}

export interface HomeScreenConfig {
  meal_mode_override: 'auto' | 'lunch' | 'dinner';
  default_home_mode: 'meal' | 'thali' | 'antykitch';
  instant_delivery_enabled: boolean;
  offers_section_title?: string;
  sections: {
    show_header?: boolean;
    show_banner: boolean;
    show_announcements: boolean;
    show_search: boolean;
    show_filters: boolean;
    show_all_filter?: boolean;
    show_veg_filter?: boolean;
    show_non_veg_filter?: boolean;
    show_under150_filter?: boolean;
    show_mode_switch: boolean;
    show_offers_strip: boolean;
    show_thali_cta: boolean;
    show_menu_grid?: boolean;
  };
  enabled_modes: {
    thali: boolean;
    meal: boolean;
    antykitch: boolean;
  };
  mode_labels?: {
    thali: string;
    meal_lunch: string;
    meal_dinner: string;
    antykitch: string;
  };
  theme_colors?: {
    lunch: HomeThemeColors;
    dinner: HomeThemeColors;
  };
  visible_categories: string[];
  banners: {
    lunch: HomeBannerConfig;
    dinner: HomeBannerConfig;
  };
  announcements: HomeAnnouncement[];
}

export interface PaymentMethodItem {
  id: string;
  type: 'card' | 'upi' | 'netbanking';
  title: string;
  subtitle: string;
  meta: string;
}
