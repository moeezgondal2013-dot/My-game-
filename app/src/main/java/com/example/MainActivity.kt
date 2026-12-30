package com.example

import android.annotation.SuppressLint
import android.content.Context
import android.content.SharedPreferences
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.hardware.display.DisplayManager
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.Display
import android.view.Surface
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.example.ui.theme.MyApplicationTheme

private const val PREFS_NAME = "mg_m2_motorway_prefs"
private const val KEY_SAVE = "game_save_json"

class MainActivity : ComponentActivity(), SensorEventListener {
  private var webViewRef: WebView? = null
  private var sensorManager: SensorManager? = null
  private var accelSensor: Sensor? = null
  private var filteredTilt = 0f

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    volumeControlStream = android.media.AudioManager.STREAM_MUSIC
    enableEdgeToEdge()
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    hideSystemBars()

    sensorManager = getSystemService(Context.SENSOR_SERVICE) as? SensorManager
    accelSensor = sensorManager?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)

    setContent {
      MyApplicationTheme {
        GameHostScreen(
          onWebViewReady = { webViewRef = it },
          onTiltToggle = { tiltActive = it },
          onBackFallback = { finish() }
        )
      }
    }
  }

  private fun hideSystemBars() {
    WindowCompat.setDecorFitsSystemWindows(window, false)
    val controller = WindowInsetsControllerCompat(window, window.decorView)
    controller.systemBarsBehavior =
      WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    controller.hide(WindowInsetsCompat.Type.systemBars())
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) hideSystemBars()
  }

  override fun onResume() {
    super.onResume()
    accelSensor?.let {
      sensorManager?.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME)
    }
  }

  override fun onPause() {
    super.onPause()
    sensorManager?.unregisterListener(this)
  }

  @Volatile private var tiltActive = false

  override fun onSensorChanged(event: SensorEvent?) {
    if (!tiltActive) return
    val wv = webViewRef ?: return
    if (event?.sensor?.type != Sensor.TYPE_ACCELEROMETER) return
    val displayRotation =
      getSystemService(DisplayManager::class.java)
        ?.getDisplay(Display.DEFAULT_DISPLAY)?.rotation ?: Surface.ROTATION_0
    // Remap horizontal steering axis properly across all landscape rotations
    val rawTilt = when (displayRotation) {
      Surface.ROTATION_90 -> -event.values[1]
      Surface.ROTATION_270 -> event.values[1]
      Surface.ROTATION_180 -> event.values[0]
      else -> -event.values[0]
    }
    val norm = (rawTilt / 4.2f).coerceIn(-1f, 1f)
    filteredTilt = filteredTilt * 0.8f + norm * 0.2f
    val js = "window.onDeviceTilt && window.onDeviceTilt(${filteredTilt});"
    wv.post { wv.evaluateJavascript(js, null) }
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
}

private class AndroidGameBridge(
  private val context: Context,
  private val prefs: SharedPreferences,
  private val onTiltToggle: (Boolean) -> Unit
) {
  @JavascriptInterface
  fun saveState(json: String) {
    prefs.edit().putString(KEY_SAVE, json).apply()
  }

  @JavascriptInterface
  fun loadState(): String {
    return prefs.getString(KEY_SAVE, "") ?: ""
  }

  @JavascriptInterface
  fun setTiltEnabled(enabled: Boolean) {
    onTiltToggle(enabled)
  }

  @JavascriptInterface
  fun exitGame() {
    (context as? android.app.Activity)?.finish()
  }

  @JavascriptInterface
  fun vibrate(ms: Long) {
    val duration = ms.coerceIn(10L, 250L)
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val vm = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
        vm?.defaultVibrator?.vibrate(
          VibrationEffect.createOneShot(duration, VibrationEffect.DEFAULT_AMPLITUDE)
        )
      } else {
        @Suppress("DEPRECATION")
        val v = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          v?.vibrate(VibrationEffect.createOneShot(duration, VibrationEffect.DEFAULT_AMPLITUDE))
        } else {
          @Suppress("DEPRECATION")
          v?.vibrate(duration)
        }
      }
    } catch (_: Exception) {
    }
  }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
private fun GameHostScreen(
  onWebViewReady: (WebView?) -> Unit,
  onTiltToggle: (Boolean) -> Unit,
  onBackFallback: () -> Unit
) {
  val context = LocalContext.current
  val lifecycleOwner = LocalLifecycleOwner.current
  val prefs = remember { context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE) }
  val gameDesc = context.getString(R.string.cd_game_view)

  var webViewKey by remember { mutableIntStateOf(0) }
  var recoveryCount by remember { mutableIntStateOf(0) }

  val webView = remember(webViewKey) {
    WebView(context).apply {
      setLayerType(View.LAYER_TYPE_HARDWARE, null)
      setBackgroundColor(android.graphics.Color.parseColor("#06130F"))
      isHorizontalScrollBarEnabled = false
      isVerticalScrollBarEnabled = false
      overScrollMode = View.OVER_SCROLL_NEVER
      isLongClickable = false
      setOnLongClickListener { true }
      isHapticFeedbackEnabled = true
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
      }
      settings.apply {
        javaScriptEnabled = true
        domStorageEnabled = true
        allowFileAccess = true
        allowContentAccess = true
        mediaPlaybackRequiresUserGesture = false
        useWideViewPort = true
        loadWithOverviewMode = true
        setSupportZoom(false)
        builtInZoomControls = false
        displayZoomControls = false
        cacheMode = WebSettings.LOAD_DEFAULT
      }
      addJavascriptInterface(AndroidGameBridge(context, prefs, onTiltToggle), "AndroidBridge")
      webChromeClient = WebChromeClient()
      webViewClient = object : WebViewClient() {
        override fun onRenderProcessGone(
          view: WebView?,
          detail: RenderProcessGoneDetail?
        ): Boolean {
          view?.post {
            if (recoveryCount < 3) {
              recoveryCount += 1
              webViewKey += 1
            } else {
              onBackFallback()
            }
          }
          return true
        }
      }
      loadUrl("file:///android_asset/www/index.html")
    }
  }

  DisposableEffect(lifecycleOwner, webView) {
    onWebViewReady(webView)
    val observer = LifecycleEventObserver { _, event ->
      when (event) {
        Lifecycle.Event.ON_RESUME -> webView.onResume()
        Lifecycle.Event.ON_PAUSE -> webView.onPause()
        else -> Unit
      }
    }
    lifecycleOwner.lifecycle.addObserver(observer)
    onDispose {
      lifecycleOwner.lifecycle.removeObserver(observer)
      onWebViewReady(null)
      try {
        webView.stopLoading()
        webView.destroy()
      } catch (_: Exception) {
      }
    }
  }

  BackHandler {
    try {
      webView.evaluateJavascript("window.handleAndroidBack ? window.handleAndroidBack() : false") { res ->
        if (res != "true") {
          onBackFallback()
        }
      }
    } catch (_: Exception) {
      onBackFallback()
    }
  }

  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(Color(0xFF06130F))
      .semantics { contentDescription = gameDesc }
  ) {
    key(webViewKey) {
      AndroidView(
        factory = { webView },
        modifier = Modifier.fillMaxSize()
      )
    }
  }
}
