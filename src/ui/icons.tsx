import type { ReactNode } from 'react';

function Svg({ size = 22, sw = 2.2, children }: { size?: number; sw?: number; children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const IconChart = () => (
  <Svg><path d="M3 20h18" /><path d="M6 16V10" /><path d="M11 16V5" /><path d="M16 16v-4" /></Svg>
);
export const IconCalc = () => (
  <Svg><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8" /><path d="M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" /></Svg>
);
export const IconPlus = () => <Svg sw={2.6}><path d="M12 5v14M5 12h14" /></Svg>;
export const IconRefresh = () => <Svg size={20}><path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 4v5h-5" /></Svg>;
export const IconGear = () => (
  <Svg size={20} sw={2}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </Svg>
);
export const IconBack = () => <Svg><path d="M15 18l-6-6 6-6" /></Svg>;
export const IconLeft = () => <Svg size={20}><path d="M15 18l-6-6 6-6" /></Svg>;
export const IconRight = () => <Svg size={20}><path d="M9 18l6-6-6-6" /></Svg>;
export const IconCheck = () => <Svg size={20} sw={2.4}><path d="M20 6L9 17l-5-5" /></Svg>;
export const IconCopy = () => <Svg size={20} sw={2}><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></Svg>;
export const IconDel = () => (
  <Svg size={24} sw={2}><path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z" /><path d="M17 9l-6 6M11 9l6 6" /></Svg>
);
export const IconCloudOff = () => (
  <Svg size={16} sw={2}><path d="M3 3l18 18" /><path d="M8 7.5A6 6 0 0 1 17.7 10H18a4 4 0 0 1 2.5 7.1M16 19H7a5 5 0 0 1-1.5-9.8" /></Svg>
);
export const IconCloud = () => <Svg size={16} sw={2}><path d="M18 10h-.3A6 6 0 1 0 7 17h11a4 4 0 0 0 0-8z" /></Svg>;
export const IconPeople = () => (
  <Svg><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5" /><circle cx="17" cy="9" r="2.5" /><path d="M17.5 14.5c2.2.3 3.6 2 4 4.5" /></Svg>
);
export const IconCal = () => <Svg><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></Svg>;
export const IconBell = () => (
  <Svg size={18} sw={2}><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></Svg>
);
export const IconBellOff = () => (
  <Svg size={18} sw={2}><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /><path d="M3 3l18 18" /></Svg>
);
export const IconWarn = () => (
  <Svg size={18} sw={2}><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /></Svg>
);
export const IconDown = () => <Svg size={18} sw={2.2}><path d="M6 9l6 6 6-6" /></Svg>;
export const IconCoins = () => (
  <Svg><circle cx="9" cy="9" r="6" /><path d="M15.5 9.3a6 6 0 1 1-6.2 8.2" /><path d="M9 6.5v5" /></Svg>
);
export const IconBulb = () => (
  <Svg><path d="M9 18h6" /><path d="M10 22h4" /><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z" /></Svg>
);
export const IconX = () => <Svg size={18} sw={2.4}><path d="M18 6L6 18M6 6l12 12" /></Svg>;
export const IconArrow = () => <Svg size={20} sw={2}><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></Svg>;
