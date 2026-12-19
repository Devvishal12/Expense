package com.devvishal12.expense_mobile

import io.flutter.embedding.android.FlutterActivity

class MainActivity : FlutterActivity() {
 override fun configureFlutterEngine(engine: io.flutter.embedding.engine.FlutterEngine) {
  super.configureFlutterEngine(engine)
  io.flutter.plugin.common.MethodChannel(engine.dartExecutor.binaryMessenger,"expense.login").setMethodCallHandler { _, result ->
   startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW,android.net.Uri.parse("https://expense-tracker-amber-five.vercel.app/dashboard/connect")))
   result.success(null)
  }
 }
}
