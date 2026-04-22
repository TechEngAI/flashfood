import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, Recycle, History, Scale, MapPin, CheckCircle, AlertCircle, LogOut } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../contexts/AuthContext';

const RecyclerDashboard = ({ user, onLogout }) => {
    const { refreshUser } = useAuth();
    const [activeTab, setActiveTab] = useState('active');
    const [activePickups, setActivePickups] = useState([]);
    const [historyPickups, setHistoryPickups] = useState([]);
    const [dashboardData, setDashboardData] = useState({
        id: user?.id || null,
        full_name: user?.full_name || '',
        wallet_balance: user?.wallet_balance || 0,
        price_per_kg: user?.price_per_kg || 0,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [isPriceModalOpen, setIsPriceModalOpen] = useState(false);
    const [pricePerKg, setPricePerKg] = useState(user?.price_per_kg || '');
    const [selectedPickup, setSelectedPickup] = useState(null);
    const [verifyForm, setVerifyForm] = useState({ claim_code: '', weight_kg: '' });

    const fetchDashboardData = async () => {
        const res = await api.get('/api/wallet/balance');
        setDashboardData(res.data);
        setPricePerKg(res.data.price_per_kg || '');
        return res.data;
    };

    const fetchPickups = async () => {
        setLoading(true);
        setError('');
        try {
            const [pickupsRes, dashboardRes] = await Promise.all([
                api.get('/api/recycler/pickups'),
                api.get('/api/wallet/balance')
            ]);
            setActivePickups(pickupsRes.data.active_pickups || []);
            setHistoryPickups(pickupsRes.data.history_pickups || []);
            setDashboardData(dashboardRes.data);
            setPricePerKg(dashboardRes.data.price_per_kg || '');
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to load recycler pickups.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setDashboardData((current) => ({
            ...current,
            id: user?.id || current.id,
            full_name: user?.full_name || current.full_name,
        }));
    }, [user]);

    useEffect(() => {
        fetchPickups();
    }, []);

    const handlePriceUpdate = async (e) => {
        e.preventDefault();
        setError('');
        setSuccessMessage('');
        try {
            await api.patch('/api/users/me', { price_per_kg: Number(pricePerKg) });
            await refreshUser();
            await fetchDashboardData();
            setIsPriceModalOpen(false);
            setSuccessMessage('Buying price updated successfully.');
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to update buying price.');
        }
    };

    const handleVerifyPickup = async (e) => {
        e.preventDefault();
        if (!selectedPickup) return;

        setError('');
        setSuccessMessage('');
        try {
            await api.post('/api/recycler/pickups/verify', {
                pickup_id: selectedPickup.id,
                claim_code: verifyForm.claim_code,
                weight_kg: Number(verifyForm.weight_kg),
            });
            setSelectedPickup(null);
            setVerifyForm({ claim_code: '', weight_kg: '' });
            await refreshUser();
            await fetchPickups();
            setSuccessMessage('Pickup verified and payout processed.');
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to verify pickup.');
        }
    };

    const renderPickupCard = (pickup, isHistory = false) => (
        <motion.div
            key={pickup.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100"
        >
            <div className="flex items-start justify-between gap-4">
                <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">
                        Waste Producer
                    </p>
                    <h3 className="text-xl font-black text-gray-900">{pickup.producer_name}</h3>
                    <div className="flex items-center gap-2 text-sm text-gray-500 mt-2">
                        <MapPin size={16} />
                        <span>{Number(pickup.distance_km || 0).toFixed(1)} km away</span>
                    </div>
                </div>
                <div className="text-right">
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-black ${
                        isHistory ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}>
                        {pickup.status}
                    </span>
                </div>
            </div>

            <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between">
                <div className="text-sm text-gray-500">
                    {isHistory ? (
                        <>
                            <p>Weight: <span className="font-bold text-gray-900">{pickup.weight_kg} kg</span></p>
                            <p>Payout: <span className="font-bold text-brand-green">₦{Number(pickup.payout_amount || 0).toLocaleString()}</span></p>
                        </>
                    ) : (
                        <p className="font-medium">Ready for claim-code verification and final weighing.</p>
                    )}
                </div>

                {!isHistory && (
                    <button
                        onClick={() => setSelectedPickup(pickup)}
                        className="bg-gray-900 text-white px-4 py-2.5 rounded-xl font-black hover:bg-black transition-colors"
                    >
                        Verify & Weigh
                    </button>
                )}
            </div>
        </motion.div>
    );

    return (
        <div className="min-h-screen bg-slate-50 p-6 md:p-8 pb-24">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-black tracking-tight text-gray-900">Recycler Hub</h1>
                        <p className="text-gray-500 font-medium mt-1">Manage active pickups, weigh collections, and update your buying rate.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setIsPriceModalOpen(true)}
                            className="w-11 h-11 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
                            title="Edit Profile"
                        >
                            <Settings size={20} className="text-gray-700" />
                        </button>
                        <button
                            onClick={onLogout}
                            className="text-gray-500 hover:text-red-500 transition-colors flex items-center gap-2 text-sm font-bold bg-gray-100 px-5 py-2.5 rounded-xl"
                        >
                            <LogOut size={16} /> Logout
                        </button>
                    </div>
                </div>

                {(error || successMessage) && (
                    <div className={`rounded-2xl p-4 border flex items-center gap-3 ${
                        error ? 'bg-red-50 text-red-700 border-red-200' : 'bg-green-50 text-green-700 border-green-200'
                    }`}>
                        {error ? <AlertCircle size={18} /> : <CheckCircle size={18} />}
                        <span className="font-semibold">{error || successMessage}</span>
                    </div>
                )}

                <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-brand-green rounded-3xl p-6 text-white shadow-sm">
                        <div className="flex items-center gap-2 mb-4 text-emerald-100">
                            <Scale size={20} />
                            <span className="font-black tracking-widest text-sm uppercase">Buying Price</span>
                        </div>
                        <p className="text-5xl font-black tracking-tighter">₦{Number(dashboardData?.price_per_kg || 0).toLocaleString()}</p>
                        <p className="text-emerald-100 mt-2 font-medium">per KG</p>
                    </div>

                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                        <div className="flex items-center gap-2 mb-4 text-gray-500">
                            <Recycle size={20} />
                            <span className="font-black tracking-widest text-sm uppercase">Wallet Balance</span>
                        </div>
                        <p className="text-5xl font-black tracking-tighter text-gray-900">₦{Number(dashboardData?.wallet_balance || 0).toLocaleString()}</p>
                        <p className="text-gray-500 mt-2 font-medium">Updated after completed pickup verification.</p>
                    </div>
                </div>

                <div className="flex space-x-2 bg-gray-100 p-1 rounded-xl">
                    <button
                        onClick={() => setActiveTab('active')}
                        className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition ${
                            activeTab === 'active' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        Active Pickups
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition ${
                            activeTab === 'history' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        Collection History
                    </button>
                </div>

                {loading ? (
                    <div className="bg-white rounded-3xl h-48 animate-pulse border border-gray-100"></div>
                ) : activeTab === 'active' ? (
                    activePickups.length === 0 ? (
                        <div className="bg-white rounded-3xl p-10 text-center shadow-sm border border-gray-100">
                            <Recycle className="mx-auto text-gray-300 mb-4" size={42} />
                            <p className="text-lg font-bold text-gray-900">No active pickups</p>
                            <p className="text-gray-500 mt-1">New waste collection bookings will appear here.</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {activePickups.map((pickup) => renderPickupCard(pickup))}
                        </div>
                    )
                ) : historyPickups.length === 0 ? (
                    <div className="bg-white rounded-3xl p-10 text-center shadow-sm border border-gray-100">
                        <History className="mx-auto text-gray-300 mb-4" size={42} />
                        <p className="text-lg font-bold text-gray-900">No collection history yet</p>
                        <p className="text-gray-500 mt-1">Completed waste pickups will appear here.</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {historyPickups.map((pickup) => renderPickupCard(pickup, true))}
                    </div>
                )}
            </div>

            <AnimatePresence>
                {isPriceModalOpen && (
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <motion.form
                            initial={{ opacity: 0, y: 16, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 12, scale: 0.97 }}
                            onSubmit={handlePriceUpdate}
                            className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-gray-100"
                        >
                            <h2 className="text-2xl font-black text-gray-900 mb-2">Edit Buying Price</h2>
                            <p className="text-gray-500 mb-5">Set the amount you pay for each KG of collected waste.</p>
                            <input
                                type="number"
                                min="1"
                                step="0.01"
                                value={pricePerKg}
                                onChange={(e) => setPricePerKg(e.target.value)}
                                className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green outline-none transition-all"
                                placeholder="Buying Price per KG (₦)"
                                required
                            />
                            <div className="flex gap-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => setIsPriceModalOpen(false)}
                                    className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-700 font-bold"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-3 rounded-xl bg-brand-green text-white font-black"
                                >
                                    Save Price
                                </button>
                            </div>
                        </motion.form>
                    </div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {selectedPickup && (
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <motion.form
                            initial={{ opacity: 0, y: 16, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 12, scale: 0.97 }}
                            onSubmit={handleVerifyPickup}
                            className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-gray-100"
                        >
                            <h2 className="text-2xl font-black text-gray-900 mb-2">Verify & Weigh</h2>
                            <p className="text-gray-500 mb-5">Confirm the claim code and final collected weight to process payout.</p>
                            <div className="space-y-4">
                                <input
                                    type="text"
                                    maxLength={6}
                                    value={verifyForm.claim_code}
                                    onChange={(e) => setVerifyForm((current) => ({ ...current, claim_code: e.target.value.toUpperCase() }))}
                                    className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green outline-none transition-all font-mono tracking-widest"
                                    placeholder="6-digit claim code"
                                    required
                                />
                                <input
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={verifyForm.weight_kg}
                                    onChange={(e) => setVerifyForm((current) => ({ ...current, weight_kg: e.target.value }))}
                                    className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green outline-none transition-all"
                                    placeholder="Final weight (kg)"
                                    required
                                />
                            </div>
                            <div className="flex gap-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedPickup(null);
                                        setVerifyForm({ claim_code: '', weight_kg: '' });
                                    }}
                                    className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-700 font-bold"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-3 rounded-xl bg-gray-900 text-white font-black"
                                >
                                    Process Payout
                                </button>
                            </div>
                        </motion.form>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default RecyclerDashboard;
