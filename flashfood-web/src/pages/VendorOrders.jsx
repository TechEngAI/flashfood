import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Package, Phone, ExternalLink, CheckCircle, Navigation, History, MapPin, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const VendorOrders = ({ user }) => {
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [verifyingId, setVerifyingId] = useState(null);
    const [claimCode, setClaimCode] = useState('');
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [activeTab, setActiveTab] = useState('active');
    const normalizeStatus = (status) => String(status || '').toUpperCase();

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        setLoading(true);
        const token = sessionStorage.getItem('access_token');
        try {
            const res = await fetch('http://localhost:8000/api/vendor/orders', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                setOrders(await res.json());
            }
        } catch (error) {
            console.error("Failed to fetch vendor orders", error);
        } finally {
            setLoading(false);
        }
    };

    const handleVerify = async (orderId) => {
        setError('');
        setSuccessMessage('');
        if (claimCode.length !== 6) {
            setError('Please enter a 6-digit verification code.');
            return;
        }

        const token = sessionStorage.getItem('access_token');
        try {
            const res = await fetch('http://localhost:8000/api/orders/verify-delivery', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ order_id: orderId, claim_code: claimCode })
            });

            const data = await res.json();
            
            if (!res.ok) {
                setError(data.detail || 'Verification failed.');
            } else {
                setSuccessMessage('Verification successful! Payment added to your wallet.');
                setVerifyingId(null);
                setClaimCode('');
                // update local user wallet conditionally or fetch new user
                const userRes = await fetch('http://localhost:8000/users/me', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (userRes.ok) {
                    const userData = await userRes.json();
                    sessionStorage.setItem('user', JSON.stringify(userData));
                    // trigger a page reload or state update so navbar gets it
                    window.dispatchEvent(new Event('storage'));
                }
                fetchOrders(); // refresh orders list
            }
        } catch (e) {
            setError('Network error occurred.');
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-900 border-t-transparent"></div>
            </div>
        );
    }

    const activeOrders = orders.filter((order) =>
        ['RESERVED', 'PENDING_DELIVERY'].includes(normalizeStatus(order.status))
    );
    const pastOrders = orders.filter((order) => normalizeStatus(order.status) === 'COMPLETED');

    return (
        <div className="max-w-3xl mx-auto px-4 py-8">
            <button 
                onClick={() => navigate(-1)} 
                className="flex items-center text-gray-900 font-bold hover:text-black mb-6 transition"
            >
                <ArrowLeft size={20} className="mr-2" />
                Back
            </button>
            <h1 className="text-3xl font-black tracking-tight text-gray-900 mb-2">Delivery Dashboard</h1>
            <p className="text-gray-500 mb-8 font-medium">Manage your active deliveries and verify claims</p>

            <div className="flex space-x-2 mb-8 bg-gray-100 p-1 rounded-xl">
                <button
                    onClick={() => setActiveTab('active')}
                    className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition ${
                        activeTab === 'active' 
                        ? 'bg-white text-gray-900 shadow-sm' 
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    Active Deliveries
                </button>
                <button
                    onClick={() => setActiveTab('past')}
                    className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition ${
                        activeTab === 'past' 
                        ? 'bg-white text-gray-900 shadow-sm' 
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    Past Transactions
                </button>
            </div>

            {successMessage && (
                <div className="mb-6 p-4 bg-green-50 text-green-700 rounded-xl border border-green-200 flex items-center shadow-sm">
                    <CheckCircle className="mr-3" size={20} />
                    <span className="font-semibold">{successMessage}</span>
                </div>
            )}

            {error && (
                <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl border border-red-200 shadow-sm font-semibold">
                    {error}
                </div>
            )}

            {activeTab === 'active' ? (
                <section>
                    <div className="flex items-center space-x-2 mb-6">
                        <Package className="text-gray-900" size={24} />
                        <h2 className="text-xl font-bold tracking-tight text-gray-900">Active Deliveries ({activeOrders.length})</h2>
                    </div>

                    {activeOrders.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
                            <Navigation className="mx-auto text-gray-300 mb-4" size={48} />
                            <p className="text-gray-500 font-medium tracking-wide text-lg">No active deliveries at the moment.</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {activeOrders.map(order => (
                                <motion.div 
                                    key={order.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition"
                                >
                                    <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 border-b border-gray-100 pb-4 mb-4">
                                        <div>
                                            <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-1">Food Item</p>
                                            <h3 className="text-xl font-black text-gray-900">{order.listing_title}</h3>
                                        </div>
                                        <div className="bg-green-50 text-green-800 px-4 py-2 rounded-xl border border-green-200 shrink-0 text-right">
                                            <p className="text-xs font-bold uppercase tracking-wider mb-0.5 opacity-80">Earnings</p>
                                            <p className="text-xl font-black">₦{order.total_earnings}</p>
                                            <p className="text-[10px] text-green-700 font-bold uppercase">Incl. ₦{order.delivery_fee} Fee</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 relative">
                                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                                            <div className="flex items-center space-x-2 text-gray-500 mb-2">
                                                <Phone size={16} />
                                                <span className="font-semibold text-sm">Consumer Details</span>
                                            </div>
                                            <p className="font-bold text-gray-900 text-lg">{order.consumer_name}</p>
                                            <p className="text-gray-700 font-medium mt-1">{order.consumer_phone}</p>
                                        </div>

                                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="flex items-center space-x-2 text-gray-500">
                                                    <MapPin size={16} />
                                                    <span className="font-semibold text-sm">Address</span>
                                                </div>
                                            </div>
                                            <p className="font-bold text-gray-900 mb-3">{order.delivery_address_name || order.delivery_address || 'Custom map location'}</p>
                                            {order.delivery_lat ? (
                                                <a 
                                                    href={`https://www.google.com/maps/dir/?api=1&destination=${order.delivery_lat},${order.delivery_lng}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 transition w-fit"
                                                >
                                                    <span>Open Maps</span>
                                                    <ExternalLink size={16} />
                                                </a>
                                            ) : (
                                                <p className="text-gray-500 italic text-sm">No exact coordinate provided</p>
                                            )}
                                        </div>
                                    </div>

                                    {verifyingId === order.id ? (
                                        <div className="bg-gray-900 rounded-xl p-4 md:p-6 flex flex-col md:flex-row items-center gap-4">
                                            <input 
                                                type="text" 
                                                placeholder="Enter 6-digit code"
                                                className="w-full md:w-auto flex-grow bg-white text-gray-900 text-center text-xl font-mono tracking-widest font-bold px-4 py-3 rounded-lg border-2 border-transparent focus:border-green-500 focus:outline-none"
                                                maxLength={6}
                                                value={claimCode}
                                                onChange={(e) => setClaimCode(e.target.value)}
                                            />
                                            <button 
                                                onClick={() => handleVerify(order.id)}
                                                className="w-full md:w-auto bg-green-500 text-gray-900 px-6 py-3 rounded-lg font-black hover:bg-green-400 transition"
                                            >
                                                Confirm Delivery
                                            </button>
                                            <button 
                                                onClick={() => { setVerifyingId(null); setError(''); }}
                                                className="w-full md:w-auto bg-gray-800 text-white px-6 py-3 rounded-lg font-bold hover:bg-gray-700 transition"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    ) : (
                                        <button 
                                            onClick={() => setVerifyingId(order.id)}
                                            className="w-full bg-gray-900 text-white py-4 rounded-xl font-black text-lg hover:bg-gray-800 transition flex justify-center items-center space-x-2"
                                        >
                                            <CheckCircle size={20} />
                                            <span>Verify & Complete</span>
                                        </button>
                                    )}
                                </motion.div>
                            ))}
                        </div>
                    )}
                </section>
            ) : (
                <section>
                    <div className="flex items-center space-x-2 mb-6">
                        <History className="text-gray-900" size={24} />
                        <h2 className="text-xl font-bold tracking-tight text-gray-900">Past Orders ({pastOrders.length})</h2>
                    </div>

                    {pastOrders.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
                            <CheckCircle className="mx-auto text-gray-300 mb-4" size={48} />
                            <p className="text-gray-500 font-medium tracking-wide text-lg">No past deliveries.</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {pastOrders.map(order => (
                                <div key={order.id} className="bg-white border border-gray-100 rounded-xl p-4 flex justify-between items-center opacity-75 hover:opacity-100 transition shadow-sm">
                                    <div>
                                        <p className="font-bold text-gray-800">{order.listing_title}</p>
                                        <p className="text-sm text-gray-500">{order.consumer_name}</p>
                                        <p className="text-xs text-gray-400 mt-1">
                                            {new Date(order.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-bold text-gray-600">₦{order.total_earnings}</p>
                                        <p className="text-xs font-semibold text-green-600 uppercase mt-1 px-2 py-0.5 bg-green-50 rounded-md inline-block">{normalizeStatus(order.status)}</p>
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

export default VendorOrders;
