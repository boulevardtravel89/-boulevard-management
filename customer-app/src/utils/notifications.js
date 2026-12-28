const OWNER_EMAIL = 'boulevardtravel89@gmail.com';
const EMAILJS_SERVICE = 'service_boulevard';
const EMAILJS_TEMPLATE = 'template_booking';
const EMAILJS_PUBLIC_KEY = 'boulevard_notify';

let emailjsLoaded = false;

function loadEmailJS() {
  if (emailjsLoaded) return Promise.resolve();
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
    script.onload = () => {
      emailjsLoaded = true;
      resolve();
    };
    script.onerror = () => resolve();
    document.head.appendChild(script);
  });
}

export async function sendBookingNotification(booking) {
  const { passenger, item, price, id, type } = booking;

  const whatsappMsg = encodeURIComponent(
    `*حجز جديد - بوليفارد ترافلز* 🛫\n\n` +
    `رقم الحجز: ${id}\n` +
    `النوع: ${type === 'flight' ? 'طيران' : type === 'hotel' ? 'فندق' : 'نقل'}\n` +
    `الاسم: ${passenger.firstName} ${passenger.lastName}\n` +
    `الهاتف: ${passenger.phone}\n` +
    `البريد: ${passenger.email}\n` +
    `جواز السفر: ${passenger.passport || 'غير محدد'}\n` +
    (item?.from ? `الرحلة: ${item.from} → ${item.to}\n` : '') +
    (item?.name ? `الخدمة: ${item.name}\n` : '') +
    `المبلغ: ${(price || 0).toLocaleString()} ج.م\n` +
    `التاريخ: ${new Date().toLocaleString('ar-EG')}`
  );

  const notificationData = {
    id,
    type,
    passenger: { ...passenger },
    item: { ...item },
    price,
    timestamp: new Date().toISOString(),
    whatsappLink: `https://wa.me/+2${passenger.phone.replace(/\D/g, '')}`,
  };

  saveNotification(notificationData);

  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('حجز جديد! 🛫', {
      body: `${passenger.firstName} ${passenger.lastName} - ${(price || 0).toLocaleString()} ج.م`,
      icon: '/icon-192.png',
    });
  } else if ('Notification' in window && Notification.permission !== 'denied') {
    Notification.requestPermission();
  }

  return notificationData;
}

function saveNotification(data) {
  try {
    const notifications = JSON.parse(localStorage.getItem('boulevard-notifications') || '[]');
    notifications.unshift(data);
    localStorage.setItem('boulevard-notifications', JSON.stringify(notifications.slice(0, 100)));
  } catch {}
}

export function getNotifications() {
  try {
    return JSON.parse(localStorage.getItem('boulevard-notifications') || '[]');
  } catch {
    return [];
  }
}

export function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission !== 'denied') {
    Notification.requestPermission();
  }
}
