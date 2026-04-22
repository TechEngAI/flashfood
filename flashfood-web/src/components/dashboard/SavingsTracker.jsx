import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Wind, Wallet } from 'lucide-react';

const AnimatedCounter = ({ end, duration = 2000, prefix = "", suffix = "" }) => {
    const [count, setCount] = useState(0);

    useEffect(() => {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);

            // Easing function
            const easeOutQuart = 1 - Math.pow(1 - progress, 4);
            setCount(Math.floor(easeOutQuart * end));

            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    }, [end, duration]);

    return (
        <span className="tabular-nums font-black">
            {prefix}
            {count.toLocaleString()}
            {suffix}
        </span>
    );
};

const SavingsTracker = ({ co2Saved = 125, moneyEarned = 15500 }) => {
    return (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-gray-900 font-bold mb-6 text-lg">Your Impact</h3>

            <div className="flex flex-col gap-4">
                {/* CO2 Saved */}
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5 }}
                    className="flex items-center gap-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-100"
                >
                    <div className="w-12 h-12 rounded-xl bg-white text-emerald-500 shadow-sm flex items-center justify-center flex-shrink-0">
                        <Wind size={24} />
                    </div>
                    <div className="flex-grow">
                        <p className="text-sm font-medium text-emerald-800">CO₂ Saved</p>
                        <div className="text-2xl text-emerald-600 flex items-baseline gap-1">
                            <AnimatedCounter end={co2Saved} suffix=" kg" />
                        </div>
                    </div>
                </motion.div>

                {/* Total Money Earned */}
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="flex items-center gap-4 p-4 rounded-2xl bg-amber-50 border border-amber-100"
                >
                    <div className="w-12 h-12 rounded-xl bg-white text-brand-accent shadow-sm flex items-center justify-center flex-shrink-0">
                        <Wallet size={24} />
                    </div>
                    <div className="flex-grow">
                        <p className="text-sm font-medium text-amber-800">Total Earned</p>
                        <div className="text-2xl text-amber-600 flex items-baseline gap-1">
                            <AnimatedCounter end={moneyEarned} prefix="₦" />
                        </div>
                    </div>
                </motion.div>
            </div>

            <p className="mt-6 text-xs text-center text-gray-500 font-medium">
                Updated in real-time from your wallet activities.
            </p>
        </div>
    );
};

export default SavingsTracker;
