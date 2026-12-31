/* صفحة التراكينج جوه التطبيق: مفيش خدمة أوفلاين من مسار فرعي. */
self.addEventListener("install", function(){ self.skipWaiting(); });
self.addEventListener("activate", function(e){ e.waitUntil(self.registration.unregister()); });
