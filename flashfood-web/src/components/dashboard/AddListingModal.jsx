import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, UploadCloud, AlertCircle } from 'lucide-react';
import api from '../../api/axios';

const AddListingModal = ({ isOpen, onClose, onListingAdded }) => {
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        original_price: '',
        flash_price: '',
        delivery_fee: '',
        quantity: 1,
        duration_hours: 1 // Default 1 hour
    });
    const [imagePreview, setImagePreview] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [vendorLocation, setVendorLocation] = useState(null);

    React.useEffect(() => {
        if (isOpen) {
            if ("geolocation" in navigator) {
                navigator.geolocation.getCurrentPosition(
                    (pos) => setVendorLocation([pos.coords.latitude, pos.coords.longitude]),
                    (err) => {
                        console.error("Geo error:", err);
                        // fallback to default
                    }
                );
            }
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            let imageUrl = null;
            if (imageFile) {
                const uploadData = new FormData();
                uploadData.append('image', imageFile);
                const uploadRes = await api.post('/api/uploads/image', uploadData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                imageUrl = uploadRes.data.image_url;
            }

            // Calculate expiry time from current time + selected duration
            const expiryTime = new Date();
            expiryTime.setHours(expiryTime.getHours() + Number(formData.duration_hours));

            const payload = {
                title: formData.title,
                description: formData.description || null,
                original_price: parseFloat(formData.original_price),
                flash_price: parseFloat(formData.flash_price),
                delivery_fee: parseFloat(formData.delivery_fee),
                quantity: parseInt(formData.quantity, 10),
                expiry_time: expiryTime.toISOString(),
                image_url: imageUrl,
            };

            // Use exact GPS coords if available to sync with explore local radius
            if (vendorLocation) {
                payload.latitude = vendorLocation[0];
                payload.longitude = vendorLocation[1];
            }

            const res = await api.post('/listings/', payload);
            if (onListingAdded) onListingAdded(res.data);

            // Reset and close
            setFormData({ title: '', description: '', original_price: '', flash_price: '', delivery_fee: '', quantity: 1, duration_hours: 1 });
            setImagePreview(null);
            setImageFile(null);
            onClose();

        } catch (err) {
            console.error(err);
            setError(err.response?.data?.detail || "Failed to create listing. Please check all fields.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AnimatePresence>
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden relative max-h-[90vh] flex flex-col"
                >
                    <div className="flex justify-between items-center p-6 border-b border-gray-100 shrink-0">
                        <h2 className="text-xl font-black text-gray-900">List Surplus Food</h2>
                        <button onClick={onClose} className="text-gray-400 hover:text-gray-900 p-2 bg-gray-50 rounded-full transition-colors">
                            <X size={20} />
                        </button>
                    </div>

                    <div className="p-6 overflow-y-auto">
                        {error && (
                            <div className="mb-6 p-3 bg-red-50 text-red-600 rounded-xl flex items-center gap-2 text-sm font-medium">
                                <AlertCircle size={18} />
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5" id="listing-form">

                            {/* Image Upload Mock */}
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Food Image</label>
                                <div className="border-2 border-dashed border-gray-200 rounded-2xl p-4 text-center hover:bg-gray-50 transition-colors cursor-pointer relative overflow-hidden group">
                                    {imagePreview ? (
                                        <img src={imagePreview} alt="Preview" className="w-full h-32 object-cover rounded-xl" />
                                    ) : (
                                        <div className="py-6 flex flex-col items-center">
                                            <UploadCloud className="w-8 h-8 text-gray-400 mb-2 group-hover:text-brand-green transition-colors" />
                                            <span className="text-sm text-gray-500 font-medium">Click to upload photo</span>
                                            <span className="text-xs text-gray-400 mt-1">PNG, JPG up to 5MB</span>
                                        </div>
                                    )}
                                    <input type="file" accept="image/*" onChange={handleImageChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Title</label>
                                    <input required type="text" name="title" value={formData.title} onChange={handleChange} placeholder="e.g. 5 Portions of Jollof Rice" className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none transition-all" />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Original Price (₦)</label>
                                        <input required type="number" min="0" step="50" name="original_price" value={formData.original_price} onChange={handleChange} placeholder="e.g. 2000" className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none transition-all text-gray-500 line-through" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-brand-green mb-2">Flash Price (₦)</label>
                                        <input required type="number" min="0" step="50" name="flash_price" value={formData.flash_price} onChange={handleChange} placeholder="e.g. 1000" className="w-full p-3.5 rounded-xl border-2 border-emerald-100 bg-emerald-50 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none transition-all font-bold text-gray-900" />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Quantity Available</label>
                                        <input required type="number" min="1" name="quantity" value={formData.quantity} onChange={handleChange} className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none transition-all" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Delivery Fee (₦)</label>
                                        <input required type="number" min="0" step="50" name="delivery_fee" value={formData.delivery_fee} onChange={handleChange} placeholder="e.g. 500" className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none transition-all bg-white" />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="col-span-2">
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Flash Sale Duration</label>
                                        <select name="duration_hours" value={formData.duration_hours} onChange={handleChange} className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none bg-white transition-all appearance-none cursor-pointer">
                                            <option value="0.5">30 Minutes</option>
                                            <option value="1">1 Hour</option>
                                            <option value="2">2 Hours</option>
                                            <option value="4">4 Hours</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Description (Optional)</label>
                                    <textarea name="description" value={formData.description} onChange={handleChange} rows="2" placeholder="Any dietary info or pickup text..." className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none transition-all resize-none"></textarea>
                                </div>
                            </div>
                        </form>
                    </div>

                    <div className="p-6 border-t border-gray-100 bg-gray-50 shrink-0">
                        <button
                            type="submit"
                            form="listing-form"
                            disabled={loading}
                            className="w-full py-4 bg-brand-green hover:opacity-90 text-white rounded-xl font-bold transition-all disabled:opacity-50 ring-offset-2 focus:ring-2 focus:ring-brand-green"
                        >
                            {loading ? 'Creating Listing...' : 'Publish to Marketplace'}
                        </button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default AddListingModal;
