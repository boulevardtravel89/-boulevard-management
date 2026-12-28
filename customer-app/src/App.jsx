import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowRight, Home as HomeIcon, RotateCw } from 'lucide-react';
import { LanguageProvider } from './contexts/LanguageContext';
import { AuthProvider } from './contexts/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import PromoBanner from './components/PromoBanner';
import Home from './pages/Home';
import Flights from './pages/Flights';
import Hotels from './pages/Hotels';
import Visas from './pages/Visas';
import Destinations from './pages/Destinations';
import Packages from './pages/Packages';
import Profile from './pages/Profile';
import Login from './pages/Login';
import Register from './pages/Register';
import Transfers from './pages/Transfers';
import Admin from './pages/Admin';
import AIChatBot from './components/AIChatBot';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function PWAControls() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isPWA, setIsPWA] = useState(false);

  useEffect(() => {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches
      || window.matchMedia('(display-mode: minimal-ui)').matches
      || window.navigator.standalone === true;
    setIsPWA(isStandalone);
  }, []);

  if (!isPWA || location.pathname === '/') return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] bg-slate-800 text-white flex items-center h-8 px-3 gap-1">
      <button onClick={() => navigate(-1)} className="p-1 hover:bg-white/10 rounded" title="رجوع">
        <ArrowRight className="w-4 h-4" />
      </button>
      <button onClick={() => navigate('/')} className="p-1 hover:bg-white/10 rounded" title="الرئيسية">
        <HomeIcon className="w-4 h-4" />
      </button>
      <button onClick={() => window.location.reload()} className="p-1 hover:bg-white/10 rounded" title="تحديث">
        <RotateCw className="w-4 h-4" />
      </button>
      <span className="text-xs text-slate-400 mr-auto truncate">Boulevard Travels</span>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
    <LanguageProvider>
      <div className="min-h-screen font-arabic">
        <PWAControls />
        <PromoBanner />
        <ScrollToTop />
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/flights" element={<Flights />} />
          <Route path="/hotels" element={<Hotels />} />
          <Route path="/visas" element={<Visas />} />
          <Route path="/destinations" element={<Destinations />} />
          <Route path="/destinations/:id" element={<Destinations />} />
          <Route path="/packages" element={<Packages />} />
          <Route path="/packages/:id" element={<Packages />} />
          <Route path="/transfers" element={<Transfers />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Routes>
        <Footer />
        <AIChatBot />
      </div>
    </LanguageProvider>
    </AuthProvider>
  );
}
