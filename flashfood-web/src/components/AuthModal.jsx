import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const AuthModal = ({ isOpen, onClose, onLoginSuccess }) => {
    const navigate = useNavigate();
    const [step, setStep] = useState('role-select'); // 'role-select', 'register', 'login', 'otp'
    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        phone_number: '',
        password: '',
        confirm_password: '',
        role: 'Consumer',
        price_per_kg: '',
    });

    const [otp, setOtp] = useState(['', '', '', '']);
    const [otpTimer, setOtpTimer] = useState(60);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [userLocation, setUserLocation] = useState(null);

    useEffect(() => {
        let interval;
        if (step === 'otp' && otpTimer > 0) {
            interval = setInterval(() => setOtpTimer((t) => t - 1), 1000);
        }
        return () => clearInterval(interval);
    }, [step, otpTimer]);

    useEffect(() => {
        if (!isOpen || !('geolocation' in navigator)) return;

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setUserLocation({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                });
            },
            () => {
                setUserLocation(null);
            }
        );
    }, [isOpen]);

    if (!isOpen) return null;

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleRegister = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            // Backend expects username, we pass the email as the unique username
            await api.post('/register', {
                ...formData,
                username: formData.email,
                state: 'Lagos',
                price_per_kg: formData.role === 'RECYCLER' ? Number(formData.price_per_kg) : null,
                latitude: userLocation?.latitude ?? null,
                longitude: userLocation?.longitude ?? null,
            });
            setStep('otp');
            setOtpTimer(60);
        } catch (err) {
            console.log("Registration Error Details:", err.response?.data);
            if (err.response?.status === 422 && Array.isArray(err.response?.data?.detail)) {
                // Map FastAPI Pydantic validation errors
                const errorMessages = err.response.data.detail.map(errObj => {
                    const field = errObj.loc[errObj.loc.length - 1];
                    return `${field.replace('_', ' ')}: ${errObj.msg}`;
                });
                setError(`Validation Error - ${errorMessages.join(' | ')}`);
            } else {
                // Standard 400 or other string-based detail errors
                setError(err.response?.data?.detail || "Registration failed. Verify fields.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const params = new URLSearchParams();
            // Using email as username for authentication
            params.append('username', formData.email);
            params.append('password', formData.password);

            const res = await api.post('/token', params, {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            });

            onLoginSuccess(res.data.user_metadata, res.data.access_token);
            onClose();

            if (res.data.user_metadata.role === 'Consumer') {
                navigate('/explore');
            } else if (res.data.user_metadata.role === 'Vendor') {
                navigate('/dashboard');
            } else if (res.data.user_metadata.role === 'RECYCLER') {
                navigate('/recycler-dashboard');
            }
        } catch (err) {
            console.log("Login Error Details:", err.response?.data);
            if (err.response?.status === 403) {
                setStep('otp');
                setOtpTimer(60);
                setError("Account not verified. Please check your SMS for the OTP.");
            } else if (err.response?.status === 422 && Array.isArray(err.response?.data?.detail)) {
                // Map FastAPI Pydantic validation errors for Login
                const errorMessages = err.response.data.detail.map(errObj => {
                    const field = errObj.loc[errObj.loc.length - 1];
                    return `${field.replace('_', ' ')}: ${errObj.msg}`;
                });
                setError(`Validation Error - ${errorMessages.join(' | ')}`);
            } else {
                setError(err.response?.data?.detail || "Invalid credentials.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            await api.post('/verify-otp', {
                phone_number: formData.phone_number,
                otp_code: otp.join('')
            });
            // automatically login after successful verification
            await handleLogin(e);
        } catch (err) {
            setError(err.response?.data?.detail || "Invalid or expired OTP");
        } finally {
            setIsLoading(false);
        }
    };

    const handleOtpChange = (index, value) => {
        if (value.length > 1) return;
        if (!/^\d*$/.test(value)) return; // ensure numbers only

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);

        // Auto focus next
        if (value !== '' && index < 3) {
            const nextInput = document.getElementById(`otp-${index + 1}`);
            if (nextInput) nextInput.focus();
        }

        if (value === '' && index > 0) {
            const prevInput = document.getElementById(`otp-${index - 1}`);
            if (prevInput) prevInput.focus();
        }
    };

    const modalVariants = {
        hidden: { opacity: 0, x: 20, position: 'absolute' },
        visible: { opacity: 1, x: 0, position: 'relative' },
        exit: { opacity: 0, x: -20, position: 'absolute' }
    };

    return (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex justify-end">
            <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                className="bg-white w-full max-w-md h-full overflow-y-auto relative flex flex-col shadow-2xl border-l border-slate-100"
            >
                <button onClick={onClose} className="absolute right-4 top-4 text-gray-400 hover:text-gray-900 z-10 p-2 bg-gray-50 rounded-full transition-colors">
                    <X size={20} />
                </button>

                <div className="p-6 md:p-8">
                    {error && (
                        <div className="mb-6 p-3 bg-red-50 text-red-600 rounded-xl flex items-center gap-2 text-sm font-medium">
                            <AlertCircle size={18} />
                            {error}
                        </div>
                    )}

                    <div className="relative overflow-hidden w-full h-full min-h-[400px]">
                        <AnimatePresence mode="popLayout" initial={false}>

                            {/* ROLE SELECTOR STATE */}
                            {step === 'role-select' && (
                                <motion.form
                                    key="role-select"
                                    variants={modalVariants}
                                    initial="hidden" animate="visible" exit="exit"
                                    transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                    className="space-y-4 w-full flex flex-col h-full min-h-[400px] justify-center"
                                >
                                    <div className="text-center mb-8">
                                        <h2 className="text-3xl font-black text-gray-900 tracking-tight">Welcome</h2>
                                        <p className="text-gray-500 text-sm mt-2 font-medium">Choose how you want to use FlashFood.</p>
                                    </div>

                                    <div className="space-y-3">
                                        <button
                                            type="button"
                                            onClick={() => { setFormData({ ...formData, role: 'Consumer', price_per_kg: '' }); setStep('register'); }}
                                            className="w-full text-left p-6 border border-slate-200 hover:border-brand-green rounded-3xl transition-all hover:bg-emerald-50 group relative overflow-hidden"
                                        >
                                            <div className="absolute right-0 top-0 w-32 h-full opacity-20 bg-[url('https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=200&auto=format&fit=crop')] bg-cover bg-left group-hover:scale-110 transition-transform duration-500 rounded-r-3xl" style={{ maskImage: 'linear-gradient(to right, transparent, black)' }}></div>
                                            <div className="relative z-10">
                                                <h3 className="text-xl font-black text-gray-900 group-hover:text-brand-green">I am a Hungry Neighbor</h3>
                                                <p className="text-sm text-gray-500 mt-1">Find discounted meals and save cash.</p>
                                            </div>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => { setFormData({ ...formData, role: 'Vendor', price_per_kg: '' }); setStep('register'); }}
                                            className="w-full text-left p-6 border border-slate-200 hover:border-orange-500 rounded-3xl transition-all hover:bg-orange-50 group relative overflow-hidden"
                                        >
                                            <div className="absolute right-0 top-0 w-32 h-full opacity-20 bg-[url('https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=200&auto=format&fit=crop')] bg-cover bg-left group-hover:scale-110 transition-transform duration-500 rounded-r-3xl" style={{ maskImage: 'linear-gradient(to right, transparent, black)' }}></div>
                                            <div className="relative z-10">
                                                <h3 className="text-xl font-black text-gray-900 group-hover:text-orange-500">I am a Local Business</h3>
                                                <p className="text-sm text-gray-500 mt-1">List surplus food and recover costs.</p>
                                            </div>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => { setFormData({ ...formData, role: 'RECYCLER' }); setStep('register'); }}
                                            className="w-full text-left p-6 border border-slate-200 hover:border-blue-500 rounded-3xl transition-all hover:bg-blue-50 group relative overflow-hidden"
                                        >
                                            <div className="absolute right-0 top-0 w-32 h-full opacity-20 bg-[url('https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=200&auto=format&fit=crop')] bg-cover bg-left group-hover:scale-110 transition-transform duration-500 rounded-r-3xl" style={{ maskImage: 'linear-gradient(to right, transparent, black)' }}></div>
                                            <div className="relative z-10">
                                                <h3 className="text-xl font-black text-gray-900 group-hover:text-blue-500">I am a Recycling Partner</h3>
                                                <p className="text-sm text-gray-500 mt-1">Collect waste and set your own buying rates per KG.</p>
                                            </div>
                                        </button>
                                    </div>
                                    <div className="text-center pt-8 text-sm text-gray-500 font-medium">
                                        Already have an account? <button type="button" onClick={() => setStep('login')} className="text-brand-green font-black hover:underline">Log in</button>
                                    </div>
                                </motion.form>
                            )}

                            {/* REGISTRATION STATE */}
                            {step === 'register' && (
                                <motion.form
                                    key="register"
                                    variants={modalVariants}
                                    initial="hidden" animate="visible" exit="exit"
                                    transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                    onSubmit={handleRegister}
                                    className="space-y-4 w-full flex flex-col h-full justify-center"
                                >
                                    <div className="text-center mb-8">
                                        <h2 className="text-3xl font-black text-gray-900 tracking-tight">Join FlashFood</h2>
                                        <p className="text-gray-500 text-sm mt-2 font-medium">Creating account as {formData.role}</p>
                                    </div>

                                    <input type="text" name="full_name" placeholder="Full Name" onChange={handleChange} required className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none transition-all" />
                                    <input type="email" name="email" placeholder="Email Address" onChange={handleChange} required className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none transition-all" />
                                    <input type="tel" name="phone_number" placeholder="Phone Number (e.g. 080...)" onChange={handleChange} required className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none transition-all" />

                                    {formData.role === 'RECYCLER' && (
                                        <input
                                            type="number"
                                            min="1"
                                            step="0.01"
                                            name="price_per_kg"
                                            placeholder="Buying Price per KG (₦)"
                                            value={formData.price_per_kg}
                                            onChange={handleChange}
                                            required
                                            className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none transition-all"
                                        />
                                    )}

                                    <div className="grid grid-cols-2 gap-3">
                                        <input type="password" name="password" placeholder="Password" onChange={handleChange} required className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none transition-all" />
                                        <input type="password" name="confirm_password" placeholder="Confirm Password" onChange={handleChange} required className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none transition-all" />
                                    </div>

                                    <button type="submit" disabled={isLoading} className="w-full py-4 bg-brand-green hover:opacity-90 text-white rounded-xl font-black transition-all mt-4 transform active:scale-[0.98]">
                                        {isLoading ? 'Processing...' : 'Create Account'}
                                    </button>
                                    <div className="text-center pt-4 text-sm text-gray-500">
                                        <button type="button" onClick={() => setStep('role-select')} className="text-gray-500 font-bold hover:underline">Back to choices</button>
                                    </div>
                                </motion.form>
                            )}

                            {/* LOGIN STATE */}
                            {step === 'login' && (
                                <motion.form
                                    key="login"
                                    variants={modalVariants}
                                    initial="hidden" animate="visible" exit="exit"
                                    transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                    onSubmit={handleLogin}
                                    className="space-y-4 w-full"
                                >
                                    <div className="text-center mb-8">
                                        <div className="w-16 h-16 bg-brand-green/10 rounded-2xl flex items-center justify-center mx-auto mb-4 text-brand-green">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" /></svg>
                                        </div>
                                        <h2 className="text-3xl font-black text-gray-900">Welcome Back</h2>
                                        <p className="text-gray-500 text-sm mt-2">Access your Micro-Wallet and exclusive deals.</p>
                                    </div>

                                    <input type="email" name="email" placeholder="Email Address" onChange={handleChange} required className="w-full p-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none transition-all" />
                                    <input type="password" name="password" placeholder="Password" onChange={handleChange} required className="w-full p-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green outline-none transition-all" />

                                    <button type="submit" disabled={isLoading} className="w-full py-4 bg-brand-green hover:opacity-90 text-white rounded-xl font-bold transition-all mt-6 transform active:scale-[0.98]">
                                        {isLoading ? 'Authenticating...' : 'Log In'}
                                    </button>
                                    <div className="text-center pt-6 text-sm text-gray-500">
                                        New to Flash-Food? <button type="button" onClick={() => setStep('role-select')} className="text-brand-green font-bold hover:underline">Sign up</button>
                                    </div>
                                </motion.form>
                            )}

                            {/* OTP STATE */}
                            {step === 'otp' && (
                                <motion.form
                                    key="otp"
                                    variants={modalVariants}
                                    initial="hidden" animate="visible" exit="exit"
                                    transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                                    onSubmit={handleVerifyOtp}
                                    className="space-y-6 w-full flex flex-col items-center justify-center h-full min-h-[350px]"
                                >
                                    <div className="text-center w-full">
                                        <h2 className="text-3xl font-black text-gray-900 mb-2">Verify Phone</h2>
                                        <p className="text-gray-500 text-sm">We sent a 4-digit code to <br /><span className="font-bold text-gray-800">{formData.phone_number}</span></p>
                                    </div>

                                    <div className="flex justify-center gap-3 md:gap-4 my-8 w-full">
                                        {otp.map((digit, idx) => (
                                            <input
                                                key={idx}
                                                id={`otp-${idx}`}
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={1}
                                                value={digit}
                                                onChange={(e) => handleOtpChange(idx, e.target.value)}
                                                className="w-14 h-16 md:w-16 md:h-18 text-center text-3xl font-black bg-gray-50 border-2 border-gray-200 rounded-2xl focus:border-brand-green focus:bg-emerald-50 focus:ring-4 focus:ring-brand-green/20 outline-none transition-all"
                                            />
                                        ))}
                                    </div>

                                    <button type="submit" disabled={isLoading || otp.join('').length < 4} className="w-full py-4 bg-brand-green hover:opacity-90 text-white rounded-xl font-bold transition-all transform active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100">
                                        {isLoading ? 'Verifying...' : 'Confirm Identity'}
                                    </button>

                                    <div className="text-center pt-2 w-full">
                                        <button
                                            type="button"
                                            disabled={otpTimer > 0}
                                            onClick={() => setOtpTimer(60)}
                                            className={`text-sm font-bold transition-colors ${otpTimer > 0 ? 'text-gray-400' : 'text-brand-green hover:text-brand-green/80'}`}
                                        >
                                            {otpTimer > 0 ? `Resend OTP in ${otpTimer}s` : 'Resend OTP Code'}
                                        </button>
                                    </div>
                                </motion.form>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default AuthModal;
