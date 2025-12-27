"use client"

import React from 'react';
import { Leaf, MapPin, Phone } from 'lucide-react';

interface CompanyInfo {
    name: string;
    sub_title: string;
    address: string;
    phone: string;
    ice: string;
    rc: string;
    logo_url?: string;
}

interface ClientInfo {
    name: string;
    code?: string;
    address?: string;
    ice?: string;
    phone?: string;
}

interface PremiumHeaderProps {
    company: CompanyInfo;
    client: ClientInfo;
    partnerType?: "Client" | "Fournisseur";
}

const CompanyLogo = ({ logoUrl, companyName }: { logoUrl?: string; companyName: string }) => (
    <div className="flex items-center gap-4 text-[#008A45] mb-2">
        <div className="w-[75px] h-[75px] bg-[#008A45] rounded-xl flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
            {logoUrl ? (
                <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" />
            ) : (
                <Leaf size={45} strokeWidth={2.5} className="text-white" />
            )}
        </div>
        <div className="flex flex-col justify-center">
            <h1 className="text-[32px] font-black uppercase leading-[0.85] tracking-tight text-[#008A45] flex flex-col">
                {companyName === "STE HAMMOU GREEN IRRIGATION" || companyName === "HAMMOU GREEN" ? (
                    <>
                        <span>HAMMOU</span>
                        <span>GREEN</span>
                    </>
                ) : (
                    <span>{companyName}</span>
                )}
            </h1>
        </div>
    </div>
);

export function PremiumHeader({ company, client, partnerType = "Client" }: PremiumHeaderProps) {
    return (
        <header className="flex justify-between items-start mb-8 w-full">
            <div className="w-[55%] pt-1">
                <CompanyLogo logoUrl={company.logo_url} companyName={company.name} />

                <div className="mt-5 space-y-1.5">
                    <p className="font-extrabold text-[14px] uppercase text-gray-900 leading-tight pr-4 max-w-[450px]">
                        {company.sub_title}
                    </p>
                    <div className="flex items-start gap-2 text-gray-600 font-medium text-[12px]">
                        <MapPin size={14} className="text-[#008A45] mt-0.5 shrink-0" />
                        <span>{company.address}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600 font-medium text-[12px]">
                        <Phone size={14} className="text-[#008A45] shrink-0" />
                        <span>{company.phone}</span>
                    </div>
                    <p className="text-[12px] font-bold text-gray-700 mt-2">
                        ICE: {company.ice} • RC: {company.rc}
                    </p>
                </div>
            </div>

            <div className="w-[42%] border-[1.5px] border-[#008A45] rounded-xl p-6 bg-[#F4FAF6] shadow-sm mt-3">
                <div className="grid grid-cols-[75px_1fr] gap-y-3.5 text-[13px]">
                    <span className="font-bold text-[#006837]">{partnerType}:</span>
                    <span className="font-black text-gray-900 uppercase tracking-tight">{client.name}</span>

                    <span className="font-bold text-[#006837]">Code:</span>
                    <span className="font-semibold text-gray-800 tracking-wider">{client.code || '-'}</span>

                    <span className="font-bold text-[#006837] leading-tight">Adresse:</span>
                    <span className="font-semibold text-gray-800 whitespace-pre-wrap leading-tight">{client.address || '-'}</span>

                    <span className="font-bold text-[#006837]">ICE:</span>
                    <span className="font-semibold text-gray-800 tracking-wider">{client.ice || '-'}</span>

                    {client.phone && (
                        <>
                            <span className="font-bold text-[#006837]">Tél:</span>
                            <span className="font-semibold text-gray-800 tracking-wider">{client.phone}</span>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}
