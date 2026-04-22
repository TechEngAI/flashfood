import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Map, Wallet, User } from 'lucide-react';

const BottomNav = () => {
    const navItems = [
        { name: 'Home', path: '/', icon: <Home size={24} /> },
        { name: 'Explore', path: '/explore', icon: <Map size={24} /> },
        { name: 'Wallet', path: '/wallet', icon: <Wallet size={24} /> },
        { name: 'Profile', path: '/profile', icon: <User size={24} /> },
    ];

    return (
        <nav className="fixed bottom-0 left-0 right-0 w-full bg-white/80 backdrop-blur-md border-t border-gray-200 pb-safe md:hidden z-50">
            <div className="flex justify-around items-center h-16">
                {navItems.map((item) => (
                    <NavLink
                        key={item.name}
                        to={item.path}
                        className={({ isActive }) =>
                            `flex flex-col items-center justify-center w-full h-full text-xs transition-colors duration-200 ${isActive ? 'text-brand-green font-semibold' : 'text-gray-500 hover:text-gray-900'
                            }`
                        }
                    >
                        <div className="mb-1">{item.icon}</div>
                        {item.name}
                    </NavLink>
                ))}
            </div>
        </nav>
    );
};

export default BottomNav;
