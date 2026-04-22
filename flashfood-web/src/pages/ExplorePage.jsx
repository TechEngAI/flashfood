import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Filter, MapPin, Clock, Bell, LogOut, PackageOpen, Truck, PartyPopper, Navigation, ShieldCheck } from 'lucide-react';
import api from '../api/axios';
import confetti from 'canvas-confetti';
import { useNavigate } from 'react-router-dom';

const categories = ["All", "Rice", "Swallow", "Bakery", "Waste Drop-off"];

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1
        }
    }
};

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
};

const ExplorePage = ({ user, onLogout }) => {
    const navigate = useNavigate();
    const [listings, setListings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeCategory, setActiveCategory] = useState("All");
    const [userLocation, setUserLocation] = useState(null);
    const [processingId, setProcessingId] = useState(null);
    const [successOrder, setSuccessOrder] = useState(null);
    const [deliveryMethod, setDeliveryMethod] = useState('live');
    const [deliveryAddressQuery, setDeliveryAddressQuery] = useState("");
    const [deliveryResults, setDeliveryResults] = useState([]);
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [checkoutListing, setCheckoutListing] = useState(null);
    const [checkoutError, setCheckoutError] = useState("");

    // Default to Lagos coordinates
    const mapCenter = [6.5244, 3.3792];

    const searchLocation = async (query) => {
        if (!query || query.length < 3) return;
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=ng&limit=5`);
            const data = await res.json();
            setDeliveryResults(data.map(d => ({ name: d.display_name, lat: parseFloat(d.lat), lon: parseFloat(d.lon) })));
        } catch (err) {
            console.error("Nominatim Search Error:", err);
        }
    };

    useEffect(() => {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    setUserLocation([pos.coords.latitude, pos.coords.longitude]);
                },
                (err) => {
                    console.error("Geo error:", err);
                    setUserLocation(mapCenter);
                }
            );
        } else {
            setUserLocation(mapCenter);
        }
    }, []);

    useEffect(() => {
        // Wait until we have a location to fetch listings
        if (!userLocation) return;

        const fetchAllListings = async () => {
            try {
                setLoading(true);
                // Fetch all active listings within vicinity
                const res = await api.get(`/api/listings?lat=${userLocation[0]}&lng=${userLocation[1]}`);
                setListings(res.data);
            } catch (error) {
                console.error("Failed to fetch listings:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchAllListings();
    }, [userLocation]);

    // Filter logic placeholders
    const filteredListings = activeCategory === "All" ? listings : listings;

    const handleClaim = async (listing) => {
        try {
            setProcessingId(listing.id);

            const payload = {
                delivery_type: deliveryMethod,
                delivery_lat: deliveryMethod === 'manual' ? selectedLocation.lat : (userLocation ? userLocation[0] : null),
                delivery_lng: deliveryMethod === 'manual' ? selectedLocation.lon : (userLocation ? userLocation[1] : null),
                delivery_address_name: deliveryMethod === 'manual' ? selectedLocation.name : null
            };

            const res = await api.post(`/api/orders/claim/${listing.id}`, payload);

            // Success
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#059669', '#10b981', '#34d399']
            });

            setSuccessOrder({
                ...res.data,
                vendorName: listing.title,
                location: listing.distance_km != null ? `${listing.distance_km}km away` : 'Lagos, NG'
            });

            setListings(prev => prev.map(l => l.id === listing.id ? { ...l, quantity: l.quantity - 1 } : l));
            setCheckoutListing(null);
            setCheckoutError("");
        } catch (error) {
            console.error("Failed to claim:", error);
            // Graceful popup alert natively
            setCheckoutError(error.response?.data?.detail || "Vendor is too far for delivery (Limit: 1km).");
            setProcessingId(null);
        } finally {
            setProcessingId(null);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-24 font-sans relative">
            {listings.length === 0 && <p>Loading listings...</p>}

            {/* Vendor Mode Warning Banner */}
            {user && user.role !== 'Consumer' && (
                <div className="bg-amber-100 px-4 py-3 flex items-center justify-between z-50 relative">
                    <p className="text-sm text-amber-900 font-bold">You are viewing as a Vendor.</p>
                    <button className="text-sm font-black text-brand-green bg-white px-3 py-1.5 rounded-lg shadow-sm">
                        Switch Mode
                    </button>
                </div>
            )}

            {/* Floating Glassmorphic Header */}
            <div className="sticky top-0 z-[1000] pt-4 px-4 sm:px-6">
                <div className="bg-white/70 backdrop-blur-xl border border-slate-100 shadow-sm rounded-3xl p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <MapPin size={18} className="text-brand-green" />
                            <span className="font-bold text-gray-900 text-sm">Lagos, NG</span>
                        </div>
                        <div className="flex gap-2">
                            <div className="w-8 h-8 rounded-full bg-brand-green/20 flex items-center justify-center">
                                <Bell size={16} className="text-brand-green" />
                            </div>
                            <button onClick={onLogout} title="Log Out" className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center hover:bg-red-100 transition-colors">
                                <LogOut size={16} className="text-red-500" />
                            </button>
                        </div>
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search bus stops or landmarks (e.g. Lekki Phase 1)..."
                            value={deliveryAddressQuery}
                            onChange={(e) => {
                                setDeliveryAddressQuery(e.target.value);
                                searchLocation(e.target.value);
                            }}
                            className="w-full bg-gray-100/80 rounded-2xl py-3 pl-10 pr-10 text-sm font-medium outline-none border border-transparent focus:border-brand-green/50 focus:bg-white transition-all shadow-inner"
                        />
                        {deliveryAddressQuery && (
                            <button onClick={() => { setDeliveryAddressQuery(""); setDeliveryResults([]); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-[10px] uppercase hover:text-gray-900 bg-gray-200 px-2 py-1 rounded-md">
                                clear
                            </button>
                        )}
                        {deliveryResults.length > 0 && !selectedLocation && !checkoutListing && (
                            <div className="absolute top-12 left-0 right-0 bg-white border border-gray-100 rounded-2xl shadow-2xl z-50 overflow-hidden">
                                {deliveryResults.map((res, i) => (
                                    <button
                                        key={i}
                                        onClick={() => {
                                            setUserLocation([res.lat, res.lon]); // Overwrites core radius explicitly mapping dynamic logic natively over!
                                            setDeliveryAddressQuery(res.name);
                                            setDeliveryResults([]);
                                            setSelectedLocation(res);
                                        }}
                                        className="w-full text-left px-5 py-4 text-sm font-medium text-gray-700 hover:bg-emerald-50 hover:text-brand-green border-b border-gray-50 last:border-0 transition-colors"
                                    >
                                        {res.name}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="max-w-2xl mx-auto p-6 md:p-8">

                {/* Categories Header */}
                <div className="py-2 mb-4 overflow-x-auto no-scrollbar flex items-center gap-3">
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setActiveCategory(cat)}
                            className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold transition-all ${activeCategory === cat
                                ? 'bg-brand-green/10 text-brand-green shadow-sm'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                    <h2 className="text-xl font-black text-gray-900 tracking-tight">Showing meals within 10km of you</h2>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => navigate('/find-recyclers')}
                            className="bg-emerald-50 text-brand-green hover:bg-emerald-100 px-4 py-2 rounded-full text-sm font-black transition-colors"
                        >
                            Recycle & Earn
                        </button>
                        <span className="text-sm font-bold text-gray-500 bg-gray-100 px-3 py-1 rounded-full">{filteredListings.length} found</span>
                    </div>
                </div>

                {loading ? (
                    <div className="flex flex-col gap-6">
                        {[1, 2, 3].map(n => (
                            <div key={n} className="bg-white h-[350px] sm:h-48 rounded-3xl animate-pulse shadow-sm border border-slate-100"></div>
                        ))}
                    </div>
                ) : filteredListings.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="text-center py-16 bg-white rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center justify-center p-6"
                    >
                        <div className="bg-emerald-50 w-24 h-24 rounded-full flex items-center justify-center mb-4">
                            <PackageOpen className="text-brand-green" size={40} />
                        </div>
                        <h3 className="text-xl font-black text-gray-900 mb-2">No deals nearby</h3>
                        <p className="text-sm font-medium text-gray-500 mb-6 max-w-[250px]">
                            We couldn't find any surplus food in your immediate area right now.
                        </p>
                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            className="bg-brand-green text-white font-bold py-3 px-6 rounded-xl shadow-md w-full max-w-xs"
                        >
                            Notify me when food drops
                        </motion.button>
                    </motion.div>
                ) : (
                    <motion.div
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                        className="flex flex-col gap-6"
                    >
                        {filteredListings.map((listing) => (
                            <motion.div
                                variants={itemVariants}
                                key={listing.id}
                                className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden flex flex-col sm:flex-row group hover:shadow-md transition-shadow"
                            >
                                <div className="relative aspect-video sm:aspect-square sm:w-48 object-cover rounded-t-2xl sm:rounded-l-2xl sm:rounded-tr-none bg-gray-100 overflow-hidden sm:m-2 sm:mr-0">
                                    <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&auto=format&fit=crop')] bg-cover bg-center"></div>

                                    {/* Glassmorphic Top Bar */}
                                    <div className="absolute top-3 left-3 right-3 flex justify-between items-start">
                                        <div className="flex gap-2">
                                            <div className="bg-white/20 backdrop-blur-md border border-white/30 text-white text-xs font-black px-3 py-1.5 rounded-full drop-shadow-sm">
                                                LIVE
                                            </div>
                                            {listing.distance_km != null && listing.distance_km <= 0.5 && (
                                                <div className="bg-green-500 text-white border border-green-400 text-xs font-black px-3 py-1.5 rounded-full drop-shadow-sm animate-pulse">
                                                    Nearby
                                                </div>
                                            )}
                                        </div>
                                        <div className="bg-white/20 backdrop-blur-md text-white border border-white/30 text-xs font-black px-3 py-1.5 rounded-full shadow-sm drop-shadow-sm">
                                            {Math.round(((listing.original_price - listing.flash_price) / listing.original_price) * 100)}% OFF
                                        </div>
                                    </div>

                                    {/* Glassmorphic Bottom Bar */}
                                    <div className="absolute bottom-3 left-3 flex gap-2">
                                        <div className="bg-black/40 backdrop-blur-md border border-white/20 rounded-xl p-2 flex items-center gap-1 text-xs font-bold text-white">
                                            <MapPin size={12} />
                                            {listing.distance_km != null ? `${listing.distance_km}km` : 'Unknown'}
                                        </div>
                                        <div className="bg-black/40 backdrop-blur-md border border-white/20 rounded-xl p-2 flex items-center gap-1 text-xs font-bold text-white">
                                            <Clock size={12} className="text-white" />
                                            {listing.distance_km != null ? `${Math.ceil(listing.distance_km * 5)}m drive` : '2h left'}
                                        </div>
                                    </div>
                                </div>
                                <div className="p-5 flex flex-col flex-grow justify-between sm:w-[calc(100%-12rem)]">
                                    <div>
                                        <div className="flex justify-between items-start">
                                            <p className="text-xs font-bold text-gray-500 mb-1 tracking-wider uppercase">{listing.vendor_name || 'Vendor'}</p>
                                        </div>
                                        <h3 className="font-black text-lg text-gray-900 leading-tight">{listing.title}</h3>
                                    </div>

                                    <div className="mt-4 flex items-end justify-between">
                                        <div className="flex flex-col">
                                            <p className="text-sm text-gray-400 line-through font-medium mb-0.5">₦{listing.original_price}</p>
                                            <p className="text-3xl font-black text-brand-green tracking-tighter">₦{listing.flash_price}</p>
                                            <div className="flex items-center gap-1 text-xs font-bold text-gray-500 mt-1 bg-gray-100 w-fit px-2 py-0.5 rounded-md">
                                                <Truck size={12} /> Delivery: ₦{listing.delivery_fee || 0}
                                            </div>
                                        </div>
                                    </div>
                                    <motion.button
                                        whileTap={listing.quantity > 0 ? { scale: 0.95 } : {}}
                                        disabled={listing.quantity <= 0 || processingId === listing.id}
                                        onClick={() => {
                                            setCheckoutListing(listing);
                                            setDeliveryMethod('live'); // Reset state on modal enter explicitly mapping options clean
                                            setSelectedLocation(null);
                                            setDeliveryAddressQuery("");
                                            setCheckoutError("");
                                        }}
                                        className={`w-full font-black py-3.5 rounded-xl text-center shadow-sm transition-colors flex items-center justify-center gap-2 ${listing.quantity <= 0
                                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                            : 'bg-brand-green hover:bg-emerald-700 text-white'
                                            }`}
                                    >
                                        {processingId === listing.id ? (
                                            <>
                                                <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin"></div>
                                                Processing...
                                            </>
                                        ) : listing.quantity <= 0 ? (
                                            "Sold Out"
                                        ) : (
                                            "Reserve Meal"
                                        )}
                                    </motion.button>
                                </div>
                            </motion.div>
                        ))}
                    </motion.div>
                )}
            </div>

            {/* Checkout Reservation Overlay */}
            {checkoutListing && !successOrder && (
                <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className="bg-white border border-slate-100 rounded-3xl shadow-2xl p-6 w-full max-w-sm"
                    >
                        <h2 className="text-xl font-black text-gray-900 mb-4 tracking-tight">Delivery Options</h2>

                        <div className="flex flex-col gap-3 mb-6">
                            <button
                                onClick={() => { setDeliveryMethod('live'); setSelectedLocation(null); }}
                                className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all text-left ${deliveryMethod === 'live' ? 'border-brand-green bg-emerald-50 shadow-sm' : 'border-gray-100 hover:border-brand-green/30 hover:bg-gray-50'}`}
                            >
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${deliveryMethod === 'live' ? 'bg-brand-green text-white shadow-md' : 'bg-white border border-gray-200 text-gray-400'}`}>
                                    <Navigation size={18} />
                                </div>
                                <div>
                                    <p className={`font-black text-sm tracking-tight ${deliveryMethod === 'live' ? 'text-brand-green' : 'text-gray-900'}`}>My Current Location</p>
                                    <p className="text-xs font-bold text-gray-500 mt-0.5">Live GPS Tracking</p>
                                </div>
                            </button>

                            <button
                                onClick={() => setDeliveryMethod('manual')}
                                className={`flex flex-col gap-3 p-4 rounded-2xl border-2 transition-all text-left ${deliveryMethod === 'manual' ? 'border-brand-green bg-emerald-50 shadow-sm' : 'border-gray-100 hover:border-brand-green/30 hover:bg-gray-50'}`}
                            >
                                <div className="flex items-center gap-3 w-full">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${deliveryMethod === 'manual' ? 'bg-brand-green text-white shadow-md' : 'bg-white border border-gray-200 text-gray-400'}`}>
                                        <Search size={18} />
                                    </div>
                                    <div className="w-full">
                                        <p className={`font-black text-sm tracking-tight ${deliveryMethod === 'manual' ? 'text-brand-green' : 'text-gray-900'}`}>Custom Delivery Point</p>
                                        <p className="text-xs font-bold text-gray-500 mt-0.5">Search Map</p>
                                    </div>
                                </div>

                                {deliveryMethod === 'manual' && (
                                    <div className="relative w-full pt-2" onClick={e => e.stopPropagation()}>
                                        <input
                                            type="text"
                                            autoFocus
                                            placeholder="Search custom address..."
                                            value={deliveryAddressQuery}
                                            onChange={(e) => {
                                                setDeliveryAddressQuery(e.target.value);
                                                searchLocation(e.target.value);
                                                setSelectedLocation(null);
                                            }}
                                            className="w-full bg-white rounded-xl py-3 px-4 text-sm font-medium outline-none border border-brand-green/20 focus:border-brand-green focus:ring-2 focus:ring-brand-green/20 transition-all shadow-inner text-gray-800"
                                        />
                                        {deliveryResults.length > 0 && !selectedLocation && (
                                            <div className="absolute top-[60px] left-0 right-0 bg-white border border-gray-100 rounded-xl shadow-xl z-50 overflow-hidden max-h-48 overflow-y-auto w-full">
                                                {deliveryResults.map((res, i) => (
                                                    <button
                                                        key={i}
                                                        onClick={() => {
                                                            setSelectedLocation(res);
                                                            setDeliveryAddressQuery(res.name);
                                                            setDeliveryResults([]);
                                                        }}
                                                        className="w-full text-left px-4 py-3 text-sm font-bold text-gray-600 hover:bg-emerald-50 hover:text-brand-green border-b border-gray-50 transition-colors last:border-0"
                                                    >
                                                        {res.name}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </button>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setCheckoutListing(null)}
                                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 font-black py-4 rounded-2xl transition-colors text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => handleClaim(checkoutListing)}
                                disabled={processingId === checkoutListing.id || (deliveryMethod === 'manual' && !selectedLocation)}
                                className="flex-[2] bg-brand-green hover:bg-emerald-700 text-white font-black py-4 rounded-2xl shadow-md transition-colors text-sm disabled:bg-gray-300 flex items-center justify-center gap-2"
                            >
                                {processingId === checkoutListing.id ? (
                                    <>
                                        <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin"></div>
                                        Verifying...
                                    </>
                                ) : (
                                    "Confirm & Reserve"
                                )}
                            </button>
                        </div>
                        {checkoutError && (
                            <p className="text-sm font-bold text-red-500 mt-4 text-center bg-red-50 py-2 rounded-xl border border-red-100">
                                {checkoutError}
                            </p>
                        )}
                    </motion.div>
                </div>
            )}

            {/* Success Modal Overlay */}
            {successOrder && (
                <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className="bg-white/90 backdrop-blur-md border border-white/50 rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center"
                    >
                        <div className="w-16 h-16 bg-brand-green/10 rounded-full flex items-center justify-center mx-auto mb-4">
                            <ShieldCheck size={32} className="text-brand-green" />
                        </div>
                        <h2 className="text-2xl font-black text-gray-900 mb-1">Claim Successful!</h2>
                        <p className="text-sm font-medium text-gray-500 mb-6">Give this code to the vendor upon delivery to confirm receipt.</p>

                        <div className="bg-gray-100/80 rounded-xl p-4 mb-6 border border-gray-200">
                            <p className="text-[2.5rem] leading-none font-mono font-black tracking-widest text-gray-900 uppercase">
                                {successOrder.claim_code}
                            </p>
                        </div>

                        <div className="flex flex-col gap-1 mb-8 text-sm font-medium text-gray-600 bg-white/50 p-4 rounded-xl text-left border border-white">
                            <p><span className="font-bold text-gray-900">Vendor:</span> {successOrder.vendorName}</p>
                            <p className="flex items-center gap-1.5 mt-1">
                                <MapPin size={14} className="text-brand-green shrink-0" />
                                {successOrder.location}
                            </p>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setSuccessOrder(null)}
                                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 rounded-xl transition-colors text-sm"
                            >
                                Close
                            </button>
                            <button
                                onClick={() => {
                                    setSuccessOrder(null);
                                    navigate('/my-orders');
                                }}
                                className="flex-[2] bg-brand-green hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-sm transition-colors text-sm"
                            >
                                View My Orders
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default ExplorePage;
