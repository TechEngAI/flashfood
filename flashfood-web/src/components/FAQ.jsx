import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Wallet, Recycle, Users, ChevronDown } from 'lucide-react';

const faqData = [
    {
        icon: <Shield className="w-6 h-6 text-brand-green" />,
        question: "Is the surplus food safe to eat?",
        answer: "Absolutely. All our partners are vetted local vendors. They seal freshly cooked surplus food as 'Flash-Sales' at specific windows to ensure maximum safety and freshness."
    },
    {
        icon: <Wallet className="w-6 h-6 text-emerald-500" />,
        question: "How do I get paid for my recycling?",
        answer: "When our agents pick up your separated waste, they log the weight on the app. Your Micro-Wallet is credited instantly, which you can use to buy food or withdraw as cash."
    },
    {
        icon: <Recycle className="w-6 h-6 text-green-600" />,
        question: "What kind of waste can I monetize?",
        answer: "Currently, you can earn credits for Plastics (PET bottles), Aluminum cans, and sorted organic compost from kitchen scraps."
    },
    {
        icon: <Users className="w-6 h-6 text-brand-accent" />,
        question: "Is there a fee for borrowing tools?",
        answer: "No! The community hub operates on a Trust Score system. Earn a high 'Green Rating' by recycling regularly and returning tools safely to borrow more equipment for free."
    }
];

const FAQ = () => {
    const [openIndex, setOpenIndex] = useState(null);

    const toggleAccordion = (index) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    return (
        <section className="py-24 bg-gray-50 border-y border-gray-100">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="text-center mb-16"
                >
                    <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-4 text-gray-900">Frequently Asked Questions</h2>
                    <p className="text-gray-500 text-lg">Everything you need to know about the circular ecosystem.</p>
                </motion.div>

                <div className="space-y-4">
                    {faqData.map((faq, index) => {
                        const isOpen = openIndex === index;

                        return (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.4, delay: index * 0.1 }}
                                key={index}
                                className={`bg-white rounded-2xl border transition-colors ${isOpen ? 'border-brand-green/30 shadow-sm' : 'border-gray-100'
                                    }`}
                            >
                                <button
                                    onClick={() => toggleAccordion(index)}
                                    className="w-full flex justify-between items-center p-6 text-left focus:outline-none"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 shadow-sm rounded-xl bg-gray-50 flex justify-center items-center flex-shrink-0">
                                            {faq.icon}
                                        </div>
                                        <span className="font-bold text-gray-900 text-lg">{faq.question}</span>
                                    </div>
                                    <ChevronDown
                                        className={`text-gray-400 transition-transform duration-300 flex-shrink-0 ${isOpen ? 'rotate-180 text-brand-green' : ''
                                            }`}
                                    />
                                </button>
                                <AnimatePresence>
                                    {isOpen && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.3 }}
                                            className="overflow-hidden"
                                        >
                                            <div className="p-6 pt-0 pl-20 text-gray-600 leading-relaxed border-t border-gray-50">
                                                {faq.answer}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default FAQ;
