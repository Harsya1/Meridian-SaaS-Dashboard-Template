import React from 'react';
import shipOntimeUrl from '../../assets/maritime/ship-topdown-ontime.svg';
import shipAlertUrl from '../../assets/maritime/ship-topdown-alert.svg';
import shipDelayedUrl from '../../assets/maritime/ship-topdown-delayed.svg';
import shipEmptyUrl from '../../assets/maritime/ship-topdown-empty.svg';
import shipBerthUrl from '../../assets/maritime/ship-topdown-berth.svg';
import logoLightUrl from '../../assets/maritime/meridian-logo-light.svg';
import logoDarkUrl from '../../assets/maritime/meridian-logo-dark.svg';
import icon40hcUrl from '../../assets/maritime/icon-40hc.svg';
import icon40rfUrl from '../../assets/maritime/icon-40rf.svg';
import icon20dgUrl from '../../assets/maritime/icon-20dg.svg';
import type { ContainerType, ThemeMode, VesselStatus } from '../../types/maritime';

const SHIP_BY_STATUS: Record<VesselStatus, string> = {
  on_time: shipOntimeUrl,
  reefer_alert: shipAlertUrl,
  delayed: shipDelayedUrl,
  empty_loading: shipEmptyUrl,
  at_berth: shipBerthUrl,
};

export const ShipMarkerAsset: React.FC<{
  status: VesselStatus;
  headingDeg: number;
  size?: number;
  selected?: boolean;
}> = ({ status, headingDeg, size = 34, selected = false }) => {
  const src = SHIP_BY_STATUS[status] ?? shipOntimeUrl;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      width={size}
      height={size}
      className="pointer-events-none select-none transition-transform duration-500 ease-out"
      style={{
        width: size,
        height: size,
        transform: `rotate(${headingDeg}deg) scale(${selected ? 1.12 : 1})`,
        filter: selected
          ? 'drop-shadow(0 0 8px rgba(56, 189, 248, 0.55))'
          : 'drop-shadow(0 2px 5px rgba(0, 0, 0, 0.55))',
      }}
    />
  );
};

export const MeridianLogoMark: React.FC<{
  theme: ThemeMode;
  size?: number;
  className?: string;
}> = ({ theme, size = 32, className = '' }) => (
  <img
    src={theme === 'dark' ? logoDarkUrl : logoLightUrl}
    alt="MERIDIAN"
    draggable={false}
    width={size}
    height={size}
    className={`shrink-0 select-none ${className}`}
    style={{ width: size, height: size }}
  />
);

export const EquipmentTypeAsset: React.FC<{
  type: ContainerType;
  size?: number;
  className?: string;
}> = ({ type, size = 22, className = '' }) => {
  const src = type === '40RF' ? icon40rfUrl : type === '20DG' ? icon20dgUrl : icon40hcUrl;
  return (
    <img
      src={src}
      alt={type}
      draggable={false}
      width={size}
      height={Math.round(size * 0.89)}
      className={`inline-block shrink-0 select-none ${className}`}
    />
  );
};
