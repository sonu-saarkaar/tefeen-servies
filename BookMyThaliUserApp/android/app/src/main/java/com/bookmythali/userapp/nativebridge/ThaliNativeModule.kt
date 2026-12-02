package com.bookmythali.userapp.nativebridge

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.location.Address
import android.location.Geocoder
import android.location.Location
import android.location.LocationManager
import android.net.Uri
import android.os.Build
import android.os.CancellationSignal
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.HapticFeedbackConstants
import android.widget.Toast
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil
import java.util.Calendar
import java.util.Locale
import java.util.concurrent.Executors

class ThaliNativeModule(private val reactCtx: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactCtx) {

    override fun getName(): String = "ThaliNative"

    private val prefs by lazy {
        reactCtx.getSharedPreferences("bookmythali_prefs", Context.MODE_PRIVATE)
    }

    private val ioExecutor = Executors.newSingleThreadExecutor()

    @ReactMethod
    fun getAutoMealTheme(promise: Promise) {
        try {
            val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
            val mealType = if (hour in 18..22) "dinner" else "lunch"
            val theme = if (mealType == "dinner") "dark" else "orange"
            val map = Arguments.createMap().apply {
                putString("mealType", mealType)
                putString("theme", theme)
                putInt("hour", hour)
            }
            promise.resolve(map)
        } catch (e: Exception) {
            promise.reject("THEME_ERROR", e.message, e)
        }
    }

    @SuppressLint("MissingPermission")
    @ReactMethod
    fun getCurrentLocation(promise: Promise) {
        val hasFine = ContextCompat.checkSelfPermission(
            reactCtx,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        val hasCoarse = ContextCompat.checkSelfPermission(
            reactCtx,
            Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED

        if (!hasFine && !hasCoarse) {
            promise.reject("LOCATION_PERMISSION", "Location permission not granted")
            return
        }

        val lm = reactCtx.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
        if (lm == null) {
            promise.reject("LOCATION_UNAVAILABLE", "LocationManager unavailable")
            return
        }

        val providers = buildList {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                add(LocationManager.FUSED_PROVIDER)
            }
            add(LocationManager.GPS_PROVIDER)
            add(LocationManager.NETWORK_PROVIDER)
            add(LocationManager.PASSIVE_PROVIDER)
        }

        var best: Location? = null
        for (provider in providers) {
            try {
                if (!lm.isProviderEnabled(provider)) continue
                val loc = lm.getLastKnownLocation(provider) ?: continue
                if (best == null || loc.time > best.time) {
                    best = loc
                }
            } catch (_: Exception) {
                // ignore provider errors
            }
        }

        if (best != null) {
            resolveLocation(best, promise)
            return
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val activeProvider = providers.firstOrNull { p ->
                try {
                    lm.isProviderEnabled(p)
                } catch (_: Exception) {
                    false
                }
            }
            if (activeProvider != null) {
                try {
                    lm.getCurrentLocation(
                        activeProvider,
                        CancellationSignal(),
                        reactCtx.mainExecutor
                    ) { loc ->
                        if (loc != null) {
                            resolveLocation(loc, promise)
                        } else {
                            promise.reject("LOCATION_NULL", "Unable to get current location")
                        }
                    }
                    return
                } catch (e: Exception) {
                    promise.reject("LOCATION_ERROR", e.message, e)
                    return
                }
            }
        }

        promise.reject("LOCATION_NULL", "No enabled location provider")
    }

    private fun resolveLocation(location: Location, promise: Promise) {
        ioExecutor.execute {
            val lat = location.latitude
            val lng = location.longitude
            var formatted = String.format(Locale.US, "%.4f, %.4f", lat, lng)
            try {
                if (Geocoder.isPresent()) {
                    val geocoder = Geocoder(reactCtx, Locale.getDefault())
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        geocoder.getFromLocation(lat, lng, 1) { addresses ->
                            formatted = formatAddresses(addresses, formatted)
                            resolveMap(lat, lng, formatted, promise)
                        }
                        return@execute
                    } else {
                        @Suppress("DEPRECATION")
                        val addresses = geocoder.getFromLocation(lat, lng, 1)
                        formatted = formatAddresses(addresses, formatted)
                    }
                }
            } catch (_: Exception) {
                // fallback to coordinates if geocoder fails
            }
            resolveMap(lat, lng, formatted, promise)
        }
    }

