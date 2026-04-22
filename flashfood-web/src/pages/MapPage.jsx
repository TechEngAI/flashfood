import React from 'react';
import VendorHeatmap from '../components/map/VendorHeatmap';

const MapPage = () => {
    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center">
            <div className="w-full bg-white border-b border-gray-100 p-4 sticky top-0 z-10 shadow-sm">
                <h1 className="text-2xl font-black text-center text-gray-900">Flash-Sales Map</h1>
            </div>

            <div className="flex-grow w-full max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6">
                <p className="text-gray-600 text-center max-w-2xl mx-auto">
                    Discover discounted surplus meals near you and view the live impact of waste reduction in different zones.
                </p>

                <div className="w-full lg:h-[600px] h-[500px]">
                    <VendorHeatmap />
                </div>
            </div>
        </div>
    );
};

export default MapPage;
