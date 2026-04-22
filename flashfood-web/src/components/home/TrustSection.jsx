import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Utensils, Recycle, Wallet } from 'lucide-react';

const TrustSection = () => {
    const stats = [
        { label: 'Meals Saved by Households', value: '500+', icon: <Utensils className="text-brand-green" /> },
        { label: 'Plastic Recycled this month', value: '1,200kg', icon: <Recycle className="text-emerald-500" /> },
        { label: 'Saved by Households', value: '₦500k+', icon: <Wallet className="text-brand-accent" /> },
    ];

    return (
        <section className="py-20 bg-gray-50 border-y border-gray-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                {/* Trust Bar */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="text-center mb-16"
                >
                    <div className="flex items-center justify-center gap-2 mb-6">
                        <ShieldCheck className="text-brand-green w-5 h-5" />
                        <h3 className="text-sm font-semibold text-gray-500 tracking-wider uppercase">Trusted by local vendors in Lagos</h3>
                    </div>

                    <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
                        {/* Placeholder Logos */}
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded bg-gray-300"></div>
                                <span className="font-bold text-xl text-gray-400">Vendor {i}</span>
                            </div>
                        ))}
                    </div>
                </motion.div>

                {/* Stats Bar */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className="grid md:grid-cols-3 gap-6"
                >
                    {stats.map((stat, idx) => (
                        <div key={idx} className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex items-center justify-between group hover:shadow-md transition-shadow">
                            <div>
                                <p className="text-gray-500 font-medium mb-1">{stat.label}</p>
                                <h4 className="text-4xl font-black text-gray-900">{stat.value}</h4>
                            </div>
                            <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center group-hover:scale-110 transition-transform">
                                {stat.icon}
                            </div>
                        </div>
                    ))}
                </motion.div>

            </div>
        </section>
    );
};

export default TrustSection;
