// Travelpayouts partner ID (marker) from the owner's dashboard. The Drive script in index.html uses
// a separate per-project number, so it is not expected to match this one.
const PARTNER_ID = '831936';

function formatDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  return parts[2] + parts[1]; // DDMM format for Aviasales
}

const CABIN_CODES = { business: 'c', first: 'f' }; // economy has no letter

export function searchFlightLink({ from, to, date, returnDate, adults = 1, children = 0, infants = 0, cabinClass = 'economy' }) {
  const departDate = formatDate(date);
  const retDate = formatDate(returnDate);
  // Cabin letter, then one digit each for adults, children and infants
  const travellers = `${CABIN_CODES[cabinClass] || ''}${adults}${children}${infants}`;
  const route = retDate
    ? `${from}${departDate}${to}${retDate}${travellers}`
    : `${from}${departDate}${to}${travellers}`;
  return `https://www.aviasales.com/search/${route}?marker=${PARTNER_ID}`;
}

export function searchHotelLink({ city, checkIn, checkOut, guests = 2 }) {
  return `https://search.hotellook.com/hotels?destination=${encodeURIComponent(city)}&checkIn=${checkIn}&checkOut=${checkOut}&adults=${guests}&marker=${PARTNER_ID}`;
}

export function hotelBookingLink(hotelName, city) {
  return `https://search.hotellook.com/hotels?destination=${encodeURIComponent(city)}&marker=${PARTNER_ID}`;
}

export function transferLink({ from, to }) {
  return `https://tp.media/r?marker=${PARTNER_ID}&p=2074&u=https%3A%2F%2Fkiwitaxi.com`;
}

export function carRentalLink(city) {
  return `https://tp.media/r?marker=${PARTNER_ID}&p=7584&u=https%3A%2F%2Fwww.rentalcars.com`;
}

export const cityToIATA = {
  'القاهرة': 'CAI', 'Cairo': 'CAI',
  'دبي': 'DXB', 'Dubai': 'DXB',
  'الرياض': 'RUH', 'Riyadh': 'RUH',
  'جدة': 'JED', 'Jeddah': 'JED',
  'إسطنبول': 'IST', 'Istanbul': 'IST',
  'لندن': 'LHR', 'London': 'LHR',
  'باريس': 'CDG', 'Paris': 'CDG',
  'الدوحة': 'DOH', 'Doha': 'DOH',
  'أبوظبي': 'AUH', 'Abu Dhabi': 'AUH',
  'شرم الشيخ': 'SSH', 'Sharm El Sheikh': 'SSH',
  'الغردقة': 'HRG', 'Hurghada': 'HRG',
  'كوالالمبور': 'KUL', 'Kuala Lumpur': 'KUL',
  'بانكوك': 'BKK', 'Bangkok': 'BKK',
  'المنامة': 'BAH', 'Manama': 'BAH',
  'الكويت': 'KWI', 'Kuwait': 'KWI',
  'عمّان': 'AMM', 'Amman': 'AMM',
  'بيروت': 'BEY', 'Beirut': 'BEY',
};

export function isConfigured() {
  return PARTNER_ID !== 'REPLACE_WITH_YOUR_ID';
}
