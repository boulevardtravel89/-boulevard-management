import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { useLanguage } from './contexts/LanguageContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import ClientForm from './pages/ClientForm';
import ClientDetails from './pages/ClientDetails';
import FollowUps from './pages/FollowUps';
import Chat from './pages/Chat';
import Team from './pages/Team';
import Accounts from './pages/Accounts';
import Settings from './pages/Settings';
import Inbox from './pages/Inbox';
import Automations from './pages/Automations';
import ContentScheduler from './pages/ContentScheduler';
import Cashier from './pages/Cashier';
import Payments from './pages/Payments';
import Invoice from './pages/Invoice';
import SpyChat from './pages/SpyChat';
import ClientRegistry from './pages/ClientRegistry';
import PriceList from './pages/PriceList';
import DailyReceipts from './pages/DailyReceipts';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', color: '#718096' }}>{t('loading')}</div>;
  if (!user) return <Navigate to="/login" />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register/:inviteCode" element={<Register />} />
      <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="clients" element={<Clients />} />
        <Route path="clients/new" element={<ClientForm />} />
        <Route path="clients/:id" element={<ClientDetails />} />
        <Route path="clients/:id/edit" element={<ClientForm />} />
        <Route path="followups" element={<FollowUps />} />
        <Route path="chat" element={<Chat />} />
        <Route path="chat/:userId" element={<Chat />} />
        <Route path="team" element={<Team />} />
        <Route path="accounts" element={<Accounts />} />
        <Route path="inbox" element={<Inbox />} />
        <Route path="automations" element={<Automations />} />
        <Route path="content" element={<ContentScheduler />} />
        <Route path="cashier" element={<Cashier />} />
        <Route path="payments" element={<Payments />} />
        <Route path="invoice/:clientId" element={<Invoice />} />
        <Route path="client-registry" element={<ClientRegistry />} />
        <Route path="spy-chat" element={<SpyChat />} />
        <Route path="spy-chat/:employeeId" element={<SpyChat />} />
        <Route path="spy-chat/:employeeId/:otherUserId" element={<SpyChat />} />
        <Route path="price-list" element={<PriceList />} />
        <Route path="receipts" element={<DailyReceipts />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}
