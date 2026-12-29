// Arabic source string -> English. Keys are whole strings as they appear in the views.
// Rule: no key may match inside a word, and values (numbers, times, prices, phones)
// never pass through here - format.js renders those with an explicit locale.
export default {
  'الرئيسية': 'Home',
  'الخدمات': 'Services',
  'المواعيد': 'Appointments',
  'الفروع': 'Branches',
  'تسجيل الدخول': 'Sign in',
  'دخول': 'Sign in',
  'اطلب عرضاً': 'Request a demo',
  'تحدث معنا': 'Talk to us',
  'احجز عرضاً': 'Book a demo',
};
