import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Facebook, Instagram, MessageCircle } from 'lucide-react';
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
                <a href="https://wa.me/201036889092" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-slate-400 hover:text-green-400 transition-colors">
                  <MessageCircle className="w-4 h-4 text-green-400" />
                  <span>WhatsApp</span>
                </a>
              </li>
              <li>
                <a href="https://www.instagram.com/boulevard_travel00" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-slate-400 hover:text-pink-400 transition-colors">
                  <Instagram className="w-4 h-4 text-pink-400" />
                  <span>Instagram</span>
                </a>
              </li>
              <li>
                <a href="https://www.facebook.com/share/1CN5vdNchv/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-slate-400 hover:text-blue-400 transition-colors">
                  <Facebook className="w-4 h-4 text-blue-400" />
                  <span>Facebook</span>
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
