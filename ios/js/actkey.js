/* نسخة «البوابة فقط»: مفيش أي مفتاح تفعيل جوّه الحزمة.
   التفعيل بيتحقق منه على بوابة Apps Script على حساب محمود، والبورتال هي اللي
   بترجّع مفتاح الفيد بعد ما تتأكد من كود الجهاز + الـPIN.
   NDF_GATE_URLS: قائمة عناوين بتتجرّب بالترتيب — لو الرابط اتغير (نشر جديد)
   بنحط الجديد الأول والقديم بعده، فالأجهزة القديمة ما بتقفش. */
window.NDF_GATE_URLS = [
  "https://script.google.com/macros/s/AKfycbwlDzHYRngkLJG8GpVjNkhnz8Yyey3NaZ_MU2p7zZF3FM8EjyN6-_uvT-4_P3Z-ISUa9w/exec",
  "https://script.google.com/macros/s/AKfycbwAzS2BaBRn_tLIi4o1gSqt1ZLnOvtRN4VrPQuu-SAA9bQJ21slwyQxsJUM-R85CnyUTw/exec"
];
window.NDF_GATE_URL = window.NDF_GATE_URLS[0];
window.NDF_ALLOW_EMBEDDED_FALLBACK = false;
