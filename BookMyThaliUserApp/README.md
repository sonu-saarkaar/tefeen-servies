# BookMyThali User App (React Native + Kotlin Android)

Native + Cross-Platform Android User Application for **BookMyThali (Tefeen Service)**, built with **React Native (TypeScript)** and **Android Kotlin Native Modules** to match the website's UI, themes, and features.

## Architecture (Native + Cross-Platform)

- **Cross-Platform UI Layer (React Native + TypeScript):**
  - `App.tsx`: Root coordinator, floating cart FAB, 5-tab bottom navigation (`Home`, `Lunch`, `Dinner`, `Orders`, `Profile`), and backend sync.
  - `src/theme/themes.ts` & `src/components/ThemeBackground.tsx`: Exact website themes:
    - **Lunch Theme (`10 AM – 3 PM`):** Warm orange gradient (`#FF9A56 → #FFAD56 → #FFC947`), primary `#FF6B35`, animated rotating sun badge.
    - **Dinner Theme (`6 PM – 11 PM`):** Deep night gradient (`#1A1A2E → #16213E → #0F3460`), primary `#6366F1`, animated twinkling starfield and glowing moon badge.
  - `src/screens/HomeScreen.tsx`: Hero banner, live search bar, cuisine & Veg/Non-Veg filter chips, **Make My Thali** CTA, and full Lunch/Dinner menu cards.
  - `src/components/ThaliBuilderModal.tsx`: Interactive **Make My Thali** circular plate with center Sabji compartment, radially positioned side compartments, customizable quantities (`Plain Rice` in `gm`, `Wheat Roti` in `pics`), toggles (`Daal Fry`, `Mixed Salad`, `Roasted Papad`), `Add to Cart`, and `Order Now`.
  - `src/screens/CartScreen.tsx`: Cart item controls, Regular vs Instant (`+₹50`, 30 mins) delivery options, promo codes (`WELCOME20`, `FREEDEL`), and checkout.
  - `src/screens/OrdersScreen.tsx`: Order history with 3-step live tracking (`Preparing → On the way → Delivered`).
  - `src/screens/ProfileScreen.tsx`: Edit Profile, Food Preferences, Saved Addresses, Payment Methods, and Flask Backend Server URL sync.

- **Android Native Kotlin Layer (`android/app/src/main/java/com/bookmythali/userapp/`):**
  - `MainActivity.kt`: Kotlin `ReactActivity` applying initial time-based Android system bars on launch.
  - `MainApplication.kt`: Registers `ThaliNativePackage`.
  - `nativebridge/ThaliNativeModule.kt`: Custom Kotlin Native Module exposing:
    - `getAutoMealTheme()`: Native `Calendar` hour detection for Lunch/Dinner auto-theming.
    - `applySystemTheme(theme)`: Native Android Status Bar & Navigation Bar theming via `WindowInsetsControllerCompat`.
    - `triggerHaptic(kind)` & `showToast(message)`: Native Android tactile haptics and toast feedback.
    - `showOrderNotification(orderId, title, body)`: Native Android `NotificationChannel` order alerts.
    - `saveStorageItem` / `getStorageItem` / `removeStorageItem`: Native `SharedPreferences` persistence.
    - `getDeviceInfo()`: Emulator vs real-device detection for automatic backend URL selection (`10.0.2.2:5000` vs `127.0.0.1:5000`).

## Running the App

1. **Start the BookMyThali Flask Backend** (in `/Users/sonu_saarkaar/Downloads/BookMyThali`):
   ```bash
   python3 app.py
   ```
2. **Start Android Emulator or connect a USB Android phone** (optional `adb reverse` for localhost):
   ```bash
   ~/Library/Android/sdk/platform-tools/adb reverse tcp:5000 tcp:5000
   ```
3. **Run the React Native + Kotlin Android App** (in `BookMyThaliUserApp/`):
   ```bash
   export JAVA_HOME="/Users/sonu_saarkaar/.gradle/jdks/eclipse_adoptium-17-aarch64-os_x.2/jdk-17.0.20.1+1/Contents/Home"
   export ANDROID_HOME="$HOME/Library/Android/sdk"
   npm run android
   ```
