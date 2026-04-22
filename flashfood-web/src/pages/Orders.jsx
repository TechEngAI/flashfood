import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle, Clock, ExternalLink, Package } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Orders = () => {
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('active');

    const normalizeStatus = (status) => String(status || '').toUpperCase();
    const isExpiringSoon = (expiryTime) => {
        if (!expiryTime) return false;
        const now = new Date();
        const expiry = new Date(expiryTime);
        const msRemaining = expiry.getTime() - now.getTime();
        return msRemaining > 0 && msRemaining <= 5 * 60 * 1000;
    };

    useEffect(() => {
        const fetchOrders = async () => {
            setLoading(true);
            const token = sessionStorage.getItem('access_token');

            try {
                const ordersRes = await fetch('http://localhost:8000/api/orders/me', {
                    headers: { Authorization: `Bearer ${token}` }
                });

                if (ordersRes.ok) {
                    setOrders(await ordersRes.json());
                }
            } catch (error) {
                console.error('Failed to fetch orders', error);
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, []);

    const activeOrders = orders.filter((order) => normalizeStatus(order.status) === 'RESERVED');
    const historyOrders = orders.filter((order) => ['COMPLETED', 'EXPIRED'].includes(normalizeStatus(order.status)));

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-green-500 border-t-transparent"></div>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto px-4 py-8">
            <button
                onClick={() => navigate(-1)}
                className="flex items-center text-gray-900 font-bold hover:text-black mb-6 transition"
            >
                <ArrowLeft size={20} className="mr-2" />
                Back
            </button>

            <h1 className="text-3xl font-black tracking-tight text-gray-900 mb-2">My Orders</h1>
            <p className="text-gray-500 mb-6 font-medium">
                Active orders are your currently reserved meals. History shows completed orders after vendor verification.
            </p>

            <div className="flex space-x-2 mb-8 bg-gray-100 p-1 rounded-xl">
                <button
                    onClick={() => setActiveTab('active')}
                    className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition ${
                        activeTab === 'active'
                            ? 'bg-white text-gray-900 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    Active
                </button>
                <button
                    onClick={() => setActiveTab('history')}
                    className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition ${
                        activeTab === 'history'
                            ? 'bg-white text-gray-900 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    History
                </button>
            </div>

            {activeTab === 'active' ? (
                <section>
                    <div className="flex items-center space-x-2 mb-4">
                        <Clock className="text-blue-600" size={24} />
                        <h2 className="text-xl font-bold tracking-tight text-gray-900">Active Orders</h2>
                    </div>

                    {activeOrders.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center shadow-sm">
                            <Package className="mx-auto text-gray-300 mb-3" size={48} />
                            <p className="text-gray-900 font-bold tracking-wide">No active reservations. Find fresh food near you!</p>
                            <button
                                onClick={() => navigate('/explore')}
                                className="mt-4 bg-brand-green text-white px-5 py-3 rounded-xl font-black hover:bg-emerald-700 transition-colors"
                            >
                                Go to Marketplace
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {activeOrders.map((order) => {
                                const canShowMap = order.delivery_lat != null && order.delivery_lng != null;
                                const expiringSoon = isExpiringSoon(order.expiry_time);

                                return (
                                    <motion.div
                                        key={order.id}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="bg-gray-900 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden"
                                    >
                                        <div className="absolute top-0 right-0 p-4">
                                            <div className="bg-blue-500/20 text-blue-300 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase border border-blue-500/30">
                                                Reserved
                                            </div>
                                        </div>

                                        <div className="mb-6">
                                            <h3 className="text-gray-400 text-sm font-semibold tracking-wider uppercase mb-1">Claim Code</h3>
                                            <p className="text-5xl font-mono tracking-widest font-black text-green-400">
                                                {order.claim_code}
                                            </p>
                                        </div>

                                        <div className="border-t border-gray-700 pt-4 flex justify-between items-end gap-4">
                                            <div>
                                                <p className="text-gray-400 text-sm font-medium">Vendor</p>
                                                <p className="font-semibold text-lg">{order.vendor_name}</p>
                                                <p className="text-gray-400 text-sm mt-1">{order.food_title || order.listing_title}</p>
                                                <p className="text-gray-400 text-sm mt-1">₦{Number(order.total_cost || 0).toLocaleString()}</p>
                                                {expiringSoon && (
                                                    <p className="text-amber-300 text-sm mt-2 font-semibold">
                                                        Expiring soon - please collect immediately.
                                                    </p>
                                                )}
                                            </div>

                                            {canShowMap && (
                                                <a
                                                    href={`https://www.google.com/maps/search/?api=1&query=${order.delivery_lat},${order.delivery_lng}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex items-center space-x-2 bg-white text-gray-900 px-4 py-2 rounded-lg font-bold hover:bg-gray-100 transition shadow-sm"
                                                >
                                                    <span>View Map</span>
                                                    <ExternalLink size={16} />
                                                </a>
                                            )}
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    )}
                </section>
            ) : (
                <section>
                    <div className="flex items-center space-x-2 mb-4">
                        <CheckCircle className="text-gray-500" size={24} />
                        <h2 className="text-xl font-bold tracking-tight text-gray-900">History</h2>
                    </div>

                    {historyOrders.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center shadow-sm">
                            <Package className="mx-auto text-gray-300 mb-3" size={48} />
                            <p className="text-gray-500 font-medium tracking-wide">No order history yet.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {historyOrders.map((order) => (
                                <div
                                    key={order.id}
                                    className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex justify-between items-center opacity-75 hover:opacity-100 transition"
                                >
                                    <div>
                                        <p className="font-bold text-gray-800">{order.food_title || order.listing_title}</p>
                                        <p className="text-sm text-gray-500">{order.vendor_name}</p>
                                        <p className="text-xs text-gray-400 mt-1">
                                            {new Date(order.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-bold text-gray-600">₦{Number(order.total_cost || 0).toLocaleString()}</p>
                                        <p className="text-xs font-semibold text-green-600 uppercase mt-1">
                                            {normalizeStatus(order.status)}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
};

export default Orders;
