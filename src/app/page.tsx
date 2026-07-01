"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { useUrlSync } from "@/lib/urlSync";
import Topbar from "@/components/Topbar";
import LeftSidebar from "@/components/LeftSidebar";
import RightPanel from "@/components/RightPanel";
import HoverHUD from "@/components/HoverHUD";

const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-[var(--text-dim)]">
      Loading map…
    </div>
  ),
});

export default function Home() {
  const init = useStore((s) => s.init);
  const ready = useStore((s) => s.ready);
  const error = useStore((s) => s.error);

  useUrlSync();

  useEffect(() => {
    void init();
  }, [init]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <Topbar />
      <div className="flex min-h-0 flex-1">
        <LeftSidebar />
        <main className="relative min-w-0 flex-1">
          {error ? (
            <div className="flex h-full items-center justify-center p-8 text-center text-[var(--danger)]">
              Failed to load data: {error}
            </div>
          ) : ready ? (
            <>
              <MapView />
              <HoverHUD />
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-[var(--text-dim)]">
              Loading data…
            </div>
          )}
        </main>
        <RightPanel />
      </div>
    </div>
  );
}
