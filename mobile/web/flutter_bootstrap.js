{{flutter_js}}
{{flutter_build_config}}
window.addEventListener("flutter-first-frame",()=>document.getElementById('wait')?.remove());
_flutter.loader.load({
 config:{hostElement:document.querySelector('#app'),canvasKitBaseUrl:'canvaskit/'}
});
