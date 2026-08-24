type BrandMarkProps = {
  className?: string;
};

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 96 96"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M24 38.5h48a8 8 0 0 1 8 8V76a8 8 0 0 1-8 8H24a8 8 0 0 1-8-8V46.5a8 8 0 0 1 8-8Z"
        fill="#F6AFC0"
        stroke="#75485E"
        strokeWidth="3"
      />
      <path d="M48 39v45" stroke="#FFF8F2" strokeWidth="6" />
      <path d="M16 55h64" stroke="#FFF8F2" strokeWidth="6" />
      <path
        d="M48 37.5c-11.8 0-21-4.1-21-11 0-4.8 3.7-8.5 8.6-8.5 7.2 0 12.4 9.1 12.4 19.5Z"
        fill="#C9B5F4"
        stroke="#75485E"
        strokeLinejoin="round"
        strokeWidth="3"
      />
      <path
        d="M48 37.5c11.8 0 21-4.1 21-11 0-4.8-3.7-8.5-8.6-8.5C53.2 18 48 27.1 48 37.5Z"
        fill="#FAD486"
        stroke="#75485E"
        strokeLinejoin="round"
        strokeWidth="3"
      />
      <path
        d="M48 60.7c-4.8-7.2-15-2.4-10.7 5.2C39.7 70.2 48 75 48 75s8.3-4.8 10.7-9.1C63 58.3 52.8 53.5 48 60.7Z"
        fill="#FFF8F2"
      />
      <path d="m12 22 1.8 4.2L18 28l-4.2 1.8L12 34l-1.8-4.2L6 28l4.2-1.8L12 22Z" fill="#F6AFC0" />
      <path d="m82 10 1.5 3.5L87 15l-3.5 1.5L82 20l-1.5-3.5L77 15l3.5-1.5L82 10Z" fill="#FAD486" />
      <circle cx="84" cy="37" r="3" fill="#C9B5F4" />
    </svg>
  );
}