    private fun formatAddresses(addresses: List<Address>?, fallback: String): String {
        val addr = addresses?.firstOrNull() ?: return fallback
        val parts = listOfNotNull(
            addr.subLocality?.takeIf { it.isNotBlank() },
            addr.locality?.takeIf { it.isNotBlank() },
            addr.adminArea?.takeIf { it.isNotBlank() }
        ).distinct()
        return if (parts.isNotEmpty()) parts.take(2).joinToString(", ") else fallback
    }

    private fun resolveMap(lat: Double, lng: Double, address: String, promise: Promise) {
        val map = Arguments.createMap().apply {
            putDouble("latitude", lat)
            putDouble("longitude", lng)
            putString("address", address)
        }
        promise.resolve(map)
    }

    @ReactMethod
    fun applySystemTheme(theme: String) {
        val activity = reactCtx.currentActivity ?: return
        UiThreadUtil.runOnUiThread {
            val window = activity.window ?: return@runOnUiThread
            val isDark = theme == "dark"

            @Suppress("DEPRECATION")
            window.statusBarColor = Color.TRANSPARENT
            @Suppress("DEPRECATION")
            window.navigationBarColor = Color.TRANSPARENT
            activity.findViewById<android.view.View>(android.R.id.content)
                ?.setBackgroundColor(if (isDark) Color.parseColor("#1A1A2E") else Color.parseColor("#FF9A56"))

            val controller = WindowInsetsControllerCompat(window, window.decorView)
            controller.isAppearanceLightStatusBars = !isDark
            controller.isAppearanceLightNavigationBars = !isDark
        }
    }

    @ReactMethod
    fun getNavBarHeightDp(promise: Promise) {
        val activity = reactCtx.currentActivity
        if (activity == null) {
            promise.resolve(24.0)
            return
        }
        UiThreadUtil.runOnUiThread {
            try {
                val decor = activity.window?.decorView
                val insets = decor?.let { androidx.core.view.ViewCompat.getRootWindowInsets(it) }
                val bottomPx = insets?.getInsets(androidx.core.view.WindowInsetsCompat.Type.navigationBars())?.bottom ?: 0
                val density = reactCtx.resources.displayMetrics.density
                promise.resolve(if (bottomPx > 0 && density > 0f) (bottomPx / density).toDouble() else 20.0)
            } catch (_: Exception) {
                promise.resolve(20.0)
            }
        }
    }

    @ReactMethod
    fun getStatusBarHeightDp(promise: Promise) {
        val activity = reactCtx.currentActivity
        if (activity == null) {
            promise.resolve(32.0)
            return
        }
        UiThreadUtil.runOnUiThread {
            try {
                val decor = activity.window?.decorView
                val insets = decor?.let { androidx.core.view.ViewCompat.getRootWindowInsets(it) }
                val topPx = insets?.getInsets(androidx.core.view.WindowInsetsCompat.Type.statusBars())?.top ?: 0
                val density = reactCtx.resources.displayMetrics.density
                if (topPx > 0 && density > 0f) {
                    promise.resolve((topPx / density).toDouble())
                } else {
                    val resId = reactCtx.resources.getIdentifier("status_bar_height", "dimen", "android")
                    val fallbackPx = if (resId > 0) reactCtx.resources.getDimensionPixelSize(resId) else 0
                    promise.resolve(if (fallbackPx > 0 && density > 0f) (fallbackPx / density).toDouble() else 32.0)
                }
            } catch (_: Exception) {
                promise.resolve(32.0)
            }
        }
    }

