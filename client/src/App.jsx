import { Routes, Route } from 'react-router-dom';
import { Building, MessageSquare, PlusCircle, Home as HomeIcon, LayoutDashboard, ShieldCheck, UserRound } from 'lucide-react';
import SiteLayout from './components/layout/SiteLayout';
import DashboardLayout from './components/layout/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import Logo from './components/Logo';
import Home from './pages/Home';
import Search from './pages/Search';
import ListingDetail from './pages/ListingDetail';
import Saved from './pages/Saved';
import Account from './pages/Account';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';
import AgentDashboard from './pages/agent/Dashboard';
import ListingEditor from './pages/agent/ListingEditor';
import Enquiries from './pages/agent/Enquiries';
import AdminOverview from './pages/admin/Overview';
import AdminListings from './pages/admin/Listings';

const agentNav = [
  { to: '/agent', label: 'My listings', icon: Building, end: true },
  { to: '/agent/listings/new', label: 'Add listing', icon: PlusCircle },
  { to: '/agent/enquiries', label: 'Enquiries', icon: MessageSquare },
  { to: '/account', label: 'Account', icon: UserRound },
  { to: '/', label: 'Public site', icon: HomeIcon, end: true },
];
const adminNav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/listings', label: 'Listings', icon: ShieldCheck },
  { to: '/admin/enquiries', label: 'Enquiries', icon: MessageSquare },
  { to: '/', label: 'Public site', icon: HomeIcon, end: true },
];

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<Home />} />
          <Route path="search" element={<Search />} />
          <Route path="listing/:slug" element={<ListingDetail />} />
          <Route path="saved" element={<ProtectedRoute><Saved /></ProtectedRoute>} />
          <Route path="account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="agent" element={<ProtectedRoute roles={['agent', 'admin']}><DashboardLayout nav={agentNav} brand={<Logo light />} /></ProtectedRoute>}>
          <Route index element={<AgentDashboard />} />
          <Route path="listings/new" element={<ListingEditor />} />
          <Route path="listings/:id/edit" element={<ListingEditor />} />
          <Route path="enquiries" element={<Enquiries />} />
        </Route>
        <Route path="admin" element={<ProtectedRoute roles={['admin']}><DashboardLayout nav={adminNav} brand={<Logo light />} /></ProtectedRoute>}>
          <Route index element={<AdminOverview />} />
          <Route path="listings" element={<AdminListings />} />
          <Route path="enquiries" element={<Enquiries />} />
        </Route>
      </Routes>
    </>
  );
}
