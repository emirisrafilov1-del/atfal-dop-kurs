import React from 'react';
import { motion } from 'motion/react';
import { CourseItem } from '../data/courses';

export const HeroIllustration: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 24, scale: 0.97 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="relative w-full h-full min-h-[240px] lg:min-h-[310px] rounded-[24px] bg-[#F1F9FE] dark:bg-[#15241D] border border-[#DCEDF8] dark:border-[#263D31] overflow-hidden flex items-center justify-center p-4 sm:p-5 transition-colors duration-300"
    >
      <svg
        viewBox="0 0 560 440"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto max-w-[400px]"
        aria-hidden="true"
      >
        {/* Top-left & bottom-right soft sky-blue organic blobs */}
        <motion.path
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          d="M-10 95 C70 20, 195 30, 260 110 C325 190, 220 265, 110 250 C20 238, -30 165, -10 95 Z"
          className="fill-[#D4EEFC] dark:fill-[#1D3542]"
        />
        <motion.path
          animate={{ y: [0, 5, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          d="M320 270 C395 215, 510 230, 560 300 C600 355, 540 450, 420 445 C320 440, 265 320, 320 270 Z"
          className="fill-[#D4EEFC] dark:fill-[#1D3542]"
        />
        {/* Warm sunny yellow oval platform */}
        <ellipse cx="282" cy="368" rx="195" ry="30" fill="#FCEB8A" />

        {/* Twinkling educational star sparkles */}
        <motion.path
          animate={{ scale: [0.8, 1.15, 0.8], opacity: [0.55, 1, 0.55], rotate: [0, 15, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '115px 62px' }}
          d="M115 48 L119 58 L129 62 L119 66 L115 76 L111 66 L101 62 L111 58 Z"
          fill="#F7DB53"
        />
        <motion.path
          animate={{ scale: [0.85, 1.2, 0.85], opacity: [0.5, 1, 0.5], rotate: [0, -18, 0] }}
          transition={{ duration: 3.8, delay: 0.9, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '348px 114px' }}
          d="M348 102 L351 111 L360 114 L351 117 L348 126 L345 117 L336 114 L345 111 Z"
          fill="#7EB83C"
        />

        {/* Yellow doodle loops matching reference aesthetic */}
        <motion.path
          animate={{ pathLength: [0.82, 1, 0.82], y: [0, -3, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          d="M38 118 C64 90, 92 126, 72 145 C58 158, 48 136, 68 122 C96 104, 126 122, 134 146"
          stroke="#F7DB53"
          strokeWidth="4.5"
          strokeLinecap="round"
          fill="none"
        />
        <motion.path
          animate={{ pathLength: [0.85, 1, 0.85] }}
          transition={{ duration: 5.5, delay: 0.6, repeat: Infinity, ease: 'easeInOut' }}
          d="M425 324 C452 300, 478 332, 460 350 C448 362, 438 342, 456 328 C480 310, 508 320, 520 342"
          stroke="#F7DB53"
          strokeWidth="4.5"
          strokeLinecap="round"
          fill="none"
        />

        {/* Graduation cap top-right with smooth floating animation */}
        <motion.g
          animate={{ y: [0, -8, 0], rotate: [0, 2.5, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <g transform="translate(415, 42) rotate(8)">
            <polygon
              points="58,0 116,24 58,48 0,24"
              fill="#2E3A43"
              stroke="#1B2A22"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M24 35 L24 54 C24 62, 92 62, 92 54 L92 35"
              fill="#3B4954"
              stroke="#1B2A22"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M58 24 L98 42 L98 68"
              stroke="#F7DB53"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx="98" cy="71" r="5" fill="#F7DB53" stroke="#1B2A22" strokeWidth="1.8" />
          </g>
        </motion.g>

        {/* Three sunny yellow rays near top-right */}
        <motion.g
          animate={{ opacity: [0.6, 1, 0.6], scale: [0.95, 1.06, 0.95] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '395px 68px' }}
          stroke="#F7DB53"
          strokeWidth="5"
          strokeLinecap="round"
        >
          <line x1="395" y1="68" x2="380" y2="54" />
          <line x1="414" y1="54" x2="408" y2="36" />
          <line x1="383" y1="88" x2="364" y2="85" />
        </motion.g>

        {/* Stacked yellow & green books on bottom-left */}
        <motion.g
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        >
          <g transform="translate(26, 265)">
            <rect x="0" y="54" width="122" height="32" rx="6" fill="#7EB83C" stroke="#1B2A22" strokeWidth="2.5" />
            <rect x="14" y="61" width="98" height="18" rx="3" fill="#EEF7E3" />
            <rect x="12" y="20" width="114" height="34" rx="6" fill="#F7DB53" stroke="#1B2A22" strokeWidth="2.5" />
            <rect x="26" y="27" width="90" height="20" rx="3" fill="#FFFDF0" />
            <line x1="34" y1="37" x2="96" y2="37" stroke="#E0C342" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        </motion.g>

        {/* Clipboard with green checkmarks on bottom-right */}
        <motion.g
          animate={{ y: [0, -6, 0], rotate: [0, 1.2, 0] }}
          transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <g transform="translate(410, 210) rotate(5)">
            <rect x="0" y="14" width="96" height="122" rx="14" fill="#7EB83C" stroke="#1B2A22" strokeWidth="2.5" />
            <rect x="10" y="26" width="76" height="98" rx="8" fill="#FFFFFF" stroke="#1B2A22" strokeWidth="2" />
            <rect x="30" y="4" width="36" height="18" rx="6" fill="#5D9424" stroke="#1B2A22" strokeWidth="2.2" />
            <rect x="20" y="42" width="16" height="16" rx="4" fill="#EEF7E3" stroke="#477A18" strokeWidth="2" />
            <path d="M23 50 L27 54 L34 45" stroke="#477A18" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="44" y1="50" x2="74" y2="50" stroke="#CBEAFB" strokeWidth="4" strokeLinecap="round" />

            <rect x="20" y="68" width="16" height="16" rx="4" fill="#EEF7E3" stroke="#477A18" strokeWidth="2" />
            <path d="M23 76 L27 80 L34 71" stroke="#477A18" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="44" y1="76" x2="70" y2="76" stroke="#CBEAFB" strokeWidth="4" strokeLinecap="round" />

            <rect x="20" y="94" width="16" height="16" rx="4" fill="#EEF7E3" stroke="#477A18" strokeWidth="2" />
            <path d="M23 102 L27 106 L34 97" stroke="#477A18" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="44" y1="102" x2="72" y2="102" stroke="#FCEB8A" strokeWidth="4" strokeLinecap="round" />
          </g>
        </motion.g>

        {/* Center-left Classic Atfal Green Pencil (no face/creature features) */}
        <motion.g
          animate={{ y: [0, -6, 0], rotate: [0, -1.5, 0] }}
          transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <g transform="translate(178, 128) rotate(-10)">
            <path
              d="M12 14 C12 0, 68 0, 68 14 L68 34 L12 34 Z"
              fill="#F08C2B"
              stroke="#1B2A22"
              strokeWidth="2.8"
            />
            <rect x="12" y="34" width="56" height="16" fill="#F8E558" stroke="#1B2A22" strokeWidth="2.8" />
            <rect x="12" y="50" width="56" height="128" rx="4" fill="#7EB83C" stroke="#1B2A22" strokeWidth="2.8" />
            <line x1="30" y1="52" x2="30" y2="176" stroke="#6CA82E" strokeWidth="2.5" />
            <line x1="50" y1="52" x2="50" y2="176" stroke="#6CA82E" strokeWidth="2.5" />
            <polygon
              points="12,178 68,178 40,218"
              fill="#EED492"
              stroke="#1B2A22"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <polygon points="30,204 50,204 40,218" fill="#1B2A22" />
          </g>
        </motion.g>

        {/* Center-right Clean Atfal Computer Mouse (no face/creature features) */}
        <motion.g
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 4.0, delay: 0.45, repeat: Infinity, ease: 'easeInOut' }}
        >
          <g transform="translate(310, 198)">
            <path d="M44 0 C44 -28, 84 -28, 90 -8" stroke="#2E3A43" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <rect x="8" y="0" width="72" height="114" rx="36" fill="#FFFFFF" stroke="#1B2A22" strokeWidth="2.8" />
            <path d="M8 36 C8 16, 24 0, 44 0 L44 48 L8 48 Z" fill="#F8E558" stroke="#1B2A22" strokeWidth="2.5" />
            <path d="M44 0 C64 0, 80 16, 80 36 L80 48 L44 48 Z" fill="#7EC8F2" stroke="#1B2A22" strokeWidth="2.5" />
            <rect x="38" y="15" width="12" height="24" rx="6" fill="#2E3A43" stroke="#1B2A22" strokeWidth="2" />
            <path d="M28 74 L60 74" stroke="#CBEAFB" strokeWidth="5" strokeLinecap="round" />
            <path d="M34 88 L54 88" stroke="#EEF7E3" strokeWidth="5" strokeLinecap="round" />
          </g>
        </motion.g>

        {/* Silver Laptop in front */}
        <g transform="translate(198, 256)">
          <polygon points="0,84 148,84 168,104 -18,104" fill="#9AA9B5" stroke="#1B2A22" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="10,0 162,0 148,84 0,84" fill="#C7D4DF" stroke="#1B2A22" strokeWidth="2.5" strokeLinejoin="round" />
          <motion.circle
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '81px 42px' }}
            cx="81"
            cy="42"
            r="14"
            fill="#7EB83C"
            stroke="#1B2A22"
            strokeWidth="2"
          />
          <path d="M76 42 L80 46 L87 37" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    </motion.div>
  );
};

export const CourseIllustration: React.FC<{
  type: CourseItem['illustrationType'];
  compact?: boolean;
}> = ({ type, compact = false }) => {
  const sizeClass = compact ? 'w-16 h-11' : 'w-20 h-14';
  switch (type) {
    case 'ai':
      return (
        <svg viewBox="0 0 120 76" fill="none" className={`${sizeClass} shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-2`} aria-hidden="true">
          <rect x="16" y="10" width="88" height="52" rx="10" fill="#FFFFFF" stroke="#1B2A22" strokeWidth="2.2" />
          <rect x="24" y="18" width="72" height="36" rx="6" fill="#D4EEFC" />
          <rect x="38" y="62" width="44" height="6" rx="3" fill="#7EB83C" stroke="#1B2A22" strokeWidth="1.8" />
          <path
            d="M44 24 L47 33 L56 36 L47 39 L44 48 L41 39 L32 36 L41 33 Z"
            fill="#F8E558"
            stroke="#1B2A22"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M62 30 L84 30 M62 38 L78 38 M62 46 L82 46" stroke="#477A18" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M98 8 L108 4 M102 18 L112 18" stroke="#F7DB53" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'english':
      return (
        <svg viewBox="0 0 120 76" fill="none" className={`${sizeClass} shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-2`} aria-hidden="true">
          <rect x="12" y="20" width="38" height="38" rx="9" fill="#F8E558" stroke="#1B2A22" strokeWidth="2.2" />
          <text x="31" y="47" textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="22" fill="#1B2A22">A</text>
          <rect x="44" y="10" width="38" height="38" rx="9" fill="#7EB83C" stroke="#1B2A22" strokeWidth="2.2" />
          <text x="63" y="37" textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="22" fill="#FFFFFF">B</text>
          <rect x="74" y="26" width="36" height="36" rx="9" fill="#CBEAFB" stroke="#1B2A22" strokeWidth="2.2" />
          <text x="92" y="51" textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="20" fill="#1B2A22">C</text>
        </svg>
      );
    case 'school':
      return (
        <svg viewBox="0 0 120 76" fill="none" className={`${sizeClass} shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-2`} aria-hidden="true">
          <rect x="18" y="40" width="76" height="22" rx="5" fill="#7EB83C" stroke="#1B2A22" strokeWidth="2.2" />
          <rect x="26" y="45" width="60" height="12" rx="2" fill="#EEF7E3" />
          <rect x="24" y="18" width="70" height="22" rx="5" fill="#F8E558" stroke="#1B2A22" strokeWidth="2.2" />
          <rect x="32" y="23" width="54" height="12" rx="2" fill="#FFFFFF" />
          <g transform="translate(88, 14) rotate(22)">
            <rect x="0" y="6" width="10" height="34" rx="2" fill="#F08C2B" stroke="#1B2A22" strokeWidth="1.8" />
            <polygon points="0,40 10,40 5,49" fill="#EED492" stroke="#1B2A22" strokeWidth="1.8" />
          </g>
        </svg>
      );
    case 'arabic':
      return (
        <svg viewBox="0 0 120 76" fill="none" className={`${sizeClass} shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-2`} aria-hidden="true">
          <rect x="18" y="14" width="84" height="50" rx="10" fill="#FFFFFF" stroke="#1B2A22" strokeWidth="2.2" />
          <path d="M60 14 L60 64" stroke="#1B2A22" strokeWidth="2" />
          <path d="M28 28 Q39 22 50 28 M28 40 Q39 34 50 40 M70 28 Q81 22 92 28" stroke="#7EB83C" strokeWidth="3" strokeLinecap="round" fill="none" />
          <circle cx="81" cy="44" r="9" fill="#F8E558" stroke="#1B2A22" strokeWidth="1.8" />
        </svg>
      );
    case 'hifz':
      return (
        <svg viewBox="0 0 120 76" fill="none" className={`${sizeClass} shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-2`} aria-hidden="true">
          <path d="M26 54 L60 36 L94 54" stroke="#1B2A22" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M18 22 L60 32 L102 22 L96 48 L60 54 L24 48 Z" fill="#FFFFFF" stroke="#1B2A22" strokeWidth="2.2" strokeLinejoin="round" />
          <line x1="60" y1="32" x2="60" y2="54" stroke="#1B2A22" strokeWidth="2" />
          <path d="M30 31 L50 35 M32 39 L50 42 M70 35 L90 31 M70 42 L88 39" stroke="#7EB83C" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="60" cy="14" r="7" fill="#F8E558" stroke="#1B2A22" strokeWidth="1.8" />
        </svg>
      );
    case 'sisters':
      return (
        <svg viewBox="0 0 120 76" fill="none" className={`${sizeClass} shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-2`} aria-hidden="true">
          <path d="M22 46 C22 20, 98 20, 98 46" fill="#D4EEFC" />
          <path d="M24 24 L60 34 L96 24 L90 50 L60 56 L30 50 Z" fill="#FFFFFF" stroke="#1B2A22" strokeWidth="2.2" strokeLinejoin="round" />
          <line x1="60" y1="34" x2="60" y2="56" stroke="#1B2A22" strokeWidth="2" />
          <path d="M34 34 L50 38 M70 38 L86 34" stroke="#7EB83C" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M44 16 C44 10, 56 10, 60 16 C64 10, 76 10, 76 16 C76 22, 60 29, 60 29 C60 29, 44 22, 44 16 Z" fill="#F8E558" stroke="#1B2A22" strokeWidth="1.8" />
        </svg>
      );
    case 'quran':
    default:
      return (
        <svg viewBox="0 0 120 76" fill="none" className={`${sizeClass} shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-2`} aria-hidden="true">
          <rect x="20" y="14" width="80" height="48" rx="10" fill="#EEF7E3" stroke="#1B2A22" strokeWidth="2.2" />
          <path d="M20 26 C38 18, 52 18, 60 24 C68 18, 82 18, 100 26" stroke="#7EB83C" strokeWidth="3" fill="none" />
          <path d="M60 24 L60 62" stroke="#1B2A22" strokeWidth="2" />
          <circle cx="40" cy="40" r="7" fill="#F8E558" stroke="#1B2A22" strokeWidth="1.8" />
          <path d="M70 36 L88 36 M70 45 L84 45" stroke="#477A18" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
  }
};
