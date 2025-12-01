import type { SVGProps } from 'react';

export function NexusFlowLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12.5 2.5h-8l-2 2v15l2 2h15l2-2v-8" />
      <path d="M21.5 2.5v8h-8" />
      <path d="m13.5 10.5 8-8" />
      <path d="m8 16 2-2 2 2" />
    </svg>
  );
}
