import React from 'react';

interface AtfalLogoProps {
  className?: string;
}

export const AtfalLogo: React.FC<AtfalLogoProps> = ({ className = 'h-11 w-auto' }) => {
  return (
    <svg
      viewBox="0 0 264 92"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`text-[#242A20] dark:text-[#ECF4EE] transition-colors duration-200 ${className}`}
      role="img"
      aria-label="ATFAL school"
    >
      {/* Yellow paper sheet under the pencil-A */}
      <polygon
        points="4,77 48,77 61,62 17,62"
        fill="#F8E558"
        stroke="#242A20"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Green drawn line on paper */}
      <path
        d="M15 71 C21 68, 25 73, 33 68"
        stroke="#6CA82E"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Pencil-shaped letter A */}
      {/* Right leg and crossbar of A */}
      <path
        d="M46 25 L66 64 L54 64 L49 53 L39 53 L43 43 L45 43 L40 31 Z"
        fill="#7EB83C"
        stroke="#242A20"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Pencil body forming left leg of A (rotated ~21 deg) */}
      <g transform="translate(39, 38) rotate(21)">
        {/* Orange eraser */}
        <path
          d="M-6.5 -24 C-6.5 -27.5, 6.5 -27.5, 6.5 -24 L6.5 -18 L-6.5 -18 Z"
          fill="#F08C2B"
          stroke="#242A20"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        {/* Yellow band */}
        <rect
          x="-6.5"
          y="-18"
          width="13"
          height="5.5"
          fill="#F8E558"
          stroke="#242A20"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        {/* Green shaft */}
        <rect
          x="-6.5"
          y="-12.5"
          width="13"
          height="32"
          fill="#7EB83C"
          stroke="#242A20"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        {/* Wood tip */}
        <polygon
          points="-6.5,19.5 6.5,19.5 0,30.5"
          fill="#EED492"
          stroke="#242A20"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        {/* Graphite tip */}
        <polygon
          points="-2.3,26.5 2.3,26.5 0,30.5"
          fill="#242A20"
        />
      </g>

      {/* Letters T F A L in rounded bold green with dark outline */}
      <text
        x="71"
        y="61"
        fontFamily="'Nunito', 'Arial Rounded MT Bold', sans-serif"
        fontWeight="900"
        fontSize="50"
        letterSpacing="1.5"
        fill="#7EB83C"
        stroke="#242A20"
        strokeWidth="4"
        paintOrder="stroke fill"
        strokeLinejoin="round"
      >
        TFAL
      </text>

      {/* Lowercase word "school" */}
      <text
        x="119"
        y="83"
        fontFamily="'Nunito', 'Manrope', sans-serif"
        fontWeight="500"
        fontSize="22"
        letterSpacing="0.8"
        fill="currentColor"
      >
        school
      </text>

      {/* Curved wire from 'l' to computer mouse */}
      <path
        d="M189.5 79 C190 86, 196 86, 199 81 C201 77, 205 76, 210 77"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        fill="none"
      />

      {/* Horizontal cute computer mouse (green buttons + yellow body) */}
      <g transform="translate(210, 67)">
        {/* Full mouse outline base (yellow right side) */}
        <rect
          x="0"
          y="0"
          width="40"
          height="21"
          rx="10.5"
          fill="#F8E558"
          stroke="#242A20"
          strokeWidth="1.9"
        />
        {/* Left green button half */}
        <path
          d="M21 0 L10.5 0 C4.7 0, 0 4.7, 0 10.5 C0 16.3, 4.7 21, 10.5 21 L21 21 Z"
          fill="#7EB83C"
          stroke="#242A20"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {/* Horizontal split between left/right mouse buttons */}
        <line
          x1="0"
          y1="10.5"
          x2="21"
          y2="10.5"
          stroke="#242A20"
          strokeWidth="1.8"
        />
      </g>
    </svg>
  );
};
