package com.devvishal12.expense_mobile

import android.content.Intent
import android.net.Uri
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    override fun configureFlutterEngine(engine: FlutterEngine) {
        super.configureFlutterEngine(engine)
        MethodChannel(engine.dartExecutor.binaryMessenger, "expense.login")
            .setMethodCallHandler { call, result ->
                if (call.method != "open") {
                    result.notImplemented()
                    return@setMethodCallHandler
                }
                val site = "https://expense-tracker-amber-five.vercel.app"
                val destination = when (call.arguments as? String) {
                    "$site/mobile-sign-in?method=google" -> "$site/mobile-sign-in?method=google"
                    "$site/mobile-sign-in?method=phone" -> "$site/mobile-sign-in?method=phone"
                    else -> "$site/dashboard/connect"
                }
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(destination)))
                result.success(null)
            }
    }
}
