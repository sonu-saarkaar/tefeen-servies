export type MealType = 'lunch' | 'dinner';
export type HomeMode = 'thali' | 'meal' | 'antykitch';
export type PageTab = 'home' | 'orders' | 'profile';
export type SubScreen = 'none' | 'cart' | 'addresses' | 'editProfile' | 'preferences';

export interface FoodItem {
  _id: string;
  name: string;
  description: string;
  size: string;
  price: number;
  meal_type: MealType;
  cuisine_type: string;
  is_veg: boolean;
  show_make_thali?: boolean;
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
  is_veg: boolean;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  type?: 'standard' | 'custom_thali';
  thaliSummary?: string;
}

export interface OrderItem {
  name: string;
  price: number;
  quantity: number;
}

export interface OrderRecord {
  _id: string;
  user_name?: string;
  order_items: OrderItem[];
  total_amount: number;
  status: 'preparing' | 'on-the-way' | 'delivered';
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

export interface UserProfile {
  _id: string;
  name: string;
  email: string;
  phone: string;
  addresses: AddressItem[];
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
  is_active?: boolean;
  show_on_home?: boolean;
}

export const FALLBACK_FOODS: FoodItem[] = [
  {
    _id: 'lunch_1',
    name: 'Daal Kadhi',
    description: 'Best daal on platform',
    size: '300 grams',
    price: 120,
    meal_type: 'lunch',
    cuisine_type: 'punjabi',
    is_veg: true,
  },
  {
    _id: 'lunch_2',
    name: 'Rajma Chawal',
    description: 'Authentic Punjabi rajma with basmati rice',
    size: '400 grams',
    price: 150,
    meal_type: 'lunch',
    cuisine_type: 'punjabi',
    is_veg: true,
  },
  {
    _id: 'lunch_3',
    name: 'Chicken Biryani',
    description: 'Fragrant basmati rice with tender chicken',
    size: '500 grams',
    price: 200,
    meal_type: 'lunch',
    cuisine_type: 'north-indian',
    is_veg: false,
  },
  {
    _id: 'lunch_4',
    name: 'Sambar Rice',
    description: 'Traditional South Indian sambar with rice',
    size: '350 grams',
    price: 130,
    meal_type: 'lunch',
    cuisine_type: 'south-indian',
    is_veg: true,
  },
  {
    _id: 'lunch_5',
    name: 'Gujarati Thali',
    description: 'Complete Gujarati meal with roti, dal, sabzi',
    size: '600 grams',
    price: 180,
    meal_type: 'lunch',
    cuisine_type: 'gujarati',
    is_veg: true,
  },
  {
    _id: 'dinner_1',
    name: 'Butter Chicken',
    description: 'Creamy tomato-based chicken curry with naan',
    size: '400 grams',
    price: 280,
    meal_type: 'dinner',
    cuisine_type: 'punjabi',
    is_veg: false,
  },
  {
    _id: 'dinner_2',
    name: 'Dal Makhani',
    description: 'Rich slow-cooked black lentils with butter',
    size: '350 grams',
    price: 180,
    meal_type: 'dinner',
    cuisine_type: 'punjabi',
    is_veg: true,
  },
];

export const ANTYKITCH_ITEMS: FoodItem[] = [
  {
    _id: 'antykitch_1',
    name: 'Ghar Ki Dal-Bhaat-Bhujiya',
    description: 'Aunty special homestyle yellow daal, steamed rice & crispy aloo bhujiya',
    size: '450 grams',
    price: 110,
    meal_type: 'lunch',
    cuisine_type: 'bihari',
    is_veg: true,
  },
  {
    _id: 'antykitch_2',
    name: 'Desi Litti Chokha (4 Pcs)',
    description: 'Traditional Bihari roasted sattu litti with smoky baingan-aloo chokha & ghee',
    size: '4 pieces',
    price: 130,
    meal_type: 'lunch',
    cuisine_type: 'bihari',
    is_veg: true,
  },
  {
    _id: 'antykitch_3',
    name: 'Aunty Special Sattu Paratha Combo',
    description: '2 stuffed sattu parathas served with homemade achar, curd & aloo sabji',
    size: '2 parathas',
    price: 125,
    meal_type: 'dinner',
    cuisine_type: 'bihari',
    is_veg: true,
  },
  {
    _id: 'antykitch_4',
    name: 'Homestyle Chicken Curry & Roti',
    description: 'Slow-cooked ghar ka chicken curry with 4 soft tawa rotis',
    size: '450 grams',
    price: 195,
    meal_type: 'dinner',
    cuisine_type: 'north-indian',
    is_veg: false,
  },
];

export const THALI_COMBO_ITEMS: FoodItem[] = [
  {
    _id: 'thali_combo_1',
    name: 'Special Bihari Veg Thali',
    description: 'Dal, Jeera Rice, 4 Tawa Roti, Aloo Bhujiya, Papad & Fresh Salad',
    size: 'Full Thali',
    price: 149,
    meal_type: 'lunch',
    cuisine_type: 'thali',
    is_veg: true,
  },
  {
    _id: 'thali_combo_2',
    name: 'Royal Paneer Deluxe Thali',
    description: 'Paneer Butter Masala, Dal Makhani, Rice, 4 Roti, Salad & Sweet',
    size: 'Full Thali',
    price: 199,
    meal_type: 'dinner',
    cuisine_type: 'thali',
    is_veg: true,
  },
];

export const FALLBACK_THALI_COMPONENTS: ThaliComponent[] = [
  {
    _id: 'thali_sabji_1',
    name: 'Aloo Bhujiya Sabji',
    description: 'Classic potato stir-fry with spices',
    base_price: 30,
    category: 'sabji',
    is_customizable_quantity: false,
    quantity_unit: null,
    default_quantity: 1,
    is_veg: true,
  },
  {
    _id: 'thali_rice_1',
    name: 'Plain Rice',
    description: 'Steamed white basmati rice',
    base_price: 20,
    category: 'rice',
    is_customizable_quantity: true,
    quantity_unit: 'gm',
    default_quantity: 150,
    is_veg: true,
  },
  {
    _id: 'thali_roti_1',
    name: 'Wheat Roti',
    description: 'Soft whole wheat flatbread',
    base_price: 5,
    category: 'roti',
    is_customizable_quantity: true,
    quantity_unit: 'pics',
    default_quantity: 4,
    is_veg: true,
  },
  {
    _id: 'thali_daal_1',
    name: 'Daal Fry',
    description: 'Lentil curry tempered with spices',
    base_price: 25,
    category: 'daal',
    is_customizable_quantity: false,
    quantity_unit: null,
    default_quantity: 1,
    is_veg: true,
  },
  {
    _id: 'thali_salad_1',
    name: 'Fresh Salad',
    description: 'Cucumber, tomato & onion',
    base_price: 15,
    category: 'salad',
    is_customizable_quantity: false,
    quantity_unit: null,
    default_quantity: 1,
    is_veg: true,
  },
  {
    _id: 'thali_papad_1',
    name: 'Roasted Papad',
    description: 'Crispy urad dal papad',
    base_price: 10,
    category: 'papad',
    is_customizable_quantity: false,
    quantity_unit: null,
    default_quantity: 1,
    is_veg: true,
  },
];

export const FALLBACK_OFFERS: OfferItem[] = [
  {
    _id: 'offer_1',
    title: '20% OFF First Order',
    code: 'WELCOME20',
    discount_type: 'percentage',
    discount_value: 20,
    min_order_amount: 0,
    max_discount: 100,
  },
  {
    _id: 'offer_2',
    title: 'Free Delivery',
    code: 'FREEDEL',
    discount_type: 'fixed',
    discount_value: 50,
    min_order_amount: 299,
    max_discount: 50,
  },
];

export const FALLBACK_USER: UserProfile = {
  _id: 'user_1',
  name: 'Asif Aslam',
  email: 'Asif@gmail.com',
  phone: '9708299494',
  addresses: [
    {
      type: 'home',
      address: '123 Main Street, Patna, Bihar',
      is_default: true,
    },
  ],
  total_orders: 2,
  total_spent: 730,
};

export const FALLBACK_ORDERS: OrderRecord[] = [
  {
    _id: 'order_2',
    user_name: 'Asif Aslam',
    order_items: [
      { name: 'Butter Chicken', price: 280, quantity: 1 },
      { name: 'Dal Makhani', price: 180, quantity: 1 },
    ],
    total_amount: 460,
    status: 'on-the-way',
    meal_type: 'dinner',
    delivery_address: '123 Main Street, Patna, Bihar',
    created_at: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    estimated_delivery: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
  },
  {
    _id: 'order_1',
    user_name: 'Asif Aslam',
    order_items: [
      { name: 'Daal Kadhi', price: 120, quantity: 1 },
      { name: 'Rajma Chawal', price: 150, quantity: 1 },
    ],
    total_amount: 270,
    status: 'delivered',
    meal_type: 'lunch',
    delivery_address: '123 Main Street, Patna, Bihar',
    created_at: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
    estimated_delivery: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
  },
];

export function getFoodEmoji(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('biryani') || n.includes('chawal') || n.includes('rice')) return '🍚';
  if (n.includes('roti') || n.includes('paratha')) return '🫓';
  if (n.includes('chicken')) return '🍗';
  if (n.includes('salad')) return '🥗';
  if (n.includes('papad')) return '🍘';
  if (n.includes('thali')) return '🍽️';
  return '🍲';
}

