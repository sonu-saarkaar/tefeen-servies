import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  BackHandler,
  Linking,
  LogBox,
  Modal,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CurvedBottomNav } from './src/components/CurvedBottomNav';
import { HeaderBar } from './src/components/HeaderBar';
import { InboxModal } from './src/components/InboxModal';
import { LiveOrderFloatingBar } from './src/components/LiveOrderFloatingBar';
import { ThaliBuilderModal } from './src/components/ThaliBuilderModal';
import { ThemeBackground } from './src/components/ThemeBackground';
import {
  DEFAULT_PAYMENT_METHODS,
  FALLBACK_FOOD_ITEMS,
  FALLBACK_OFFERS,
  FALLBACK_ORDERS,
  FALLBACK_THALI_COMPONENTS,
  FALLBACK_USER,
} from './src/data/fallbackData';
import { ThaliNative } from './src/native/ThaliNative';
import { CartPaymentMethod, CartScreen } from './src/screens/CartScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { MakeMyThaliApi } from './src/services/api';
import {
  APP_ENV,
  getDefaultApiUrl,
  isLocalOrLanUrl,
  LOCAL_API_URL,
  PRODUCTION_API_URL,
} from './src/config/env';
import {
  getMsUntilNextMealSwitch,
  getThemeForMeal,
  getTimeBasedMealType,
} from './src/theme/themes';
import {
  AppTab,
  CartItem,
  FoodItem,
  HomeScreenConfig,
  MealType,
  OfferItem,
  Order,
  OrderItem,
  PaymentMethodItem,
  SubScreen,
  ThaliComponent,
  ThaliSelectedEntry,
  UserPreferences,
  UserProfile,
} from './src/types';

LogBox.ignoreLogs(['The app is running using the Legacy Architecture']);

const STORAGE_CART_KEY = 'bookmythali_cart';
const STORAGE_LOC_KEY = 'bookmythali_location';
const STORAGE_API_KEY = 'bookmythali_api_url';
const STORAGE_PAY_KEY = 'bookmythali_payment_methods';
const STORAGE_FAV_ORDERS_KEY = 'bookmythali_fav_orders';
const STORAGE_COMPLAINTS_KEY = 'bookmythali_order_complaints';

