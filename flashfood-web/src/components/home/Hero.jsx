import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Leaf } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Hero = ({ user, onOpenAuth }) => {
    const navigate = useNavigate();

    const [actionState, setActionState] = React.useState(null);

    const handleStartSaving = () => {
        if (!user) {
            onOpenAuth();
        } else if (user.role === 'Consumer') {
            navigate('/explore');
        } else if (user.role === 'Vendor') {
            setActionState('saving');
            setTimeout(() => setActionState(null), 3000);
        } else if (user.role === 'RECYCLER') {
            navigate('/recycler-dashboard');
        }
    };

    const handleListFood = () => {
        if (!user) {
            onOpenAuth();
        } else if (user.role === 'Vendor') {
            navigate('/dashboard');
        } else if (user.role === 'Consumer') {
            setActionState('listing');
            setTimeout(() => setActionState(null), 3000);
        } else if (user.role === 'RECYCLER') {
            navigate('/recycler-dashboard');
        }
    };

    return (
        <section className="relative overflow-hidden bg-white pt-24 pb-16 sm:pt-32 sm:pb-24 lg:pt-32 lg:pb-32 min-h-[90vh] flex items-center">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">

                    {/* Left Text Content */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                        className="text-left"
                    >
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 text-brand-green text-sm font-semibold mb-6 border border-emerald-100">
                            <Leaf size={16} />
                            <span>Building the Circular Economy</span>
                        </div>

                        <h1 className="text-4xl sm:text-5xl lg:text-7xl font-black tracking-tighter text-gray-900 leading-[1.05] mb-6">
                            Eat Well. <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-accent to-orange-500">Waste Less.</span> <br />
                            Earn Cash.
                        </h1>

                        <p className="text-lg text-gray-600 mb-8 max-w-xl leading-relaxed">
                            Nigeria's first circular food ecosystem. Buy surplus meals at 50% off, turn your trash into wallet credits, and share tools with your community.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-4">
                            <button
                                onClick={handleStartSaving}
                                className={`px-8 py-3.5 rounded-full text-lg font-bold transition-all w-full sm:w-auto text-center ${actionState === 'saving' ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30' : 'bg-brand-green hover:bg-emerald-700 text-white shadow-md shadow-brand-green/20'}`}
                            >
                                {actionState === 'saving' ? "Use Vendor Portal →" : "Start Saving"}
                            </button>
                            <button
                                onClick={handleListFood}
                                className={`border-2 px-8 py-3.5 rounded-full text-lg font-bold transition-all w-full sm:w-auto text-center ${actionState === 'listing' ? 'bg-orange-50 border-orange-200 text-orange-600' : 'bg-white hover:bg-gray-50 text-gray-900 border-gray-900'}`}
                            >
                                {actionState === 'listing' ? "Use Consumer Portal →" : "List Your Food"}
                            </button>
                        </div>
                        <div className="mt-8 flex items-center gap-4 text-sm text-gray-500 font-medium">
                            <div className="flex -space-x-2">
                                {/* Placeholder avatars */}
                                {[1, 2, 3].map((i) => (
                                    <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-gray-200" />
                                ))}
                            </div>
                            <p>Join 10,000+ eco-warriors</p>
                        </div>
                    </motion.div>

                    {/* Right Visual Content (Split Layout) */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="relative lg:h-[600px] flex justify-center lg:justify-end"
                    >
                        {/* Split layout representation using CSS and gradients */}
                        <div className="relative w-full max-w-md aspect-[4/5] rounded-3xl overflow-hidden shadow-2xl">
                            {/* Top/Left half: Fresh Meal concept */}
                            <div className="absolute inset-0 bg-gradient-to-br from-amber-100 to-orange-50 flex items-center justify-center">
                                <div className="w-full h-[60%] absolute top-0 left-0 bg-[url('https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=800&auto=format&fit=crop')] bg-cover bg-center">
                                    <div className="absolute inset-0 bg-black/20" />
                                </div>
                            </div>

                            {/* Bottom/Right half: Trash-to-cash wallet concept */}
                            <div className="absolute top-[50%] left-0 w-full h-[50%] bg-white p-6 shadow-t-xl transform -skew-y-3 origin-bottom-right rounded-t-3xl border-t border-gray-100 flex flex-col justify-end pb-8">
                                <div className="transform skew-y-3">
                                    <div className="flex justify-between items-center mb-4">
                                        <span className="text-gray-500 font-medium">Wallet Balance</span>
                                        <span className="text-brand-green bg-emerald-50 px-2 py-1 rounded text-xs font-bold">+₦1,500</span>
                                    </div>
                                    <div className="text-4xl font-black text-gray-900 mb-6">₦12,450.00</div>

                                    <div className="space-y-3">
                                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                                            <div className="w-10 h-10 bg-emerald-100 text-brand-green rounded-full flex items-center justify-center">
                                                <Leaf size={18} />
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-gray-900">Plastics Recycled</p>
                                                <p className="text-xs text-gray-500">2.5kg • Today</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Decorative background blobs */}
                        <div className="absolute -top-10 -right-10 w-40 h-40 bg-brand-accent/20 rounded-full blur-3xl -z-10" />
                        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-brand-green/20 rounded-full blur-3xl -z-10" />
                    </motion.div>

                </div>
            </div>
        </section>
    );
};

export default Hero;
