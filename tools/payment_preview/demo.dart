import 'dart:js_interop';
import 'dart:convert';
import 'lib/payment.dart';
import 'lib/budget_red.dart';
@JS('paymentPreview')
external set preview(JSFunction f);
void main(){
 preview=((JSString input){
 final p=parsePayment(input.toDart);
 return jsonEncode(p==null?null:{'amount':p.paise,'label':inr(p.paise),'ref':p.localReference,'date':p.time==null?null:istDay(p.time!),'refund':p.direction==Direction.refund,'merchant':p.merchant}).toJS;
 }).toJS;
}
