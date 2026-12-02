package com.bookmythali.userapp.nativebridge

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.view.View
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp

class PopSheetBackdropView(context: Context) : View(context) {
    private var sheetColor: Int = Color.WHITE
    private var cornerRadiusDp: Float = 22f
    private var notchWidthDp: Float = 42f
    private var notchSlopeDp: Float = 14f
    private var notchDepthDp: Float = 11f

    private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
    }
    private val shadowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
    }
    private val path = Path()

    init {
        setWillNotDraw(false)
        setLayerType(LAYER_TYPE_SOFTWARE, null)
    }

    fun setSheetColor(hex: String?) {
        sheetColor = try {
            if (!hex.isNullOrBlank()) Color.parseColor(hex) else Color.WHITE
        } catch (_: Exception) {
            Color.WHITE
        }
        invalidate()
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val w = width.toFloat()
        val h = height.toFloat()
        if (w <= 0f || h <= 0f) return

        val density = resources.displayMetrics.density
        val r = cornerRadiusDp * density
        val notchDepth = notchDepthDp * density
        val halfFlat = (notchWidthDp * density) / 2f
        val slope = notchSlopeDp * density
        val bottomY = h - (4f * density)
        val cx = w / 2f

        path.reset()
        path.moveTo(0f, 0f)
        path.lineTo(w, 0f)
        path.lineTo(w, bottomY - r)
        // Bottom-right outer curve
        path.quadTo(w, bottomY, w - r, bottomY)
        // Bottom edge right to notch right outer start
        path.lineTo(cx + halfFlat + slope, bottomY)
        // Smooth inward/upward curve into center cutout (right side)
        path.cubicTo(
            cx + halfFlat + slope * 0.45f, bottomY,
            cx + halfFlat + slope * 0.35f, bottomY - notchDepth,
            cx + halfFlat, bottomY - notchDepth
        )
        // Flat roof of inward cutout
        path.lineTo(cx - halfFlat, bottomY - notchDepth)
        // Smooth downward/outward curve out of center cutout (left side)
        path.cubicTo(
            cx - halfFlat - slope * 0.35f, bottomY - notchDepth,
            cx - halfFlat - slope * 0.45f, bottomY,
            cx - halfFlat - slope, bottomY
        )
        // Bottom edge left to outer bottom-left corner
        path.lineTo(r, bottomY)
        // Bottom-left outer curve
        path.quadTo(0f, bottomY, 0f, bottomY - r)
        path.close()

        fillPaint.color = sheetColor
        fillPaint.setShadowLayer(4f * density, 0f, 2f * density, Color.argb(48, 0, 0, 0))
        canvas.drawPath(path, fillPaint)

        // Crisp subtle edge definition along the cutout & bottom curve
        shadowPaint.color = Color.argb(24, 0, 0, 0)
        shadowPaint.strokeWidth = 1f * density
        canvas.drawPath(path, shadowPaint)
    }
}

class PopSheetBackdropViewManager : SimpleViewManager<PopSheetBackdropView>() {
    override fun getName(): String = "ThaliPopSheetBackdrop"

    override fun createViewInstance(reactContext: ThemedReactContext): PopSheetBackdropView =
        PopSheetBackdropView(reactContext)

    @ReactProp(name = "sheetColor")
    fun setSheetColor(view: PopSheetBackdropView, color: String?) {
        view.setSheetColor(color)
    }
}
