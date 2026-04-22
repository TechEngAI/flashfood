import React from 'react';
import TrustScore from '../components/dashboard/TrustScore';
import SavingsTracker from '../components/dashboard/SavingsTracker';
import { User, Settings, LogOut } from 'lucide-react';

const ProfilePage = () => {
    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            {/* Header */}
            <div className="bg-brand-green pt-12 pb-24 px-4 sm:px-6 relative overflow-hidden">
                <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] mix-blend-overlay"></div>
                <div className="max-w-3xl mx-auto relative z-10 flex justify-between items-start">
                    <h1 className="text-3xl font-black text-white">Profile</h1>
                    <button className="text-white/80 hover:text-white transition-colors">
                        <Settings size={24} />
                    </button>
                </div>
            </div>

            <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-16 relative z-20 space-y-6">
                {/* User Info Card */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col sm:flex-row items-center gap-6">
                    <div className="w-24 h-24 bg-gray-100 rounded-full border-4 border-white shadow-md flex items-center justify-center text-gray-400 overflow-hidden">
                        {/* Placeholder avatar */}
                        <User size={48} />
                    </div>
                    <div className="text-center sm:text-left flex-grow">
                        <h2 className="text-2xl font-bold text-gray-900">Guest User</h2>
                        <p className="text-gray-500 font-medium">Eco-Warrior 🌱</p>
                    </div>
                    <button className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-4 py-2 rounded-xl flex items-center gap-2 transition-colors">
                        <LogOut size={16} /> Sign Out
                    </button>
                </div>

                {/* Dynamic Widgets Grid */}
                <div className="grid md:grid-cols-2 gap-6">
                    <TrustScore score={88} />
                    <SavingsTracker co2Saved={250} moneyEarned={42500} />
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;
