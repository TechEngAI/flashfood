import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import AuthModal from './components/AuthModal';
import Dashboard from './components/Dashboard';

import { AuthProvider, useAuth } from './contexts/AuthContext';
import MainLayout from './components/layout/MainLayout';
import Home from './pages/Home';
import MapPage from './pages/MapPage';
import WalletPage from './pages/WalletPage';
import ProfilePage from './pages/ProfilePage';
import ExplorePage from './pages/ExplorePage';
import Orders from './pages/Orders';
import VendorOrders from './pages/VendorOrders';
import RecyclerDashboard from './pages/RecyclerDashboard';
import FindRecyclers from './pages/FindRecyclers';

const PageWrapper = ({ children }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.3 }}
  >
    {children}
  </motion.div>
);

const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  return <PageWrapper>{children}</PageWrapper>;
};

const AppRoutes = () => {
  const { user, loginUser, logoutUser } = useAuth();
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const canRecycle = !!user && (Boolean(user.can_recycle) || Number(user.price_per_kg || 0) > 0);

  return (
    <>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<PageWrapper><Home user={user} onOpenAuth={() => setIsAuthOpen(true)} /></PageWrapper>} />
          <Route path="explore" element={<ProtectedRoute><ExplorePage user={user} onLogout={logoutUser} /></ProtectedRoute>} />
          <Route path="map" element={<ProtectedRoute><MapPage /></ProtectedRoute>} />
          <Route path="wallet" element={<ProtectedRoute><WalletPage /></ProtectedRoute>} />
          <Route path="profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="my-orders" element={<ProtectedRoute><Orders user={user} /></ProtectedRoute>} />
          <Route path="find-recyclers" element={
            user && (user.role === 'Consumer' || user.role === 'Vendor')
              ? <ProtectedRoute><FindRecyclers /></ProtectedRoute>
              : <Navigate to="/" replace />
          } />
          <Route path="vendor-orders" element={
            user && user.role === 'Vendor'
              ? <PageWrapper><VendorOrders user={user} /></PageWrapper>
              : <Navigate to="/" replace />
          } />
          <Route path="dashboard" element={
            user && user.role === 'Vendor'
              ? <PageWrapper><Dashboard user={user} onLogout={logoutUser} /></PageWrapper>
              : <Navigate to="/" replace />
          } />
          <Route path="recycler-dashboard" element={
            user && (user.role === 'RECYCLER' || canRecycle)
              ? <PageWrapper><RecyclerDashboard user={user} onLogout={logoutUser} /></PageWrapper>
              : <Navigate to="/" replace />
          } />
          <Route path="*" element={<Navigate to="/" />} />
        </Route>
      </Routes>
      {!user && (
        <AuthModal
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          onLoginSuccess={(userData, token) => loginUser(userData, token)}
        />
      )}
    </>
  );
};

const App = () => {
    return (
        <AuthProvider>
            <BrowserRouter>
                <AppRoutes />
            </BrowserRouter>
        </AuthProvider>
    );
};

export default App;
