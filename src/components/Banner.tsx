interface BannerProps {
  text: string;
}

export default function Banner({ text }: BannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-[#e8cd7a] bg-[#fff1c7] p-3 text-[14px] leading-5 text-[#4d3b00]"
    >
      {text}
    </div>
  );
}
