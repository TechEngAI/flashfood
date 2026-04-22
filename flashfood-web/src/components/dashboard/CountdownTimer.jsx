import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

const CountdownTimer = ({ expiryTime }) => {
    const [timeLeft, setTimeLeft] = useState('');
    const [isExpired, setIsExpired] = useState(false);

    useEffect(() => {
        const calculateTimeLeft = () => {
            const difference = new Date(expiryTime) - new Date();

            if (difference <= 0) {
                setIsExpired(true);
                return 'Expired';
            }

            const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
            const minutes = Math.floor((difference / 1000 / 60) % 60);
            const seconds = Math.floor((difference / 1000) % 60);

            return `${hours}h ${minutes}m ${seconds}s`;
        };

        // Initial calculation
        setTimeLeft(calculateTimeLeft());

        // Setup interval
        const timer = setInterval(() => {
            const newTimeLeft = calculateTimeLeft();
            setTimeLeft(newTimeLeft);
            if (newTimeLeft === 'Expired') clearInterval(timer);
        }, 1000);

        return () => clearInterval(timer);
    }, [expiryTime]);

    return (
        <div className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${isExpired ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-orange-600'}`}>
            <Clock size={14} />
            <span suppressHydrationWarning>{timeLeft}</span>
        </div>
    );
};

export default CountdownTimer;
