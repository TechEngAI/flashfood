import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, MapPin, Recycle, CheckCircle, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const FindRecyclers = () => {
    const navigate = useNavigate();
    const [recyclers, setRecyclers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [bookingId, setBookingId] = useState(null);
    const [successBooking, setSuccessBooking] = useState(null);

    useEffect(() => {
        const fetchRecyclers = async () => {
            setLoading(true);
            setError('');
            try {
                const res = await api.get('/api/recyclers/nearby');
                setRecyclers(res.data);
            } catch (err) {
                setError(err.response?.data?.detail || 'Failed to load recyclers.');
            } finally {
                setLoading(false);
            }
        };

        fetchRecyclers();
    }, []);

    const handleBookPickup = async (recyclerId) => {
        setBookingId(recyclerId);
        setError('');
        try {
            const res = await api.post('/api/recycle-orders', { recycler_id: recyclerId });
            setSuccessBooking(res.data);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to book pickup.');
        } finally {
            setBookingId(null);
        }
    };

    return (
        <div className="max-w-3xl mx-auto px-4 py-8 pb-24">
            <button
                onClick={() => navigate(-1)}
                className="flex items-center text-gray-900 font-bold hover:text-black mb-6 transition"
            >
                <ArrowLeft size={20} className="mr-2" />
                Back
            </button>

            <div className="mb-8">
                <h1 className="text-3xl font-black tracking-tight text-gray-900 mb-2">Find Recyclers</h1>
                <p className="text-gray-500 font-medium">Compare recycler rates nearby and book a pickup instantly.</p>
            </div>

            {error && (
                <div className="mb-6 rounded-2xl p-4 border flex items-center gap-3 bg-red-50 text-red-700 border-red-200">
                    <AlertCircle size={18} />
                    <span className="font-semibold">{error}</span>
                </div>
            )}

            {loading ? (
                <div className="space-y-4">
                    {[1, 2, 3].map((item) => (
                        <div key={item} className="bg-white border border-gray-100 rounded-3xl h-36 animate-pulse"></div>
                    ))}
                </div>
            ) : recyclers.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center shadow-sm border border-gray-100">
                    <Recycle className="mx-auto text-gray-300 mb-4" size={42} />
                    <p className="text-lg font-bold text-gray-900">No recyclers nearby</p>
                    <p className="text-gray-500 mt-1">Active recycling partners will appear here once they are online.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {recyclers.map((recycler) => (
                        <motion.div
                            key={recycler.id}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Recycler</p>
                                <h2 className="text-xl font-black text-gray-900">{recycler.full_name}</h2>
                                <div className="flex flex-wrap items-center gap-3 mt-3 text-sm text-gray-500">
                                    <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full font-bold">
                                        ₦{Number(recycler.price_per_kg || 0).toLocaleString()} / KG
                                    </span>
                                    <span className="flex items-center gap-1 font-medium">
                                        <MapPin size={15} />
                                        {Number(recycler.distance_km || 0).toFixed(1)} km away
                                    </span>
                                </div>
                            </div>

                            <button
                                onClick={() => handleBookPickup(recycler.id)}
                                disabled={bookingId === recycler.id}
                                className="bg-gray-900 text-white px-5 py-3 rounded-xl font-black hover:bg-black transition-colors disabled:opacity-60"
                            >
                                {bookingId === recycler.id ? 'Booking...' : 'Book Pickup'}
                            </button>
                        </motion.div>
                    ))}
                </div>
            )}

            <AnimatePresence>
                {successBooking && (
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0, y: 16, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 12, scale: 0.97 }}
                            className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-gray-100 text-center"
                        >
                            <div className="w-14 h-14 rounded-full bg-green-50 text-green-600 flex items-center justify-center mx-auto mb-4">
                                <CheckCircle size={28} />
                            </div>
                            <h2 className="text-2xl font-black text-gray-900 mb-2">Pickup Booked</h2>
                            <p className="text-gray-500 mb-5">Share this claim code with the recycler when they arrive for collection.</p>
                            <div className="bg-gray-100 rounded-2xl p-4 mb-5 border border-gray-200">
                                <p className="text-[2.25rem] leading-none font-mono font-black tracking-widest text-gray-900 uppercase">
                                    {successBooking.claim_code}
                                </p>
                            </div>
                            <div className="bg-gray-50 rounded-2xl p-4 text-left text-sm text-gray-600 space-y-1 mb-5">
                                <p><span className="font-bold text-gray-900">Recycler:</span> {successBooking.recycler_name}</p>
                                <p><span className="font-bold text-gray-900">Rate:</span> ₦{Number(successBooking.price_per_kg || 0).toLocaleString()} / KG</p>
                                <p><span className="font-bold text-gray-900">Distance:</span> {Number(successBooking.distance_km || 0).toFixed(1)} km</p>
                            </div>
                            <button
                                onClick={() => setSuccessBooking(null)}
                                className="w-full py-3 rounded-xl bg-gray-900 text-white font-black"
                            >
                                Done
                            </button>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default FindRecyclers;
