// Travelpayouts Affiliate Integration
// Replace PARTNER_ID with your actual Travelpayouts marker/partner ID
const PARTNER_ID = '627296';

// Flight search - redirects to real booking with your affiliate commission
export function searchFlightLink({ from, to, date, returnDate, adults = 1, children = 0, infants = 0, cabinClass = 'economy', stops = 'any' }) {
  const departDate = date ? date.replace(/-/g, '') : '';
  const retDate = returnDate ? returnDate.replace(/-/g, '') : '';
  const route = `${from}${departDate}${to}${retDate}`;
  const totalPassengers = adults + children + infants;
  const searchUrl = `https://www.aviasales.com/search/${route}${totalPassengers}`;
  return `https://tp.media/r?marker=${PARTNER_ID}&p=4114&u=${encodeURIComponent(searchUrl)}`;
}

// Hotel search - redirects to real hotel booking with your affiliate commission
export function searchHotelLink({ city, checkIn, checkOut, guests = 2 }) {
  const params = new URLSearchParams({
    marker: PARTNER_ID,
    p: '4132',
    u: `https://search.hotellook.com/hotels?destination=${encodeURIComponent(city)}&checkIn=${checkIn}&checkOut=${checkOut}&adults=${guests}`
  });
  return `https://tp.media/r?${params}`;
}

// Direct hotel booking link
export function hotelBookingLink(hotelName, city) {
  return `https://tp.media/r?marker=${PARTNER_ID}&p=4132&u=https%3A%2F%2Fsearch.hotellook.com%2Fhotels%3Fdestination%3D${encodeURIComponent(city)}`;
}

// Airport transfer link
export function transferLink({ from, to }) {
  return `https://tp.media/r?marker=${PARTNER_ID}&p=2074&u=https%3A%2F%2Fkiwitaxi.com`;
}

// Car rental link
export function carRentalLink(city) {
  return `https://tp.media/r?marker=${PARTNER_ID}&p=7584&u=https%3A%2F%2Fwww.rentalcars.com`;
}

// IATA airport codes mapping for search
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
