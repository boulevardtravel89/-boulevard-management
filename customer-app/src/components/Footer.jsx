import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Facebook, Instagram, MessageCircle } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';

export default function Footer() {
  const { t } = useLang();

  return (
    <footer className="bg-slate-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-xl gradient-brand flex items-center justify-center">
                <span className="text-white font-black text-lg tracking-tighter">BT</span>
              </div>
              <div>
                <h3 className="text-lg font-bold">Boulevard</h3>
                <p className="text-[10px] text-blue-300 -mt-1">TRAVELS</p>
              </div>
            </div>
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
              <li className="flex items-center gap-2 text-slate-400">
                <Phone className="w-4 h-4 text-brand-400" />
                <span dir="ltr">+20 100 000 0000</span>
              </li>
              <li className="flex items-center gap-2 text-slate-400">
                <MessageCircle className="w-4 h-4 text-green-400" />
                <span>{t('whatsappAvailable')}</span>
              </li>
              <li className="flex items-center gap-2 text-slate-400">
                <Mail className="w-4 h-4 text-brand-400" />
                <span>info@boulevardtravels.com</span>
              </li>
              <li className="flex items-center gap-2 text-slate-400">
                <MapPin className="w-4 h-4 text-brand-400" />
                <span>{t('city')}</span>
              </li>
            </ul>
            <div className="flex gap-3 mt-4">
              <a href="#" className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center hover:bg-brand-700 transition-colors">
                <Facebook className="w-4 h-4" />
              </a>
              <a href="#" className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center hover:bg-pink-600 transition-colors">
                <Instagram className="w-4 h-4" />
              </a>
              <a href="#" className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center hover:bg-green-600 transition-colors">
                <MessageCircle className="w-4 h-4" />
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
