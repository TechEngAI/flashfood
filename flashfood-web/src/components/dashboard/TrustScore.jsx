import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const TrustScore = ({ score = 85 }) => {
    const [animatedScore, setAnimatedScore] = useState(0);

    useEffect(() => {
        // Determine target score and animate to it
        const duration = 1500; // ms
        const end = Math.min(100, Math.max(0, score));
        const startObj = { value: 0 };

        const startTime = performance.now();

        const animateValue = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Easing function (easeOutQuad)
            const easeProgress = 1 - (1 - progress) * (1 - progress);
            const currentVal = Math.floor(easeProgress * end);

            setAnimatedScore(currentVal);

            if (progress < 1) {
                requestAnimationFrame(animateValue);
            }
        };

        requestAnimationFrame(animateValue);
    }, [score]);

    const dashArray = 283; // 2 * PI * 45 (radius)
    const dashOffset = dashArray - (dashArray * animatedScore) / 100;

    let colorClass = "text-emerald-500";
    if (animatedScore < 50) colorClass = "text-red-500";
    else if (animatedScore < 75) colorClass = "text-brand-accent";

    return (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col items-center justify-center">
            <h3 className="text-gray-500 font-semibold mb-6 flex justify-between w-full">
                <span>Trust Score</span>
                <span className="text-xs font-bold uppercase tracking-wide bg-emerald-50 text-brand-green px-2 py-0.5 rounded flex items-center">Green Rating</span>
            </h3>

            <div className="relative w-40 h-40">
                {/* SVG Circle Setup */}
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    {/* Background Track */}
                    <circle
                        cx="50"
                        cy="50"
                        r="45"
                        fill="transparent"
                        stroke="currentColor"
                        strokeWidth="8"
                        className="text-gray-100"
                    />
                    {/* Animated Progress Bar */}
                    <motion.circle
                        cx="50"
                        cy="50"
                        r="45"
                        fill="transparent"
                        stroke="currentColor"
                        strokeWidth="8"
                        strokeLinecap="round"
                        className={colorClass}
                        strokeDasharray={dashArray}
                        initial={{ strokeDashoffset: dashArray }}
                        animate={{ strokeDashoffset: dashOffset }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                    />
                </svg>

                {/* Center Text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-4xl font-black text-gray-900">{animatedScore}</span>
                    <span className="text-xs text-gray-500 font-medium">/ 100</span>
                </div>
            </div>

            <p className="mt-6 text-sm text-center text-gray-500 font-medium">
                Based on successful recycling and tool returns.
            </p>
        </div>
    );
};

export default TrustScore;
