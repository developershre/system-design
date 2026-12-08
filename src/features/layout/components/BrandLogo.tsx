import { cn } from 'cn'

interface BrandLogoProps {
  className?: string
}

export function BrandLogo({ className }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <g
        className="stroke-[#102C57] dark:stroke-sky-200"
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 53.9 68.13 L 63.65 62.5 L 63.65 37.5 L 42 25 L 20.35 37.5 L 20.35 62.5 L 42 75 L 46.1 72.63" />
        <line x1="13.4" y1="66.5" x2="42.8" y2="49.5" />
      </g>
      <g className="fill-[#102C57] dark:fill-sky-200">
        <circle cx="13.4" cy="66.5" r="5" />
        <circle cx="42.8" cy="49.5" r="5" />
      </g>
      <g
        className="stroke-[#14969F] dark:stroke-teal-400"
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 53.9 27.37 L 58 25 L 79.65 37.5 L 79.65 62.5 L 58 75 L 36.35 62.5 L 36.35 37.5 L 46.1 31.87" />
        <line x1="86.6" y1="33.5" x2="57.2" y2="50.5" />
      </g>
      <g className="fill-[#14969F] dark:fill-teal-400">
        <circle cx="86.6" cy="33.5" r="5" />
        <circle cx="57.2" cy="50.5" r="5" />
      </g>
    </svg>
  )
}
