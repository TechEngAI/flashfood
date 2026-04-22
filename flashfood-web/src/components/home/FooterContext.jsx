import React from 'react';
import { motion } from 'framer-motion';
import { Leaf } from 'lucide-react';

const FooterContext = () => {
    return (
        <section className="bg-gray-900 py-24 relative overflow-hidden">
            {/* Background accents */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-brand-green rounded-full blur-[128px] opacity-20 pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-brand-accent rounded-full blur-[96px] opacity-10 pointer-events-none"></div>

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                >
                    <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-8 backdrop-blur-sm border border-white/20">
                        <Leaf className="text-brand-green w-8 h-8" />
                    </div>

                    <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white mb-6">
                        Join the FlashFood Community
                    </h2>

                    <p className="text-lg text-gray-400 mb-10 max-w-2xl mx-auto">
                        Get 20% off your first meal and a free recycling kit when you sign up today.
                    </p>

                    <form className="flex flex-col sm:flex-row gap-4 max-w-xl mx-auto" onSubmit={(e) => e.preventDefault()}>
                        <input
                            type="email"
                            placeholder="Enter your email address"
                            className="flex-grow px-6 py-4 rounded-full bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-green focus:border-transparent transition-all"
                            required
                        />
                        <button
                            type="submit"
                            className="bg-brand-green hover:bg-emerald-600 px-8 py-4 rounded-full text-white font-bold transition-colors whitespace-nowrap shadow-lg shadow-brand-green/20"
                        >
                            Claim Offer
                        </button>
                    </form>

                    <div className="mt-16 pt-8 border-t border-white/10 text-gray-500 text-sm flex flex-col md:flex-row justify-between items-center gap-4">
                        <p>&copy; {new Date().getFullYear()} FlashFood Nigeria. All rights reserved.</p>
                        <div className="flex gap-6">
                            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
                            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
};

export default FooterContext;
