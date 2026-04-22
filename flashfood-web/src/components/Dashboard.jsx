import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Wallet, ShieldCheck, Leaf, LogOut, Plus } from 'lucide-react';
import AddListingModal from './dashboard/AddListingModal';
import ActiveListingsGrid from './dashboard/ActiveListingsGrid';
import { useNavigate } from 'react-router-dom';

const Dashboard = ({ user, onLogout }) => {
    const navigate = useNavigate();
    const [isListingModalOpen, setIsListingModalOpen] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    return (
        <div className="min-h-screen bg-slate-50 p-6 md:p-8 font-sans flex-grow pb-24">
            <div className="max-w-4xl mx-auto space-y-8 relative">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-6 rounded-2xl shadow-sm gap-4">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight">Welcome, {user.full_name}</h1>
                        <p className="text-sm text-gray-500 flex items-center gap-1 mt-1 font-medium">
                            <ShieldCheck size={16} className="text-brand-green" />
                            Verified {user.role} in {user.state}
                        </p>
                    </div>
                    <button
                        onClick={onLogout}
                        className="text-gray-500 hover:text-red-500 transition-colors flex items-center gap-2 text-sm font-bold bg-gray-100 px-5 py-2.5 rounded-xl w-full sm:w-auto justify-center"
                    >
                        <LogOut size={16} /> Logout
                    </button>
                </div>

                {user.role === 'Vendor' && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white p-2 rounded-3xl shadow-sm border border-gray-100 flex flex-col sm:flex-row gap-2"
                    >
                        <button
                            onClick={() => setIsListingModalOpen(true)}
                            className="bg-orange-500 hover:bg-orange-600 text-white w-full px-5 py-4 rounded-2xl text-sm sm:text-base font-black transition-colors flex items-center justify-center gap-2 shadow-sm flex-1"
                        >
                            <Plus size={20} /> List Food
                        </button>
                        <button
                            onClick={() => navigate('/find-recyclers')}
                            className="bg-emerald-50 text-brand-green hover:bg-emerald-100 w-full px-5 py-4 rounded-2xl text-sm sm:text-base font-bold transition-colors flex items-center justify-center gap-2 flex-1"
                        >
                            <Leaf size={20} /> Recycle
                        </button>
                    </motion.div>
                )}

                <div className="grid md:grid-cols-2 gap-6 md:gap-8 relative z-10">
                    <motion.div
                        whileHover={{ y: -4 }}
                        className="bg-brand-green p-6 rounded-3xl text-white shadow-sm relative overflow-hidden"
                    >
                        <div className="relative z-10">
                            <div className="flex items-center gap-2 mb-4 text-emerald-100">
                                <Wallet size={20} />
                                <span className="font-black tracking-widest text-sm uppercase">Wallet Balance</span>
                            </div>
                            <p className="text-5xl font-black tracking-tighter">₦{user.wallet_balance?.toLocaleString() || '0.00'}</p>
                        </div>
                        <div className="absolute -right-8 -bottom-8 opacity-10 pointer-events-none">
                            <Leaf size={160} />
                        </div>
                    </motion.div>

                    <motion.div
                        whileHover={{ y: -4 }}
                        className="bg-white/90 backdrop-blur-md p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col justify-between"
                    >
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-black tracking-tight text-gray-900 flex items-center gap-2">
                                    <ShieldCheck size={18} className="text-blue-500" /> Trust Score
                                </h3>
                                <span className="text-xs font-bold px-3 py-1 bg-blue-50 text-blue-600 rounded-lg">Tier 1</span>
                            </div>
                            <div className="flex items-end gap-2">
                                <p className="text-5xl font-black text-gray-900 tracking-tighter">{user.trust_score || 100}</p>
                                <span className="text-gray-400 font-bold mb-1">/ 1000</span>
                            </div>
                            <p className="text-sm text-gray-500 mt-2 font-medium">Maintain high scores to unlock Borrow Hub micro-loans.</p>
                        </div>

                        <div className="w-full bg-gray-100 h-3 rounded-full mt-4 overflow-hidden">
                            <div
                                className="bg-blue-500 h-full rounded-full transition-all duration-1000 ease-out"
                                style={{ width: `${((user.trust_score || 100) / 1000) * 100}%` }}
                            ></div>
                        </div>
                    </motion.div>
                </div>

                {user.role === 'Vendor' && <ActiveListingsGrid refreshKey={refreshKey} />}
            </div>

            <AddListingModal
                isOpen={isListingModalOpen}
                onClose={() => setIsListingModalOpen(false)}
                onListingAdded={() => {
                    setIsListingModalOpen(false);
                    setRefreshKey((currentKey) => currentKey + 1);
                }}
            />
        </div>
    );
};

export default Dashboard;
