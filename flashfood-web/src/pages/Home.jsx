import React from 'react';
import Hero from '../components/home/Hero';
import TrustSection from '../components/home/TrustSection';
import HowItWorks from '../components/home/HowItWorks';
import FAQ from '../components/FAQ';
import FooterContext from '../components/home/FooterContext';

const Home = ({ user, onOpenAuth }) => {
    return (
        <div className="flex flex-col min-h-screen bg-white">
            {/* Navigation Bar for Home Page */}
            <nav className="sticky top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 hidden sm:block">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-10 h-10 bg-brand-green rounded-xl flex items-center justify-center text-white font-bold">
                            FF
                        </div>
                        <span className="text-xl font-extrabold tracking-tight text-gray-900">FlashFood</span>
                    </div>
                    <button
                        onClick={onOpenAuth}
                        className="bg-gray-900 hover:bg-gray-800 text-white px-5 py-2.5 rounded-full font-medium transition-all shadow-sm text-sm sm:text-base hidden sm:block"
                    >
                        Login / Sign Up
                    </button>
                </div>
            </nav>

            {/* Main Content Areas */}
            <main className="flex-grow">
                <Hero user={user} onOpenAuth={onOpenAuth} />
                <TrustSection />
                <HowItWorks />
                <FAQ />
            </main>

            {/* Footer / Lead Magnet */}
            <FooterContext />
        </div>
    );
};

export default Home;
