import { ScanLine } from "lucide-react";
import { GridBackground } from "@/components/grid-background";
import { SlipWorkspace } from "@/components/slip/slip-workspace";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-zinc-50 p-4 text-zinc-900 transition-colors duration-200 motion-reduce:transition-none dark:bg-zinc-950 dark:text-zinc-100">
      <GridBackground />

      <div className="relative z-10 w-full max-w-2xl rounded-xl border border-zinc-300 bg-white shadow-sm transition-colors duration-200 motion-reduce:transition-none dark:border-zinc-800 dark:bg-zinc-900">
        <div className="space-y-6 p-6">
          <header className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <ScanLine className="size-5 shrink-0" aria-hidden="true" />
              <h1
                className="text-base font-semibold tracking-tight whitespace-nowrap uppercase sm:text-lg"
                lang="en"
              >
                Payment OCR
              </h1>
              <span className="hidden shrink-0 rounded-full border border-zinc-300 px-2 py-0.5 text-xs whitespace-nowrap text-zinc-500 min-[360px]:inline-flex dark:border-zinc-700 dark:text-zinc-400">
                อ่านสลิป
              </span>
            </div>
            <ThemeToggle />
          </header>

          <SlipWorkspace />

          <footer>
            <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
              <span lang="en">netpramad &copy; 2026 All rights reserved</span>
            </p>
          </footer>
        </div>
      </div>
    </main>
  );
}
