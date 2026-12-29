import airports from '../data/airports';

export function todayISO() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

export function findAirport(code) {
  return airports.find(a => a.code === code) || null;
}

// Returns a message to show the customer, or '' when the search is complete.
export function flightSearchError({ from, to, date, returnDate, needsReturn }, isAr) {
  if (!from) return isAr ? 'اختر مدينة المغادرة من القائمة' : 'Select the departure city from the list';
  if (!to) return isAr ? 'اختر مدينة الوصول من القائمة' : 'Select the arrival city from the list';
  if (from.code === to.code) return isAr ? 'مدينة المغادرة والوصول لازم يكونوا مختلفين' : 'Departure and arrival must be different';
  if (!date) return isAr ? 'اختر تاريخ المغادرة' : 'Select the departure date';
  if (date < todayISO()) return isAr ? 'تاريخ المغادرة فات، اختر تاريخ جديد' : 'The departure date has passed';
  if (needsReturn && !returnDate) return isAr ? 'اختر تاريخ العودة، أو اختر ذهاب فقط' : 'Select the return date, or choose one way';
  if (needsReturn && returnDate < date) return isAr ? 'تاريخ العودة لازم يكون بعد المغادرة' : 'The return date must be after departure';
  return '';
}

export function flightSearchPath({ from, to, date, passengers }) {
  const params = new URLSearchParams({ from: from.code, to: to.code, date, ...passengers });
  return `/flights?${params}`;
}

export function readFlightSearch(params) {
  const count = (key, min, max) => Math.min(max, Math.max(min, parseInt(params.get(key), 10) || min));
  const adults = count('adults', 1, 9);
  const children = count('children', 0, 9 - adults);
  const infants = count('infants', 0, Math.min(adults, 9 - adults - children));
  const date = params.get('date') || '';
  return {
    from: findAirport(params.get('from')),
    to: findAirport(params.get('to')),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '',
    passengers: { adults, children, infants },
  };
}

// Call directly inside the click handler: browsers block new tabs opened later.
export function openResults(url) {
  const tab = window.open(url, '_blank');
  if (tab) tab.opener = null;
  else window.location.href = url;
}
