import { ImageSourcePropType } from 'react-native';
import {
  FoodItem,
  OfferItem,
  Order,
  PaymentMethodItem,
  ThaliComponent,
  UserProfile,
} from '../types';

export const LOCAL_FOOD_IMAGES = {
  alooBhujia: require('../assets/images/aloo_bhujia.jpg') as ImageSourcePropType,
  daal: require('../assets/images/daal.jpg') as ImageSourcePropType,
  papad: require('../assets/images/papad.jpg') as ImageSourcePropType,
  rice: require('../assets/images/rice.jpg') as ImageSourcePropType,
  roti: require('../assets/images/roti.jpg') as ImageSourcePropType,
  salad: require('../assets/images/salad.jpg') as ImageSourcePropType,
};

export function getFoodImageSource(
  name: string,
  imageUrl?: string,
  apiBaseUrl?: string,
): ImageSourcePropType {
  if (
    imageUrl &&
    /\.(jpg|jpeg|png|webp)$/i.test(imageUrl) &&
    apiBaseUrl
  ) {
    const uri = imageUrl.startsWith('http')
      ? imageUrl
      : `${apiBaseUrl.replace(/\/$/, '')}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
    return { uri };
  }

  const lower = name.toLowerCase();
  if (lower.includes('aloo') || lower.includes('sabji') || lower.includes('paneer') || lower.includes('chicken') || lower.includes('thali')) {
    return LOCAL_FOOD_IMAGES.alooBhujia;
  }
  if (lower.includes('daal') || lower.includes('dal') || lower.includes('rajma') || lower.includes('sambar')) {
    return LOCAL_FOOD_IMAGES.daal;
  }
  if (lower.includes('rice') || lower.includes('biryani') || lower.includes('chawal')) {
    return LOCAL_FOOD_IMAGES.rice;
  }
  if (lower.includes('roti')) {
    return LOCAL_FOOD_IMAGES.roti;
  }
  if (lower.includes('salad')) {
    return LOCAL_FOOD_IMAGES.salad;
  }
  if (lower.includes('papad')) {
    return LOCAL_FOOD_IMAGES.papad;
  }
  return LOCAL_FOOD_IMAGES.alooBhujia;
}

export const FALLBACK_FOOD_ITEMS: FoodItem[] = [
  {
    _id: 'lunch_1',
    name: 'Daal Kadhi',
    description: 'Best daal on platform',
    size: '300 grams',
    price: 120,
    meal_type: 'lunch',
    cuisine_type: 'punjabi',
    is_veg: true,
    is_available: true,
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
    is_available: true,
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
    is_available: true,
  },
  {
    _id: 'lunch_4',
    name: 'Sambar Rice',
    description: 'Traditional South Indian sambar with rice',
    size: '350 grams',
    price: 100,
    meal_type: 'lunch',
    cuisine_type: 'south-indian',
    is_veg: true,
    is_available: true,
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
    is_available: true,
  },
  {
    _id: 'dinner_1',
    name: 'Butter Chicken',
    description: 'Creamy tomato-based chicken curry',
    size: '400 grams',
    price: 280,
    meal_type: 'dinner',
    cuisine_type: 'punjabi',
    is_veg: false,
    is_available: true,
  },
  {
    _id: 'dinner_2',
    name: 'Paneer Tikka Masala',
    description: 'Grilled paneer in rich tomato gravy',
    size: '350 grams',
    price: 200,
    meal_type: 'dinner',
    cuisine_type: 'punjabi',
    is_veg: true,
    is_available: true,
  },
  {
    _id: 'dinner_3',
    name: 'Hyderabadi Biryani',
    description: 'Aromatic basmati rice with marinated meat',
    size: '500 grams',
    price: 320,
    meal_type: 'dinner',
    cuisine_type: 'south-indian',
    is_veg: false,
    is_available: true,
  },
  {
    _id: 'dinner_4',
    name: 'Dal Makhani',
    description: 'Rich black lentils cooked with butter and cream',
    size: '300 grams',
    price: 180,
    meal_type: 'dinner',
    cuisine_type: 'punjabi',
    is_veg: true,
    is_available: true,
  },
  {
    _id: 'dinner_5',
    name: 'Tandoori Chicken',
    description: 'Marinated chicken cooked in tandoor',
    size: '400 grams',
    price: 300,
    meal_type: 'dinner',
    cuisine_type: 'punjabi',
    is_veg: false,
    is_available: true,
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
    is_available: true,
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
    is_available: true,
  },
  {
    _id: 'antykitch_3',
    name: 'Aunty Special Sattu Paratha Combo',
    description: '2 stuffed sattu parathas served with homemade achar, curd &aloo sabji',
    size: '2 parathas',
    price: 125,
    meal_type: 'dinner',
    cuisine_type: 'bihari',
    is_veg: true,
    is_available: true,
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
    is_available: true,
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
    is_available: true,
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
    is_available: true,
  },
  {
    _id: 'thali_combo_3',
    name: 'Desi Chicken Thali',
    description: 'Homestyle Chicken Curry, Steamed Rice, 4 Roti, Salad & Papad',
    size: 'Full Thali',
    price: 229,
    meal_type: 'dinner',
    cuisine_type: 'thali',
    is_veg: false,
    is_available: true,
  },
];

export const FALLBACK_THALI_COMPONENTS: ThaliComponent[] = [
  {
    _id: 'thali_sabji_1',
    name: 'Aloo Bhujiya Sabji',
    description: 'Classic potato stir-fry with spices',
    base_price: 30,
    category: 'Sabji',
    is_customizable_quantity: false,
    quantity_unit: null,
    default_quantity: 1,
    is_veg: true,
    is_available: true,
  },
  {
    _id: 'thali_rice_1',
    name: 'Plain Rice',
    description: 'Steamed white basmati rice',
    base_price: 20,
    category: 'Rice',
    is_customizable_quantity: true,
    quantity_unit: 'gm',
    default_quantity: 100,
    is_veg: true,
    is_available: true,
  },
  {
    _id: 'thali_roti_1',
    name: 'Wheat Roti',
    description: 'Soft whole wheat flatbread',
    base_price: 5,
    category: 'Roti',
    is_customizable_quantity: true,
    quantity_unit: 'pics',
    default_quantity: 1,
    is_veg: true,
    is_available: true,
  },
  {
    _id: 'thali_daal_1',
    name: 'Daal Fry',
    description: 'Lentil curry tempered with spices',
    base_price: 10,
    category: 'Daal',
    is_customizable_quantity: false,
    quantity_unit: null,
    default_quantity: 1,
    is_veg: true,
    is_available: true,
  },
  {
    _id: 'thali_salad_1',
    name: 'Mixed Salad',
    description: 'Fresh cut vegetables with dressing',
    base_price: 10,
    category: 'Salad',
    is_customizable_quantity: false,
    quantity_unit: null,
    default_quantity: 1,
    is_veg: true,
    is_available: true,
  },
  {
    _id: 'thali_papad_1',
    name: 'Roasted Papad',
    description: 'Crispy lentil wafer',
    base_price: 5,
    category: 'Side',
    is_customizable_quantity: false,
    quantity_unit: null,
    default_quantity: 1,
    is_veg: true,
    is_available: true,
  },
];

export const FALLBACK_ORDERS: Order[] = [
  {
    _id: 'order_1',
    user_id: 'user123',
    user_name: 'John Doe',
    order_items: [
      { name: 'Daal Kadhi', price: 120, quantity: 1 },
      { name: 'Rajma Chawal', price: 150, quantity: 1 },
    ],
    total_amount: 270,
    status: 'delivered',
    meal_type: 'lunch',
    delivery_address: '123 Main Street, City, State',
    created_at: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    estimated_delivery: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  },
  {
    _id: 'order_2',
    user_id: 'user123',
    user_name: 'John Doe',
    order_items: [
      { name: 'Butter Chicken', price: 280, quantity: 1 },
      { name: 'Dal Makhani', price: 180, quantity: 1 },
    ],
    total_amount: 460,
    status: 'on-the-way',
    meal_type: 'dinner',
    delivery_address: '123 Main Street, City, State',
    created_at: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
    estimated_delivery: new Date(Date.now() + 25 * 60 * 1000).toISOString(),
  },
];

export const FALLBACK_USER: UserProfile = {
  _id: 'user123',
  name: 'John Doe',
  email: 'john@example.com',
  phone: '+91 9876543210',
  preferences: {
    veg: true,
    favorite_cuisines: ['punjabi', 'south-indian'],
    allergies: [],
  },
  addresses: [
    {
      type: 'home',
      address: '123 Main Street, City, State',
      is_default: true,
    },
  ],
  created_at: new Date().toISOString(),
  total_orders: 2,
  total_spent: 730,
};

export const FALLBACK_OFFERS: OfferItem[] = [
  {
    _id: 'offer_1',
    title: '20% OFF First Order',
    code: 'WELCOME20',
    discount_type: 'percentage',
    discount_value: 20,
    min_order_amount: 0,
    max_discount: 100,
    is_active: true,
  },
  {
    _id: 'offer_2',
    title: 'Free Delivery',
    code: 'FREEDEL',
    discount_type: 'fixed',
    discount_value: 50,
    min_order_amount: 299,
    max_discount: 50,
    is_active: true,
  },
];

export const DEFAULT_PAYMENT_METHODS: PaymentMethodItem[] = [
  {
    id: 'pm_1',
    type: 'card',
    title: 'Visa Card',
    subtitle: '**** **** **** 1234',
    meta: 'Expires 12/25',
  },
  {
    id: 'pm_2',
    type: 'card',
    title: 'Mastercard',
    subtitle: '**** **** **** 5678',
    meta: 'Expires 08/26',
  },
  {
    id: 'pm_3',
    type: 'upi',
    title: 'UPI',
    subtitle: 'john@paytm',
    meta: 'Active',
  },
];

export const ANNOUNCEMENTS = [
  {
    icon: '🍽️',
    text: 'Lunch Delivery: 12:00 PM - 2:00 PM | Dinner Delivery: 8:00 PM - 10:00 PM',
  },
  {
    icon: '⚡',
    text: 'Instant Delivery Available - Get your food in 30 minutes!',
  },
  {
    icon: '🎉',
    text: 'New User? Get 20% off on your first order with code WELCOME20',
  },
];
