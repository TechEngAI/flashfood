import React, { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Wallet } from 'lucide-react';
import BottomNav from './BottomNav';
import { useAuth } from '../../contexts/AuthContext';

const MainLayout = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, refreshUser } = useAuth();
    const canRecycle = !!user && (Boolean(user.can_recycle) || Number(user.price_per_kg || 0) > 0);

    const hideBottomNav = location.pathname === '/' && !user;

    useEffect(() => {
        if (user) {
            refreshUser();
        }
    }, [location.pathname]); // Refresh user on navigation to keep balance synced

    return (
        <div className="min-h-screen bg-gray-50 font-sans text-gray-900 flex flex-col">
            {user && (
                <div className="sticky top-0 z-50 bg-white shadow-sm border-b border-gray-200 px-4 py-3 flex justify-between items-center">
                    <div className="font-bold text-xl cursor-pointer flex items-center" onClick={() => navigate('/')}>
                        Flash<span className="text-green-600">Food</span>
                    </div>
                    <div className="flex items-center gap-3">
                        {user.role === 'Vendor' && (
                            <button 
                                onClick={() => navigate('/vendor-orders')} 
                                className="text-sm font-bold text-gray-700 hover:text-green-600 transition-colors mx-2"
                            >
                                My Deliveries
                            </button>
                        )}
                        {user.role === 'Consumer' && (
                            <button 
                                onClick={() => navigate('/my-orders')} 
                                className="text-sm font-bold text-gray-700 hover:text-green-600 transition-colors mx-2"
                            >
                                My Orders
                            </button>
                        )}
                        {canRecycle && (
                            <button 
                                onClick={() => navigate('/recycler-dashboard')} 
                                className="text-sm font-bold text-gray-700 hover:text-green-600 transition-colors mx-2"
                            >
                                My Pickups
                            </button>
                        )}
                        <div 
                            className="flex items-center space-x-2 bg-black px-4 py-2 rounded-full cursor-pointer hover:bg-gray-900 transition border border-gray-800 shadow-sm"
                            onClick={() => navigate('/wallet')}
                        >
                            <Wallet size={18} color="#00FF00" />
                            <span className="font-mono font-bold text-sm tracking-widest" style={{ color: '#00FF00' }}>
                                ₦{user.wallet_balance?.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2}) || '0.00'}
                            </span>
                        </div>
                    </div>
                </div>
            )}
            
            {/* Main content area */}
            <main className="flex-grow md:pb-0 pb-20">
                <Outlet />
            </main>

            {/* Mobile Bottom Navigation */}
            {!hideBottomNav && <BottomNav />}
        </div>
    );
};

export default MainLayout;
