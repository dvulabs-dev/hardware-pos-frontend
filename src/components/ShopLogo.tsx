import React from 'react';
import { ShopSnapshot } from '../types';

interface ShopLogoProps {
  shop: Pick<ShopSnapshot, 'logoDataUrl' | 'logoPreset' | 'shopName'>;
  size?: 'sm' | 'md' | 'lg';
  monochrome?: boolean;
}

export const ShopLogo: React.FC<ShopLogoProps> = ({
  shop,
  size = 'md',
  monochrome = false,
}) => {
  const boxClass =
    size === 'sm'
      ? 'w-8 h-8 rounded-xl'
      : size === 'lg'
      ? 'w-14 h-14 rounded-2xl'
      : 'w-11 h-11 rounded-2xl';

  const svgClass =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-8 h-8' : 'w-6 h-6';

  if (shop.logoDataUrl) {
    return (
      <img
        src={shop.logoDataUrl}
        alt={`${shop.shopName} logo`}
        className={`${boxClass} object-contain border border-slate-200 bg-white p-1 shadow-sm`}
      />
    );
  }

  if (shop.logoPreset === 'none') {
    return null;
  }

  const containerStyle = monochrome
    ? 'bg-slate-900 text-white'
    : 'bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-sm ring-1 ring-teal-700/20';

  return (
    <div
      className={`${boxClass} ${containerStyle} flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      {shop.logoPreset === 'hammer' && (
        <svg viewBox="0 0 28 28" fill="none" className={svgClass}>
          <path
            d="M7 9.5L11.5 5L16.5 10L12 14.5L7 9.5Z"
            fill="currentColor"
            fillOpacity="0.25"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M14.5 12L22.5 20C23.2 20.7 23.2 21.8 22.5 22.5C21.8 23.2 20.7 23.2 20 22.5L12 14.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M15.5 6L18.5 5L20 7.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {shop.logoPreset === 'bolt' && (
        <svg viewBox="0 0 28 28" fill="none" className={svgClass}>
          <path
            d="M14 4L22.5 8.9V18.7L14 23.6L5.5 18.7V8.9L14 4Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle
            cx="14"
            cy="13.8"
            r="3.8"
            fill="currentColor"
            fillOpacity="0.15"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      )}

      {(shop.logoPreset === 'wrench' || !shop.logoPreset) && (
        <svg viewBox="0 0 28 28" fill="none" className={svgClass}>
          <path
            d="M19.5 5.5C17.2 5.5 15.3 7.4 15.3 9.7C15.3 10.3 15.4 10.9 15.7 11.4L7.2 19.9C6.4 20.7 6.4 22 7.2 22.8C8 23.6 9.3 23.6 10.1 22.8L18.6 14.3C19.1 14.6 19.7 14.7 20.3 14.7C22.6 14.7 24.5 12.8 24.5 10.5C24.5 9.6 24.2 8.8 23.7 8.1L21 10.8L18.2 8L20.9 5.3C20.5 5.4 20 5.5 19.5 5.5Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="8.6" cy="21.4" r="1.2" fill="currentColor" />
        </svg>
      )}
    </div>
  );
};