function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [subScreen, setSubScreen] = useState<SubScreen>('none');
  const [mealType, setMealType] = useState<MealType>(() => getTimeBasedMealType());
  const [apiUrl, setApiUrl] = useState(() => getDefaultApiUrl());
  const [isConnected, setIsConnected] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [thaliComponents, setThaliComponents] = useState<ThaliComponent[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [homeConfig, setHomeConfig] = useState<HomeScreenConfig | null>(null);
  const [user, setUser] = useState<UserProfile>(FALLBACK_USER);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [location, setLocation] = useState('Fetching location...');
  const [fetchingLocation, setFetchingLocation] = useState(true);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodItem[]>(
    DEFAULT_PAYMENT_METHODS,
  );
  const [favoriteOrderIds, setFavoriteOrderIds] = useState<string[]>([]);
  const [orderComplaints, setOrderComplaints] = useState<
    Record<string, { ticketId: string; reason: string }>
  >({});

  const [thaliModalVisible, setThaliModalVisible] = useState(false);
  const [thaliSabjiHint, setThaliSabjiHint] = useState<string | null>(null);
  const [thaliSabjiItem, setThaliSabjiItem] = useState<FoodItem | null>(null);
  const [inboxVisible, setInboxVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [statusBarHeightDp, setStatusBarHeightDp] = useState<number>(
    StatusBar.currentHeight ?? 32,
  );
  const [navBarHeightDp, setNavBarHeightDp] = useState<number>(20);
  const [navVisible, setNavVisible] = useState(true);
  const [homeSearchQuery, setHomeSearchQuery] = useState('');
  const [homeScrolledPastHero, setHomeScrolledPastHero] = useState(false);
  const [autoFocusHeaderSearch, setAutoFocusHeaderSearch] = useState(false);
  const [homeScrollCmd, setHomeScrollCmd] = useState<{
    y: number;
    seq: number;
  } | null>(null);
  const lastNavVisibleRef = useRef(true);
  const lastScrolledHeroRef = useRef(false);

  const theme = useMemo(() => {
    const base = getThemeForMeal(mealType);
    const custom = homeConfig?.theme_colors?.[mealType];
    if (!custom) return base;
    return {
      ...base,
      headerBg: custom.popsheet_bg || base.headerBg,
      primary: custom.primary || base.primary,
      secondary: custom.secondary || base.secondary,
      bannerBg: custom.banner_bg || base.bannerBg,
      gradientColors: [
        custom.gradient_start || base.gradientColors[0],
        custom.gradient_mid || base.gradientColors[1],
        custom.gradient_end || base.gradientColors[2],
      ] as [string, string, string],
      navBg: custom.nav_bg || base.navBg,
    };
  }, [mealType, homeConfig]);

  const [pendingPayment, setPendingPayment] = useState<{
    orderId: string;
    checkoutUrl: string;
    amount: number;
    checking: boolean;
    error?: string;
  } | null>(null);

  // Keep latest navigation state in a ref so the hardware BackHandler never
  // unsubscribes/re-subscribes across tab or subScreen transitions.
  const backStateRef = useRef({
    activeTab,
    subScreen,
    thaliModalVisible,
    inboxVisible,
    hasPendingPayment: pendingPayment !== null,
    homeScrolledPastHero,
    homeSearchQuery,
  });
  backStateRef.current = {
    activeTab,
    subScreen,
    thaliModalVisible,
    inboxVisible,
    hasPendingPayment: pendingPayment !== null,
    homeScrolledPastHero,
    homeSearchQuery,
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const s = backStateRef.current;
      if (s.hasPendingPayment) {
        setPendingPayment(null);
        return true;
      }
      if (s.thaliModalVisible) {
        setThaliModalVisible(false);
        return true;
      }
      if (s.inboxVisible) {
        setInboxVisible(false);
        return true;
      }
      if (s.subScreen === 'cart') {
        setSubScreen('none');
        setActiveTab('home');
        setNavVisible(true);
        return true;
      }
      if (s.subScreen !== 'none') {
        setSubScreen('none');
        setActiveTab('home');
        setNavVisible(true);
        return true;
      }
      if (s.activeTab !== 'home') {
        setActiveTab('home');
        setNavVisible(true);
        return true;
      }
      if (s.homeSearchQuery.length > 0) {
        setHomeSearchQuery('');
        return true;
      }
      if (s.homeScrolledPastHero) {
        setHomeScrolledPastHero(false);
        setAutoFocusHeaderSearch(false);
        setHomeScrollCmd(prev => ({ y: 0, seq: (prev?.seq ?? 0) + 1 }));
        setNavVisible(true);
        return true;
      }
      // Only exit the app when already at the top of the Home page
      return false;
    });
  return () => sub.remove();
  }, []);

  // Automatically switch Lunch (1 AM - 3 PM) / Dinner (3 PM - 1 AM) theme
  // using an exact boundary timer (no polling, no extra backend requests).
  useEffect(() => {
    let boundaryTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleNextBoundary = () => {
      if (boundaryTimer) {
        clearTimeout(boundaryTimer);
        boundaryTimer = null;
      }
      const override = homeConfig?.meal_mode_override;
      if (override === 'lunch' || override === 'dinner') {
        setMealType(override);
        return;
      }
      const nextMeal = getTimeBasedMealType();
      setMealType(prev => (prev === nextMeal ? prev : nextMeal));

      const delayMs = getMsUntilNextMealSwitch();
      boundaryTimer = setTimeout(() => {
        scheduleNextBoundary();
      }, delayMs);
    };

    scheduleNextBoundary();
    const appSub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        scheduleNextBoundary();
      }
    });
  return () => {
      if (boundaryTimer) clearTimeout(boundaryTimer);
      appSub.remove();
    };
  }, [homeConfig?.meal_mode_override]);

  const showBannerMessage = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg(prev => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const syncFromBackend = useCallback(async (targetUrl: string) => {
    const candidates = Array.from(
      new Set(
        APP_ENV === 'production'
          ? [targetUrl, PRODUCTION_API_URL]
          : [
              targetUrl,
              LOCAL_API_URL,
              'http://10.118.13.81:5050',
              'http://127.0.0.1:5000',
              'http://10.0.2.2:5000',
              'http://10.118.13.81:5000',
            ],
      ),
    );
    for (const url of candidates) {
      try {
        const [menuRes, componentsRes, ordersRes, profileRes] = await Promise.all([
          MakeMyThaliApi.fetchMenu(url, 'all'),
          MakeMyThaliApi.fetchThaliComponents(url),
          MakeMyThaliApi.fetchOrders(url),
          MakeMyThaliApi.fetchProfile(url),
        ]);
        if (url !== targetUrl) {
          setApiUrl(url);
        }
        setFoodItems(menuRes.items || []);
        setOffers(menuRes.offers || []);
        if (menuRes.home_config) {
          setHomeConfig(menuRes.home_config);
          if (
            menuRes.home_config.meal_mode_override === 'lunch' ||
            menuRes.home_config.meal_mode_override === 'dinner'
          ) {
            setMealType(menuRes.home_config.meal_mode_override);
          } else {
            setMealType(getTimeBasedMealType());
          }
        }
        setThaliComponents(componentsRes || []);
        setOrders(ordersRes || []);
        if (profileRes) setUser(profileRes);
        setIsConnected(true);
        return true;
      } catch {
        // try next candidate URL
      }
    }
    setIsConnected(false);
    setFoodItems([]);
    setOffers([]);
    setThaliComponents([]);
    setOrders([]);
    return false;
  }, []);

  const refreshLiveLocation = useCallback(async (fallbackSaved?: string | null) => {
    setFetchingLocation(true);
    const liveAddr = await ThaliNative.fetchUserLocation();
    if (liveAddr) {
      setLocation(liveAddr);
      await ThaliNative.saveStorageItem(STORAGE_LOC_KEY, liveAddr);
    } else if (fallbackSaved) {
      setLocation(fallbackSaved);
    } else {
      setLocation(prev =>
        prev === 'Fetching location...' ? '123 Main Street, City' : prev,
      );
    }
    setFetchingLocation(false);
  }, []);

  useEffect(() => {
    let mounted = true;
    const bootstrap = async () => {
      const [
        autoTheme,
        deviceInfo,
        sbHeightDp,
        nbHeightDp,
        savedCart,
        savedLoc,
        savedApi,
        savedPay,
        savedFavOrders,
        savedComplaints,
      ] = await Promise.all([
        ThaliNative.getAutoMealTheme(),
        ThaliNative.getDeviceInfo(),
        ThaliNative.getStatusBarHeightDp(),
        ThaliNative.getNavBarHeightDp(),
        ThaliNative.getStorageItem(STORAGE_CART_KEY),
        ThaliNative.getStorageItem(STORAGE_LOC_KEY),
        ThaliNative.getStorageItem(STORAGE_API_KEY),
        ThaliNative.getStorageItem(STORAGE_PAY_KEY),
        ThaliNative.getStorageItem(STORAGE_FAV_ORDERS_KEY),
        ThaliNative.getStorageItem(STORAGE_COMPLAINTS_KEY),
      ]);

      if (!mounted) return;
      setMealType(getTimeBasedMealType());
      if (sbHeightDp > 0) setStatusBarHeightDp(sbHeightDp);
      if (nbHeightDp >= 0) setNavBarHeightDp(nbHeightDp);

      if (savedCart) {
        try {
          setCart(JSON.parse(savedCart));
        } catch {
          // ignore malformed stored cart
        }
      }
      if (savedLoc) {
        setLocation(savedLoc);
      }
      if (savedPay) {
        try {
          setPaymentMethods(JSON.parse(savedPay));
        } catch {
          // ignore
        }
      }
      if (savedFavOrders) {
        try {
          setFavoriteOrderIds(JSON.parse(savedFavOrders));
        } catch {
          // ignore
        }
      }
      if (savedComplaints) {
        try {
          setOrderComplaints(JSON.parse(savedComplaints));
        } catch {
          // ignore
        }
      }

      const chosenUrl =
        APP_ENV === 'production'
          ? savedApi && !isLocalOrLanUrl(savedApi)
            ? savedApi
            : PRODUCTION_API_URL
          : savedApi || deviceInfo.defaultApiUrl || getDefaultApiUrl();
      setApiUrl(chosenUrl);
      await Promise.all([
        syncFromBackend(chosenUrl),
        refreshLiveLocation(savedLoc),
      ]);
    };

    bootstrap();
  return () => {
      mounted = false;
    };
  }, [refreshLiveLocation, syncFromBackend]);

  // Sync Kotlin Android Status Bar & Nav Bar whenever theme changes
  useEffect(() => {
    ThaliNative.applySystemTheme(theme.mode);
  }, [theme.mode]);

  const persistCart = useCallback((nextCart: CartItem[]) => {
    setCart(nextCart);
    ThaliNative.saveStorageItem(STORAGE_CART_KEY, JSON.stringify(nextCart));
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    const ok = await syncFromBackend(apiUrl);
    setRefreshing(false);
    if (ok) {
      showBannerMessage('Synced with MakeMyThali server');
    }
  }, [apiUrl, syncFromBackend, showBannerMessage]);

  const handleAddToCart = useCallback(
    (item: FoodItem) => {
      ThaliNative.triggerHaptic('tap');
      const existing = cart.find(c => c.id === item._id);
      const nextCart = existing
        ? cart.map(c =>
            c.id === item._id ? { ...c, quantity: c.quantity + 1 } : c,
          )
        : [
            ...cart,
            {
              id: item._id,
              name: item.name,
              price: item.price,
              quantity: 1,
              type: 'standard' as const,
            },
          ];
      persistCart(nextCart);
      showBannerMessage(`${item.name} added to cart!`);
    },
    [cart, persistCart, showBannerMessage],
  );

  const handleUpdateCartQty = useCallback(
    (id: string, delta: number) => {
      ThaliNative.triggerHaptic('tap');
      const nextCart = cart
        .map(c => (c.id === id ? { ...c, quantity: c.quantity + delta } : c))
        .filter(c => c.quantity > 0);
      persistCart(nextCart);
    },
    [cart, persistCart],
  );

  const handleRemoveCartItem = useCallback(
    (id: string) => {
      ThaliNative.triggerHaptic('tap');
      persistCart(cart.filter(c => c.id !== id));
    },
    [cart, persistCart],
  );

  const handleToggleFavoriteOrder = useCallback(
    (orderId: string) => {
      const exists = favoriteOrderIds.includes(orderId);
      const next = exists
        ? favoriteOrderIds.filter(id => id !== orderId)
        : [orderId, ...favoriteOrderIds];
      setFavoriteOrderIds(next);
      ThaliNative.saveStorageItem(STORAGE_FAV_ORDERS_KEY, JSON.stringify(next));
      showBannerMessage(
        exists
          ? `Order #${orderId} removed from Favourites`
          : `Order #${orderId} added to Favourites ❤️`,
      );
    },
    [favoriteOrderIds, showBannerMessage],
  );

  const handleReorder = useCallback(
    (order: Order) => {
      const nextCart = [...cart];
      for (const item of order.order_items) {
        const matchedFood = foodItems.find(
          f => f.name.toLowerCase() === item.name.toLowerCase(),
        );
        const itemId = matchedFood?._id || `reorder_${item.name.replace(/\s+/g, '_')}`;
        const existingIdx = nextCart.findIndex(c => c.id === itemId);
        if (existingIdx >= 0) {
          nextCart[existingIdx] = {
            ...nextCart[existingIdx],
            quantity: nextCart[existingIdx].quantity + item.quantity,
          };
        } else {
          nextCart.push({
            id: itemId,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            type: 'standard',
          });
        }
      }
      persistCart(nextCart);
      setSubScreen('cart');
      showBannerMessage(`Added ${order.order_items.length} item(s) to Cart!`);
    },
    [cart, foodItems, persistCart, showBannerMessage],
  );

  const handleSubmitOrderComplaint = useCallback(
    (orderId: string, reason: string, _details: string) => {
      const ticketId = `CMP${Date.now().toString().slice(-6)}`;
      const next = {
        ...orderComplaints,
        [orderId]: { ticketId, reason },
      };
      setOrderComplaints(next);
      ThaliNative.saveStorageItem(STORAGE_COMPLAINTS_KEY, JSON.stringify(next));
      showBannerMessage(`Complaint #${ticketId} submitted for Order #${orderId}`);
    },
    [orderComplaints, showBannerMessage],
  );

  const handleAddThaliToCart = useCallback(
    (
      thaliName: string,
      totalPrice: number,
      items: Record<string, ThaliSelectedEntry>,
    ) => {
      const summary = Object.values(items)
        .map(e =>
          e.component.is_customizable_quantity
            ? `${e.component.name} (${e.quantity}${e.component.quantity_unit || ''})`
            : e.component.name,
        )
        .join(', ');

      const newThali: CartItem = {
        id: `thali_${Date.now()}`,
        name: thaliName,
        price: totalPrice,
        quantity: 1,
        type: 'custom_thali',
        thaliSummary: summary,
        items,
      };
      persistCart([...cart, newThali]);
      setSubScreen('cart');
      showBannerMessage(`${thaliName} added to cart!`);
    },
    [cart, persistCart, showBannerMessage],
  );

  const defaultAddress = useMemo(
    () =>
      user.addresses.find(a => a.is_default)?.address ||
      user.addresses[0]?.address ||
      location,
    [user.addresses, location],
  );

  const handleOrderThaliNow = useCallback(
    async (thaliName: string, orderItems: OrderItem[]) => {
      const totalAmount = orderItems.reduce(
        (s, i) => s + i.price * i.quantity,
        0,
      );
      const summary = orderItems
        .map(i => `${i.name}${i.quantity > 1 ? ` x${i.quantity}` : ''}`)
        .join(', ');
      const newThali: CartItem = {
        id: `thali_${Date.now()}`,
        name: thaliName,
        price: totalAmount,
        quantity: 1,
        type: 'custom_thali',
        thaliSummary: summary,
      };
      persistCart([...cart, newThali]);

      if (user.addresses.length === 0) {
        setSubScreen('cart');
        showBannerMessage('Please add a delivery address first');
        return;
      }

      const savedDefaultOpt = await ThaliNative.getStorageItem(
        'bookmythali_default_pay_option',
      );
      const method: CartPaymentMethod =
        savedDefaultOpt === 'pay_after_delivery'
          ? 'pay_after_delivery'
          : 'cashfree';

      if (method === 'pay_after_delivery') {
        try {
          const res = await MakeMyThaliApi.placeOrder(apiUrl, {
            items: orderItems,
            total_amount: totalAmount,
            meal_type: mealType,
            delivery_type: 'regular',
            delivery_address: defaultAddress,
            payment_method: 'pay_after_delivery',
            payment_status: 'cod_pending',
          });
          if (res.order) {
            setOrders(prev => [res.order!, ...prev]);
          }
          persistCart(cart);
          await syncFromBackend(apiUrl);
          ThaliNative.triggerHaptic('success');
          setSubScreen('none');
          setActiveTab('orders');
          showBannerMessage('Order placed! Pay on delivery.');
        } catch {
          setSubScreen('cart');
          showBannerMessage('Review your thali in Cart to complete order');
        }
        return;
      }

      try {
        const res = await MakeMyThaliApi.createCashfreeOrder(apiUrl, {
          items: orderItems,
          total_amount: totalAmount,
          meal_type: mealType,
          delivery_type: 'regular',
          delivery_address: defaultAddress,
          customer_name: user.name,
          customer_email: user.email,
          customer_phone: user.phone,
        });
        setPendingPayment({
          orderId: res.order_id,
          checkoutUrl: res.checkout_url,
          amount: totalAmount,
          checking: false,
        });
        await Linking.openURL(res.checkout_url);
      } catch {
        setSubScreen('cart');
        showBannerMessage('Complete payment from Cart');
      }
    },
    [
      apiUrl,
      cart,
      defaultAddress,
      mealType,
      persistCart,
      showBannerMessage,
      syncFromBackend,
      user._id,
      user.addresses.length,
      user.email,
      user.name,
      user.phone,
    ],
  );

  const completePaidOrder = useCallback(
    async (orderId: string, amount: number) => {
      setPendingPayment(null);
      await syncFromBackend(apiUrl);
      ThaliNative.triggerHaptic('success');
      ThaliNative.showOrderNotification(
        orderId,
        'MakeMyThali Payment Confirmed!',
        `Order #${orderId} (₹${amount.toFixed(0)}) is being prepared.`,
      );
      persistCart([]);
      setSubScreen('none');
      setActiveTab('orders');
      showBannerMessage(`Payment successful! Order #${orderId} confirmed.`);
    },
    [apiUrl, persistCart, showBannerMessage, syncFromBackend],
  );

  const checkPendingPaymentStatus = useCallback(
    async (orderId: string, amount: number, silent = false) => {
      if (!silent) {
        setPendingPayment(prev =>
          prev ? { ...prev, checking: true, error: undefined } : prev,
        );
      }
      try {
        const statusRes = await MakeMyThaliApi.getPaymentStatus(apiUrl, orderId);
        if (statusRes.payment_status === 'PAID') {
          await completePaidOrder(orderId, amount);
          return;
        }
        if (statusRes.payment_status === 'FAILED') {
          setPendingPayment(null);
          Alert.alert(
            'Payment Not Completed',
            'Your Cashfree payment was cancelled or failed. Please try again.',
          );
          return;
        }
        if (!silent) {
          setPendingPayment(prev =>
            prev
              ? {
                  ...prev,
                  checking: false,
                  error: 'Payment is still pending. Complete it in browser and tap Verify.',
                }
              : prev,
          );
        }
      } catch (err: any) {
        if (!silent) {
          setPendingPayment(prev =>
            prev
              ? {
                  ...prev,
                  checking: false,
                  error: err?.message || 'Unable to verify payment right now.',
                }
              : prev,
          );
        }
      }
    },
    [apiUrl, completePaidOrder],
  );

  useEffect(() => {
    if (!pendingPayment) {
      return;
    }
    const { orderId, amount } = pendingPayment;
    const intervalId = setInterval(() => {
      checkPendingPaymentStatus(orderId, amount, true);
    }, 3000);
    const appStateSub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        checkPendingPaymentStatus(orderId, amount, true);
      }
    });
  return () => {
      clearInterval(intervalId);
      appStateSub.remove();
    };
  }, [pendingPayment?.orderId, pendingPayment?.amount, checkPendingPaymentStatus]);

  const handleCheckout = useCallback(
    async ({
      deliveryType,
      promoCode,
      promoDiscount,
      finalTotal,
      paymentMethod,
    }: {
      deliveryType: 'regular' | 'instant';
      promoCode: string;
      promoDiscount: number;
      finalTotal: number;
      paymentMethod: CartPaymentMethod;
    }) => {
      const orderItems: OrderItem[] = cart.map(c => ({
        name: c.thaliSummary ? `${c.name} [${c.thaliSummary}]` : c.name,
        price: c.price,
        quantity: c.quantity,
      }));

      if (paymentMethod === 'pay_after_delivery') {
        let createdId = `order_${Date.now()}`;
        try {
          const res = await MakeMyThaliApi.placeOrder(apiUrl, {
            items: orderItems,
            total_amount: finalTotal,
            meal_type: mealType,
            delivery_type: deliveryType,
            promo_code: promoCode,
            promo_discount: promoDiscount,
            delivery_address: defaultAddress,
            payment_method: 'Pay After Delivery',
            payment_status: 'PAY_AFTER_DELIVERY',
          });
          createdId = res.order_id || createdId;
          await syncFromBackend(apiUrl);
        } catch {
          const etaMs =
            deliveryType === 'instant' ? 30 * 60 * 1000 : 60 * 60 * 1000;
          const localOrder: Order = {
            _id: createdId,
            user_id: user._id,
            user_name: user.name,
            order_items: orderItems,
            total_amount: finalTotal,
            status: 'preparing',
            meal_type: mealType,
            delivery_type: deliveryType,
            delivery_address: defaultAddress,
            created_at: new Date().toISOString(),
            estimated_delivery: new Date(Date.now() + etaMs).toISOString(),
          };
          setOrders(prev => [localOrder, ...prev]);
          setUser(prev => ({
            ...prev,
            total_orders: prev.total_orders + 1,
            total_spent: prev.total_spent + finalTotal,
          }));
        }

        ThaliNative.triggerHaptic('success');
        ThaliNative.showOrderNotification(
          createdId,
          'BookMyThali Order Confirmed!',
          `Order #${createdId} (₹${finalTotal.toFixed(0)} - Pay After Delivery) is being prepared.`,
        );
        persistCart([]);
        setSubScreen('none');
        setActiveTab('orders');
        showBannerMessage(`Order #${createdId} placed (Pay After Delivery)!`);
        return;
      }

      try {
        const res = await MakeMyThaliApi.createCashfreeOrder(apiUrl, {
          items: orderItems,
          total_amount: finalTotal,
          meal_type: mealType,
          delivery_type: deliveryType,
          promo_code: promoCode,
          promo_discount: promoDiscount,
          delivery_address: defaultAddress,
          customer_name: user.name,
          customer_email: user.email,
          customer_phone: user.phone,
        });

        setPendingPayment({
          orderId: res.order_id,
          checkoutUrl: res.checkout_url,
          amount: finalTotal,
          checking: false,
        });

        await Linking.openURL(res.checkout_url);
      } catch (err: any) {
        Alert.alert(
          'Cashfree Payment Error',
          err?.message ||
            'Could not initiate Cashfree payment. Ensure backend is running and .env has CASHFREE_APP_ID & CASHFREE_SECRET_KEY.',
        );
      }
    },
    [
      apiUrl,
      cart,
      defaultAddress,
      mealType,
      persistCart,
      showBannerMessage,
      syncFromBackend,
      user._id,
      user.email,
      user.name,
      user.phone,
    ],
  );

  const handleToggleMealType = useCallback(() => {
    ThaliNative.triggerHaptic('tap');
    setMealType(prev => (prev === 'lunch' ? 'dinner' : 'lunch'));
    setSubScreen('none');
    setActiveTab('home');
  }, []);

  const handleTabPress = (tab: AppTab) => {
    ThaliNative.triggerHaptic('tap');
    setSubScreen('none');
    setActiveTab(tab);
  };

  const handleSaveProfile = async (name: string, email: string, phone: string) => {
    try {
      const updated = await MakeMyThaliApi.updateProfile(apiUrl, {
        name,
        email,
        phone,
      });
      setUser(updated);
    } catch {
      setUser(prev => ({ ...prev, name, email, phone }));
    }
    ThaliNative.triggerHaptic('success');
    showBannerMessage('Profile updated successfully!');
  };

  const handleSavePreferences = async (prefs: UserPreferences) => {
    try {
      const updated = await MakeMyThaliApi.updatePreferences(apiUrl, prefs);
      setUser(updated);
    } catch {
      setUser(prev => ({ ...prev, preferences: prefs }));
    }
    ThaliNative.triggerHaptic('success');
    showBannerMessage('Preferences updated successfully!');
  };

  const handleAddAddress = async (
    type: string,
    address: string,
    isDefault: boolean,
  ) => {
    try {
      const updated = await MakeMyThaliApi.addAddress(apiUrl, {
        type,
        address,
        is_default: isDefault,
      });
      setUser(updated);
    } catch {
      setUser(prev => {
        const nextAddrs = isDefault
          ? prev.addresses.map(a => ({ ...a, is_default: false }))
          : [...prev.addresses];
        nextAddrs.push({ type, address, is_default: isDefault });
        return { ...prev, addresses: nextAddrs };
      });
    }
    ThaliNative.triggerHaptic('success');
    showBannerMessage('Address added!');
  };

  const handleDeleteAddress = async (index: number) => {
    try {
      const updated = await MakeMyThaliApi.deleteAddress(apiUrl, index);
      setUser(updated);
    } catch {
      setUser(prev => ({
        ...prev,
        addresses: prev.addresses.filter((_, i) => i !== index),
      }));
    }
    showBannerMessage('Address deleted');
  };

  const handleSetDefaultAddress = async (index: number) => {
    try {
      const updated = await MakeMyThaliApi.setDefaultAddress(apiUrl, index);
      setUser(updated);
    } catch {
      setUser(prev => ({
        ...prev,
        addresses: prev.addresses.map((a, i) => ({
          ...a,
          is_default: i === index,
        })),
      }));
    }
    showBannerMessage('Default address updated');
  };

  const handleAddPaymentMethod = (pm: Omit<PaymentMethodItem, 'id'>) => {
    const next = [...paymentMethods, { ...pm, id: `pm_${Date.now()}` }];
    setPaymentMethods(next);
    ThaliNative.saveStorageItem(STORAGE_PAY_KEY, JSON.stringify(next));
    showBannerMessage('Payment method saved');
  };

  const handleDeletePaymentMethod = (id: string) => {
    const next = paymentMethods.filter(p => p.id !== id);
    setPaymentMethods(next);
    ThaliNative.saveStorageItem(STORAGE_PAY_KEY, JSON.stringify(next));
    showBannerMessage('Payment method removed');
  };

  const handleUpdateApiUrl = async (nextUrl: string) => {
    if (!nextUrl) return;
    setApiUrl(nextUrl);
    await ThaliNative.saveStorageItem(STORAGE_API_KEY, nextUrl);
    const ok = await syncFromBackend(nextUrl);
    showBannerMessage(
      ok ? 'Connected & synced with Flask backend!' : 'Could not reach server (using offline mode)',
    );
  };

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart],
  );

  const cartPreviewText = useMemo(() => {
    if (cart.length === 0) return 'Tap to open your cart';
    const names = cart.slice(0, 2).map(i => `${i.quantity}× ${i.name}`);
    return cart.length > 2
      ? `${names.join(', ')} +${cart.length - 2} more`
      : names.join(', ');
  }, [cart]);

  const inboxCount = offers.length + orders.filter(o => o.status !== 'delivered').length;

  const renderMainContent = () => {
    if (subScreen === 'cart') {
  return (
        <CartScreen
          theme={theme}
          mealType={mealType}
          apiUrl={apiUrl}
          cart={cart}
          user={user}
          defaultAddress={defaultAddress}
          liveLocation={location}
          navBarHeightDp={navBarHeightDp}
          onBack={() => {
            setSubScreen('none');
            setActiveTab('home');
            setNavVisible(true);
          }}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onAddAddress={handleAddAddress}
          onDeleteAddress={handleDeleteAddress}
          onSetDefaultAddress={handleSetDefaultAddress}
          onCheckout={handleCheckout}
        />
      );
    }

    if (
      activeTab === 'profile' ||
      subScreen === 'editProfile' ||
      subScreen === 'preferences' ||
      subScreen === 'addresses' ||
      subScreen === 'payments'
    ) {
  return (
        <ProfileScreen
          theme={theme}
          user={user}
          subScreen={subScreen}
          paymentMethods={paymentMethods}
          liveLocation={location}
          onChangeSubScreen={s => {
            setSubScreen(s);
            if (s !== 'none') setActiveTab('profile');
          }}
          onOpenOrders={() => {
            setSubScreen('none');
            setActiveTab('orders');
          }}
          onSaveProfile={handleSaveProfile}
          onSavePreferences={handleSavePreferences}
          onAddAddress={handleAddAddress}
          onDeleteAddress={handleDeleteAddress}
          onSetDefaultAddress={handleSetDefaultAddress}
          onAddPaymentMethod={handleAddPaymentMethod}
          onDeletePaymentMethod={handleDeletePaymentMethod}
        />
      );
    }

    if (activeTab === 'orders') {
  return (
        <OrdersScreen
          theme={theme}
          mealType={mealType}
          orders={orders}
          user={user}
          fallbackAddress={defaultAddress}
          favoriteOrderIds={favoriteOrderIds}
          orderComplaints={orderComplaints}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          onBrowseMenu={() => setActiveTab('home')}
          onToggleFavorite={handleToggleFavoriteOrder}
          onReorder={handleReorder}
          onSubmitComplaint={handleSubmitOrderComplaint}
          onShowBanner={showBannerMessage}
        />
      );
    }

  return (
      <HomeScreen
        theme={theme}
        mealType={mealType}
        apiUrl={apiUrl}
        isConnected={isConnected}
        foodItems={foodItems}
        offers={offers}
        homeConfig={homeConfig}
        searchQuery={homeSearchQuery}
        isSearchActive={homeScrolledPastHero}
        scrollCommand={homeScrollCmd}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        onAddToCart={handleAddToCart}
        onOpenThaliBuilder={sabjiItem => {
          ThaliNative.triggerHaptic('tap');
          setThaliSabjiItem(sabjiItem ?? null);
          setThaliSabjiHint(sabjiItem?.name ?? null);
          setThaliModalVisible(true);
        }}
        onChangeSearchQuery={setHomeSearchQuery}
        onSearchFocusJump={() => {
          setHomeScrolledPastHero(true);
          setAutoFocusHeaderSearch(true);
          setHomeScrollCmd(prev => ({ y: 0, seq: (prev?.seq ?? 0) + 1 }));
        }}
        onScrollY={offsetY => {
          const nextNavVisible = offsetY <= 24;
          if (lastNavVisibleRef.current !== nextNavVisible) {
            lastNavVisibleRef.current = nextNavVisible;
            setNavVisible(nextNavVisible);
          }
          if (offsetY > 180) {
            if (!lastScrolledHeroRef.current) {
              lastScrolledHeroRef.current = true;
              setHomeScrolledPastHero(true);
            }
          } else if (
            offsetY <= 120 &&
            !autoFocusHeaderSearch &&
            !homeSearchQuery.trim()
          ) {
            if (lastScrolledHeroRef.current) {
              lastScrolledHeroRef.current = false;
              setHomeScrolledPastHero(false);
            }
          }
        }}
      />
    );
  };

  const latestActiveOrder = useMemo(() => {
    const active = orders.filter(o => o.status !== 'delivered');
    if (active.length === 0) return null;
    const extractNum = (id: string) => {
      const m = String(id).match(/\d+/);
      return m ? Number(m[0]) : 0;
    };
    return [...active].sort((a, b) => {
      const na = extractNum(a._id);
      const nb = extractNum(b._id);
      if (na !== nb) return nb - na;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    })[0];
  }, [orders]);

  return (
    <ThemeBackground theme={theme}>
      <View style={styles.safeArea}>
        <StatusBar
          translucent
          barStyle="light-content"
          backgroundColor="transparent"
        />

        <HeaderBar
          theme={theme}
          mealType={mealType}
          statusBarHeightDp={statusBarHeightDp}
          location={location}
          fetchingLocation={fetchingLocation}
          isConnected={isConnected}
          inboxCount={inboxCount}
          compact={!(activeTab === 'home' && subScreen === 'none')}
          searchMode={
            activeTab === 'home' &&
            subScreen === 'none' &&
            homeScrolledPastHero
          }
          searchQuery={homeSearchQuery}
          autoFocusSearch={autoFocusHeaderSearch}
          onChangeSearchQuery={setHomeSearchQuery}
          onScrollBackTop={() => {
            setHomeScrolledPastHero(false);
            setAutoFocusHeaderSearch(false);
            setHomeScrollCmd(prev => ({ y: 0, seq: (prev?.seq ?? 0) + 1 }));
          }}
          onRefreshLocation={() => {
            refreshLiveLocation().then(() =>
              showBannerMessage('Current location updated via GPS'),
            );
          }}
          onChangeLocation={loc => {
            setLocation(loc);
            ThaliNative.saveStorageItem(STORAGE_LOC_KEY, loc);
            showBannerMessage(`Location updated to: ${loc}`);
          }}
          onOpenInbox={() => {
            ThaliNative.triggerHaptic('tap');
            setInboxVisible(true);
          }}
          onToggleMealType={() => {
            ThaliNative.triggerHaptic('tap');
            setMealType(prev => (prev === 'lunch' ? 'dinner' : 'lunch'));
          }}
        />

        <View style={styles.body}>{renderMainContent()}</View>

        {/* Floating Toast */}
        {toastMsg && (
          <View style={styles.toastBanner}>
            <Text style={styles.toastText}>{toastMsg}</Text>
          </View>
        )}

        {/* Floating Dynamic Cart Bar when Bottom Nav is hidden on Home */}
        {activeTab === 'home' && subScreen === 'none' && !navVisible && (
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => {
              ThaliNative.triggerHaptic('tap');
              setSubScreen('cart');
            }}
            style={[
              styles.floatingCartBar,
              {
                bottom: Math.max(navBarHeightDp, 12) + 10,
                backgroundColor: theme.primary,
              },
            ]}>
            <View style={styles.floatingCartLeft}>
              <Text style={styles.floatingCartTitle}>
                🛒{' '}
                {cartCount > 0
                  ? `${cartCount} ${cartCount === 1 ? 'Item' : 'Items'} · ₹${cartTotal.toFixed(0)}`
                  : 'Cart is Empty'}
              </Text>
              <Text numberOfLines={1} style={styles.floatingCartSubtitle}>
                {cartPreviewText}
              </Text>
            </View>
            <View style={styles.floatingCartCta}>
              <Text style={[styles.floatingCartCtaText, { color: theme.primary }]}>
                View Cart →
              </Text>
            </View>
          </TouchableOpacity>
        )}

        {/* Live Active Order Translucent Box above Bottom Nav / Cart Bar */}
        {activeTab === 'home' && subScreen === 'none' && latestActiveOrder && (
          <LiveOrderFloatingBar
            theme={theme}
            order={latestActiveOrder}
            navVisible={navVisible}
            navBarHeightDp={navBarHeightDp}
            onPressTrack={() => {
              ThaliNative.triggerHaptic('tap');
              setSubScreen('none');
              setActiveTab('orders');
            }}
          />
        )}

        {/* Zomato-style Floating Translucent Nav + BMG Pill (Home screen only, auto-hides on scroll) */}
        {activeTab === 'home' && subScreen === 'none' && (
          <CurvedBottomNav
            theme={theme}
            activeTab={activeTab}
            isCartActive={false}
            isSearching={
              homeScrolledPastHero ||
              autoFocusHeaderSearch ||
              homeSearchQuery.trim().length > 0
            }
            cartCount={cartCount}
            navBarHeightDp={navBarHeightDp}
            visible={navVisible}
            onSelectHome={() => {
              handleTabPress('home');
              setHomeSearchQuery('');
              setAutoFocusHeaderSearch(false);
              setHomeScrolledPastHero(false);
              setHomeScrollCmd(prev => ({ y: 0, seq: (prev?.seq ?? 0) + 1 }));
              setNavVisible(true);
            }}
            onSelectCart={() => {
              ThaliNative.triggerHaptic('tap');
              setSubScreen('cart');
            }}
            onSelectProfile={() => handleTabPress('profile')}
            onPressBmg={() => {
              ThaliNative.triggerHaptic('tap');
              ThaliNative.openBookMyGadi().then(result => {
                if (result === 'failed') {
                  showBannerMessage('Could not open BookMyGadi');
                }
              });
            }}
          />
        )}

        <ThaliBuilderModal
          visible={thaliModalVisible}
          theme={theme}
          apiUrl={apiUrl}
          components={thaliComponents}
          initialSabjiHint={thaliSabjiHint}
          initialSabjiItem={thaliSabjiItem}
          onClose={() => setThaliModalVisible(false)}
          onAddThaliToCart={handleAddThaliToCart}
          onOrderThaliNow={handleOrderThaliNow}
        />

        <InboxModal
          visible={inboxVisible}
          theme={theme}
          orders={orders}
          offers={offers}
          onClose={() => setInboxVisible(false)}
          onViewOrders={() => {
            setSubScreen('none');
            setActiveTab('orders');
          }}
        />

        <Modal
          visible={pendingPayment !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setPendingPayment(null)}>
          <View style={styles.payModalOverlay}>
            <View
              style={[
                styles.payModalCard,
                { backgroundColor: theme.surfaceBg },
              ]}>
              <Text style={[styles.payModalTitle, { color: theme.surfaceText }]}>
                Complete Cashfree Payment
              </Text>
              {pendingPayment && (
                <>
                  <Text
                    style={[styles.payModalOrderId, { color: theme.surfaceMuted }]}>
                    Order #{pendingPayment.orderId}
                  </Text>
                  <Text style={[styles.payModalAmount, { color: theme.primary }]}>
                    ₹{pendingPayment.amount.toFixed(0)}
                  </Text>
                  <ActivityIndicator
                    size="large"
                    color={theme.primary}
                    style={{ marginVertical: 10 }}
                  />
                  <Text
                    style={[styles.payModalDesc, { color: theme.surfaceMuted }]}>
                    Complete the payment in your browser / UPI app, then return
                    to BookMyThali.
                  </Text>
                  {pendingPayment.error && (
                    <Text style={styles.payModalError}>
                      {pendingPayment.error}
                    </Text>
                  )}
                  <TouchableOpacity
                    disabled={pendingPayment.checking}
                    onPress={() =>
                      checkPendingPaymentStatus(
                        pendingPayment.orderId,
                        pendingPayment.amount,
                        false,
                      )
                    }
                    style={[
                      styles.payPrimaryBtn,
                      {
                        backgroundColor: theme.primary,
                        opacity: pendingPayment.checking ? 0.7 : 1,
                      },
                    ]}>
                    <Text style={styles.payPrimaryBtnText}>
                      {pendingPayment.checking
                        ? 'Verifying Payment...'
                        : 'I Have Paid — Verify Now'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => Linking.openURL(pendingPayment.checkoutUrl)}
                    style={[
                      styles.paySecondaryBtn,
                      { borderColor: theme.primary },
                    ]}>
                    <Text
                      style={[
                        styles.paySecondaryBtnText,
                        { color: theme.primary },
                      ]}>
                      Reopen Cashfree Checkout
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setPendingPayment(null)}
                    style={styles.payCancelBtn}>
                    <Text
                      style={[
                        styles.payCancelBtnText,
                        { color: theme.surfaceMuted },
                      ]}>
                      Cancel
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </Modal>
      </View>
    </ThemeBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  body: { flex: 1 },
  toastBanner: {
    position: 'absolute',
    top: 132,
    alignSelf: 'center',
    backgroundColor: '#16A34A',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
    elevation: 8,
    zIndex: 50,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  payModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  payModalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
    elevation: 10,
  },
  payModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  payModalOrderId: {
    fontSize: 12,
    marginTop: 4,
  },
  payModalAmount: {
    fontSize: 28,
    fontWeight: '900',
    marginTop: 6,
  },
  payModalDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 14,
  },
  payModalError: {
    color: '#DC2626',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 10,
  },
  payPrimaryBtn: {
    width: '100%',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginBottom: 10,
  },
  payPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  paySecondaryBtn: {
    width: '100%',
    borderRadius: 12,
    borderWidth: 1.5,
    paddingVertical: 11,
    alignItems: 'center',
    marginBottom: 8,
  },
  paySecondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  payCancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  payCancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  floatingCartBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    zIndex: 45,
  },
  floatingCartLeft: {
    flex: 1,
  },
  floatingCartTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  floatingCartSubtitle: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  floatingCartCta: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 14,
  },
  floatingCartCtaText: {
    fontSize: 12,
    fontWeight: '800',
  },
});

export default App;
