import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { PackageOpen } from 'lucide-react';
import api from '../../api/axios';
import CountdownTimer from './CountdownTimer';

const ActiveListingsGrid = ({ refreshKey = 0 }) => {
    const [listings, setListings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchListings = async () => {
            setLoading(true);
            try {
                const res = await api.get('/api/vendor/listings');
                setListings(res.data);
            } catch (error) {
                console.error('Failed to fetch listings', error);
            } finally {
                setLoading(false);
            }
        };

        fetchListings();
    }, [refreshKey]);

    if (loading) {
        return <div className="animate-pulse flex space-x-4 bg-white p-6 rounded-3xl h-32"></div>;
    }

    if (listings.length === 0) {
        return (
            <div className="bg-white rounded-3xl p-8 text-center border border-gray-100 shadow-sm mt-8">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                    <PackageOpen size={32} />
                </div>
                <h3 className="text-gray-900 font-bold text-lg mb-1">No Active Listings</h3>
                <p className="text-gray-500 text-sm">You do not have any live marketplace listings right now.</p>
            </div>
        );
    }

    return (
        <div className="mt-8 space-y-4">
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
                My Active Listings
                <span className="bg-brand-green/10 text-brand-green px-2 py-0.5 rounded-full text-xs">{listings.length}</span>
            </h3>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {listings.map((listing) => (
                    <motion.div
                        key={listing.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 relative overflow-hidden"
                    >
                        <div className="absolute top-4 right-4 z-10">
                            <span className="flex items-center gap-1.5 text-xs font-bold text-red-500 bg-white px-2.5 py-1 rounded-full shadow-sm border border-red-100">
                                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span> Live
                            </span>
                        </div>

                        <div className="w-full h-32 bg-emerald-50 rounded-xl mb-4 overflow-hidden relative">
                            {listing.image_url ? (
                                <img
                                    src={`http://localhost:8000${listing.image_url}`}
                                    alt={listing.title}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <>
                                    <div className="absolute inset-0 bg-gradient-to-br from-emerald-100 via-lime-50 to-orange-100"></div>
                                    <div className="absolute inset-0 flex items-center justify-center text-emerald-700 font-black text-lg tracking-tight px-4 text-center">
                                        {listing.title}
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="space-y-2">
                            <h4 className="font-bold text-gray-900 truncate pr-16">{listing.title}</h4>
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-md">
                                    Qty: {listing.quantity}
                                </span>
                                <span className="text-sm font-black text-brand-green">₦{Number(listing.flash_price || 0).toLocaleString()}</span>
                            </div>
                            <div className="pt-2">
                                <CountdownTimer expiryTime={listing.expiry_time} />
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};

export default ActiveListingsGrid;
