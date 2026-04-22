import React from 'react';
import { motion } from 'framer-motion';
import { Map, Trash2, Wallet } from 'lucide-react';

const HowItWorks = () => {
    const steps = [
        {
            icon: <Map className="w-10 h-10 text-brand-green" />,
            title: "1. Discover",
            desc: "Find flash-sales from restaurants near you on the map. Buy perfectly good surplus meals at 50% off."
        },
        {
            icon: <Trash2 className="w-10 h-10 text-emerald-500" />,
            title: "2. Recycle",
            desc: "Schedule a pickup for plastics or organic waste. Turn your trash into valuable eco-credits."
        },
        {
            icon: <Wallet className="w-10 h-10 text-brand-accent" />,
            title: "3. Earn",
            desc: "Watch your Micro-Wallet balance grow instantly. Use credits to buy more food or cash out."
        }
    ];

    return (
        <section className="py-24 bg-white relative overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="text-center mb-16"
                >
                    <h2 className="text-4xl sm:text-5xl font-black tracking-tight mb-6 text-gray-900">How It Works</h2>
                    <p className="text-xl text-gray-500 max-w-2xl mx-auto">The circular economy simplified in three easy steps.</p>
                </motion.div>

                <div className="grid md:grid-cols-3 gap-8 relative z-10">
                    {/* Decorative connector line for desktop */}
                    <div className="hidden md:block absolute top-[4.5rem] left-[10%] w-[80%] h-0.5 bg-gray-100 -z-10 bg-gradient-to-r from-transparent via-brand-green/20 to-transparent"></div>

                    {steps.map((step, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6, delay: idx * 0.2 }}
                            className="bg-white p-8 rounded-3xl shadow-lg border border-gray-50 flex flex-col items-center text-center group hover:-translate-y-2 transition-transform duration-300"
                        >
                            <div className="w-24 h-24 rounded-full bg-gray-50 flex items-center justify-center mb-8 shadow-inner group-hover:scale-110 transition-transform duration-300">
                                {step.icon}
                            </div>
                            <h3 className="text-2xl font-bold mb-4 text-gray-900">{step.title}</h3>
                            <p className="text-gray-600 leading-relaxed text-lg">{step.desc}</p>
                        </motion.div>
                    ))}
                </div>
            </div>

            {/* Background decoration */}
            <div className="absolute top-1/2 left-0 w-full h-full bg-gradient-to-b from-transparent to-brand-green/5 pointer-events-none -z-10"></div>
        </section>
    );
};

export default HowItWorks;
