import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Facebook, Instagram, MessageCircle, Music2 } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import Logo from './Logo';

export default function Footer() {
  const { t } = useLang();

  return (
    <footer className="bg-slate-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <Logo light className="h-20 mb-4" />
            <p className="text-slate-400 text-sm leading-relaxed">
              {t('footerDesc')}
            </p>
          </div>

          <div>
            <h4 className="font-bold mb-4 text-white">{t('ourServices')}</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/flights" className="text-slate-400 hover:text-white transition-colors">{t('flightBooking')}</Link></li>
              <li><Link to="/hotels" className="text-slate-400 hover:text-white transition-colors">{t('hotelBooking')}</Link></li>
              <li><Link to="/visas" className="text-slate-400 hover:text-white transition-colors">{t('visaServices')}</Link></li>
              <li><Link to="/packages" className="text-slate-400 hover:text-white transition-colors">{t('travelPackages')}</Link></li>
              <li><Link to="/destinations" className="text-slate-400 hover:text-white transition-colors">{t('touristDest')}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold mb-4 text-white">{t('quickLinks')}</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about" className="text-slate-400 hover:text-white transition-colors">{t('aboutBoulevard')}</Link></li>
              <li><Link to="/contact" className="text-slate-400 hover:text-white transition-colors">{t('contactUs')}</Link></li>
              <li><Link to="/terms" className="text-slate-400 hover:text-white transition-colors">{t('terms')}</Link></li>
              <li><Link to="/privacy" className="text-slate-400 hover:text-white transition-colors">{t('privacy')}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold mb-4 text-white">{t('contactUs')}</h4>
            <ul className="space-y-3 text-sm">
              <li>
                <a href="tel:+201036889092" className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors">
                  <Phone className="w-4 h-4 text-brand-400" />
                  <span dir="ltr">+20 103 688 9092</span>
                </a>
              </li>
              <li>
                <a href="mailto:info@boulevardtravels.com" className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors">
                  <Mail className="w-4 h-4 text-brand-400" />
                  <span>info@boulevardtravels.com</span>
                </a>
              </li>
              <li className="flex items-center gap-2 text-slate-400">
                <MapPin className="w-4 h-4 text-brand-400" />
                <span>Egypt</span>
              </li>
            </ul>
            <div className="flex gap-3 mt-5">
              <a href="https://www.instagram.com/boulevard_travel00" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 flex items-center justify-center hover:opacity-80 transition-opacity">
                <Instagram className="w-5 h-5 text-white" />
              </a>
              <a href="https://www.facebook.com/share/1CN5vdNchv/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center hover:bg-blue-500 transition-colors">
                <Facebook className="w-5 h-5 text-white" />
              </a>
              <a href="https://www.tiktok.com/@travel.tourism7" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-lg bg-black flex items-center justify-center hover:bg-slate-800 transition-colors">
                <Music2 className="w-5 h-5 text-white" />
              </a>
              <a href="https://wa.me/201036889092" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-lg bg-[#25D366] flex items-center justify-center hover:bg-[#1ebe5a] transition-colors">
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-slate-500 text-sm">
            © {new Date().getFullYear()} Boulevard Travels. {t('allRightsReserved')}
          </p>
          <div className="flex items-center gap-2 text-slate-500 text-xs">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            {t('onlineNow')}
          </div>
        </div>
      </div>
    </footer>
  );
}
