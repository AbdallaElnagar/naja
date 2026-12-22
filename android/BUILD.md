# بناء تطبيق الأندرويد (TWA + ويدجت)

الحزمة `app.naja`. الملف المنشور: `public/download/naja-<versionName>.apk`.

## المتطلبات
- JDK 17: `/workspace/toolchain/jdk17`
- Android SDK: `/workspace/toolchain/sdk` (platforms/android-34، build-tools/34.0.0)
- Gradle 8.7: `/workspace/toolchain/gradle-8.7`
- keystore: `android/naja-release.jks` (خارج git) وكلمة سرّه في الـvault باسم
  «NAJA Android keystore (naja-release.jks)».

## البناء
```sh
cd android
export JAVA_HOME=/workspace/toolchain/jdk17
export ANDROID_HOME=/workspace/toolchain/sdk ANDROID_SDK_ROOT=$ANDROID_HOME
export NAJA_KEYSTORE_PASSWORD="$(cat .keystore-password)"
/workspace/toolchain/gradle-8.7/bin/gradle assembleRelease --no-daemon
```
الناتج: `app/build/outputs/apk/release/app-release.apk`.

البناء على قرص محلي أسرع بكتير من /workspace (FUSE): انسخ المشروع لـ`/tmp` وابني هناك.

## إصدار جديد (تحديث فوق القديم)
1. زوّد `versionCode` و`versionName` في `android/app/build.gradle`.
2. ابني بنفس الـkeystore (نفس البصمة) — من غيره الموبايل يرفض التحديث.
3. انسخ الـAPK لـ`public/download/naja-<versionName>.apk` وحدّث الاسم والإصدار والحجم
   و SHA-256 في `app/download/page.tsx`.
4. `aapt2 dump badging` على الملف للتأكد من versionCode، و`apksigner verify --print-certs`
   للتأكد إن البصمة لسه `BF:94:BB:…:C2:97` (نفس اللي في `public/.well-known/assetlinks.json`).

## اختبار تطابق الحساب مع الموقع
`PrayerCalc` لازم يطلع نفس أرقام `lib/prayer.ts` (adhan-js). المقارنة:
- جافا: compile برنامج صغير يستدعي `app.naja.PrayerCalc.times(...)` مع `adhan-1.2.1.jar`.
- نود: سكربت يستورد `adhan` ويحسب نفس الأيام/الإحداثيات/الطريقة.
- شغّل الاتنين بـ`TZ=Africa/Cairo` و`diff`. آخر مرة: 3 طرق × 5 أيام × 6 مواقيت = 90 قيمة متطابقة.
