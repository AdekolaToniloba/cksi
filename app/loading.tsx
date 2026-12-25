import { Umbrella } from "lucide-react";

// Server component animated with CSS (keyframes in tailwind.config.ts), so the
// loader needs no client JavaScript and appears in its first frame. The
// motion-safe variants leave it still for people who prefer reduced motion.
export default function Loading() {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#FAF8F5]">
      <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-red-100/50 mb-6 shadow-sm border border-red-100 motion-safe:animate-loading-bob">
        <Umbrella className="h-10 w-10 text-cksi-brand-red" fill="currentColor" strokeWidth={1} />

        {/* Shadow */}
        <div className="absolute -bottom-8 h-1.5 w-12 rounded-[50%] bg-black/10 opacity-30 motion-safe:animate-loading-shadow" />
      </div>

      <h2 className="font-serif text-xl font-bold text-[#151C27] tracking-tight mb-2 motion-safe:animate-loading-fade motion-safe:[animation-delay:200ms]">
        CKSI
      </h2>
      <p className="font-sans text-sm text-gray-500 motion-safe:animate-loading-fade motion-safe:[animation-delay:400ms]">
        Loading...
      </p>
    </div>
  );
}