export function getFoodImageUrl(name: string, imageUrl?: string): string {
  if (imageUrl && /\.(jpg|jpeg|png|webp)$/i.test(imageUrl)) {
    return imageUrl.startsWith('http')
      ? imageUrl
      : imageUrl.startsWith('/')
      ? imageUrl
      : `/${imageUrl}`;
  }
  const lower = name.toLowerCase();
  if (
    lower.includes('aloo') ||
    lower.includes('sabji') ||
    lower.includes('paneer') ||
    lower.includes('chicken') ||
    lower.includes('thali') ||
    lower.includes('litti')
  ) {
    return '/images/aloo_bhujia.jpg';
  }
  if (
    lower.includes('daal') ||
    lower.includes('dal') ||
    lower.includes('rajma') ||
    lower.includes('sambar')
  ) {
    return '/images/daal.jpg';
  }
  if (lower.includes('rice') || lower.includes('biryani') || lower.includes('chawal')) {
    return '/images/rice.jpg';
  }
  if (lower.includes('roti') || lower.includes('paratha')) {
    return '/images/roti.jpg';
  }
  if (lower.includes('salad')) {
    return '/images/salad.jpg';
  }
  if (lower.includes('papad')) {
    return '/images/papad.jpg';
  }
  return '/images/aloo_bhujia.jpg';
}
