import React, { useState } from 'react';
import { MapContainer, TileLayer, Circle, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';

const VendorHeatmap = () => {
    // Mock data for hot zones with actual coordinates (Lagos approximate)
    const hotZones = [
        { id: 1, name: "Ikeja Vendor Hub", position: [6.6018, 3.3515], radius: 1500, color: "red", wasteReduced: "1.2 Tons" },
        { id: 2, name: "Yaba Market Area", position: [6.5095, 3.3711], radius: 2000, color: "orange", wasteReduced: "800 kg" },
        { id: 3, name: "Lekki Phase 1", position: [6.4357, 3.4720], radius: 1200, color: "green", wasteReduced: "300 kg" },
        { id: 4, name: "Surulere Connect", position: [6.5000, 3.3500], radius: 1800, color: "orange", wasteReduced: "650 kg" },
    ];

    const center = [6.5244, 3.3792]; // Lagos center

    return (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 h-full flex flex-col">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-gray-900 font-bold text-lg flex items-center gap-2">
                    <MapPin size={20} className="text-brand-green" />
                    Live Impact Heatmap
                </h3>
                <span className="flex items-center gap-1 text-xs font-bold text-red-500 bg-red-50 px-2 py-1 rounded-full animate-pulse">
                    <span className="w-2 h-2 rounded-full bg-red-500"></span> Live
                </span>
            </div>

            <div className="relative flex-grow rounded-2xl overflow-hidden border border-gray-100 min-h-[400px]">
                <MapContainer center={center} zoom={11} style={{ height: '100%', width: '100%' }}>
                    <TileLayer
                        url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    />

                    {hotZones.map((zone) => (
                        <Circle
                            key={zone.id}
                            center={zone.position}
                            pathOptions={{ fillColor: zone.color, color: zone.color, fillOpacity: 0.4, weight: 0 }}
                            radius={zone.radius}
                        >
                            <Popup>
                                <div className="text-center">
                                    <h4 className="font-bold text-gray-900 mb-1">{zone.name}</h4>
                                    <p className="text-sm text-gray-500">
                                        Waste Reduced: <span className="font-bold text-brand-green">{zone.wasteReduced}</span>
                                    </p>
                                </div>
                            </Popup>
                        </Circle>
                    ))}
                </MapContainer>
            </div>

            <div className="mt-4 flex gap-4 text-xs font-medium text-gray-500 justify-center">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-500 opacity-50"></span> Low Activity</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-orange-500 opacity-50"></span> Medium Activity</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500 opacity-50"></span> High Volume</span>
            </div>
        </div>
    );
};

export default VendorHeatmap;
