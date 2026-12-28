import { Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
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

export default function App() {
  return (
    <AuthProvider>
    <LanguageProvider>
      <div className="min-h-screen font-arabic">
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
