// Enumerated values are stored as stable codes and rendered through these maps.
// A label is never written to the database: the reader's language is decided at render.
export const BOOKING_STATUS = { waiting: 'في الانتظار', confirmed: 'مؤكد', completed: 'مكتمل', cancelled: 'ملغي', no_show: 'لم يحضر' };
export const BOOKING_SOURCE = { website: 'الموقع', app: 'التطبيق', whatsapp: 'واتساب', dashboard: 'لوحة التحكم' };
export const PAY_KIND = { payment: 'دفعة', deposit: 'عربون' };
export const PAY_METHOD = { card: 'فيزا', cash: 'كاش', wallet: 'محفظة' };
export const PAY_STATUS = { paid: 'مدفوع', failed: 'فشل', refunded: 'مسترد' };
export const REMINDER_CHANNEL = { sms: 'رسالة SMS', whatsapp: 'واتساب' };
export const REMINDER_STATUS = { scheduled: 'مجدول', sent: 'مرسل' };
export const REVIEW_STATUS = { pending: 'معلق', published: 'منشور' };
export const WAITLIST_STATUS = { waiting: 'منتظر', contacted: 'تم التواصل', converted: 'تحول لحجز' };
export const WAITLIST_WINDOW = { morning: 'صباحي', afternoon: 'بعد الظهر', evening: 'مسائي', any: 'أي وقت' };
export const MESSAGE_CHANNEL = { whatsapp: 'واتساب', call: 'اتصال', website: 'الموقع' };
export const MESSAGE_STATUS = { new: 'جديد', read: 'مقروء', replied: 'تم الرد' };

// Unknown values pass through unchanged rather than being guessed at.
export const label = (map, code) => map[code] || code;