    @ReactMethod
    fun triggerHaptic(kind: String) {
        val activity = reactCtx.currentActivity
        UiThreadUtil.runOnUiThread {
            val view = activity?.window?.decorView
            if (view != null) {
                val feedbackConstant = when (kind) {
                    "success" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                        HapticFeedbackConstants.CONFIRM
                    } else {
                        HapticFeedbackConstants.VIRTUAL_KEY
                    }
                    "heavy" -> HapticFeedbackConstants.LONG_PRESS
                    else -> HapticFeedbackConstants.KEYBOARD_TAP
                }
                val handled = view.performHapticFeedback(feedbackConstant)
                if (handled) return@runOnUiThread
            }
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    val manager = reactCtx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                    manager?.defaultVibrator?.vibrate(
                        VibrationEffect.createOneShot(22, VibrationEffect.DEFAULT_AMPLITUDE)
                    )
                } else {
                    @Suppress("DEPRECATION")
                    val vibrator = reactCtx.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        vibrator?.vibrate(VibrationEffect.createOneShot(22, VibrationEffect.DEFAULT_AMPLITUDE))
                    } else {
                        @Suppress("DEPRECATION")
                        vibrator?.vibrate(22)
                    }
                }
            } catch (_: Exception) {
                // Ignore vibration failures on devices without vibrator
            }
        }
    }

    @ReactMethod
    fun showToast(message: String) {
        UiThreadUtil.runOnUiThread {
            Toast.makeText(reactCtx, message, Toast.LENGTH_SHORT).show()
        }
    }

    @ReactMethod
    fun openExternalAppOrStore(packageName: String, playStoreUrl: String, promise: Promise) {
        try {
            val pm = reactCtx.packageManager
            val launchIntent = pm.getLaunchIntentForPackage(packageName)
            if (launchIntent != null) {
                launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                reactCtx.startActivity(launchIntent)
                promise.resolve("launched")
                return
            }
            val marketIntent = Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=$packageName")).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            try {
                reactCtx.startActivity(marketIntent)
                promise.resolve("play_store")
            } catch (_: Exception) {
                val webIntent = Intent(Intent.ACTION_VIEW, Uri.parse(playStoreUrl)).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactCtx.startActivity(webIntent)
                promise.resolve("browser")
            }
        } catch (e: Exception) {
            promise.reject("OPEN_APP_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun showOrderNotification(orderId: String, title: String, body: String) {
        try {
            val channelId = "bookmythali_orders"
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val channel = NotificationChannel(
                    channelId,
                    "BookMyThali Order Updates",
                    NotificationManager.IMPORTANCE_DEFAULT
                ).apply {
                    description = "Real-time order confirmations and thali delivery updates"
                }
                val manager = reactCtx.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
                manager?.createNotificationChannel(channel)
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                val granted = ContextCompat.checkSelfPermission(
                    reactCtx,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED
                if (!granted) {
                    return
                }
            }

            val notification = NotificationCompat.Builder(reactCtx, channelId)
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setAutoCancel(true)
                .build()

            NotificationManagerCompat.from(reactCtx).notify(orderId.hashCode(), notification)
        } catch (_: Exception) {
            // Gracefully ignore notification errors if blocked by OS settings
        }
    }

    @ReactMethod
    fun saveStorageItem(key: String, value: String, promise: Promise) {
        try {
            prefs.edit().putString(key, value).apply()
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("STORAGE_WRITE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun getStorageItem(key: String, promise: Promise) {
        try {
            promise.resolve(prefs.getString(key, null))
        } catch (e: Exception) {
            promise.reject("STORAGE_READ_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun removeStorageItem(key: String, promise: Promise) {
        try {
            prefs.edit().remove(key).apply()
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("STORAGE_DELETE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun getDeviceInfo(promise: Promise) {
        try {
            val isEmulator = (Build.FINGERPRINT.startsWith("generic")
                || Build.FINGERPRINT.startsWith("unknown")
                || Build.MODEL.contains("google_sdk")
                || Build.MODEL.contains("Emulator")
                || Build.MODEL.contains("Android SDK built for")
                || Build.MANUFACTURER.contains("Genymotion")
                || (Build.BRAND.startsWith("generic") && Build.DEVICE.startsWith("generic"))
                || "google_sdk" == Build.PRODUCT)

            val map = Arguments.createMap().apply {
                putString("model", Build.MODEL)
                putString("manufacturer", Build.MANUFACTURER)
                putInt("sdkInt", Build.VERSION.SDK_INT)
                putBoolean("isEmulator", isEmulator)
                putString("defaultApiUrl", if (isEmulator) "http://10.0.2.2:5000" else "http://127.0.0.1:5000")
            }
            promise.resolve(map)
        } catch (e: Exception) {
            promise.reject("DEVICE_INFO_ERROR", e.message, e)
        }
    }
}
