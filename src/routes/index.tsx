import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

import "@/styles/flowance.css";
import "@/styles/redesign.css";
import "@/styles/motion.css";
import "@/styles/intro.css";
import { bootFlowance } from "@/lib/flowance-runtime";
import "@/lib/sound";
import { registerFlowanceUI } from "@/lib/flowance-ui";
import { LoadScreen } from "@/components/flowance/LoadScreen";
import { Tour } from "@/components/flowance/Tour";
import { Capture } from "@/components/flowance/Capture";
import { Welcome } from "@/components/flowance/Welcome";
import { Intro } from "@/components/flowance/Intro";
import { Report } from "@/components/flowance/Report";
import { Settings } from "@/components/flowance/Settings";
import { Header } from "@/components/flowance/Header";
import { Customize } from "@/components/flowance/Customize";
import { BottomNav } from "@/components/flowance/BottomNav";
import { HomeBlocks, VideoTip } from "@/components/flowance/HomeBlocks";
import { DailyArea } from "@/components/flowance/DailyArea";
import { SectionSheet } from "@/components/flowance/SectionSheet";

import { QuickAdd } from "@/components/flowance/QuickAdd";
import { Toasts } from "@/components/flowance/Toasts";
import { ScanOverlay } from "@/components/flowance/ScanOverlay";
import { HistoryOverlay } from "@/components/flowance/HistoryOverlay";
import { HistoryView } from "@/components/flowance/HistoryView";
import { YearView } from "@/components/flowance/YearView";
import { SearchOverlay } from "@/components/flowance/SearchOverlay";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "تحويشتي — خليك عارف فلوسك وين بتروح" },
      {
        name: "description",
        content: "فلونس: سجّل مصاريفك بصوتك، واعرف قديش باقي من راتبك.",
      },
      { property: "og:title", content: "تحويشتي — خليك عارف فلوسك وين بتروح" },
      {
        property: "og:description",
        content: "فلونس: سجّل مصاريفك بصوتك، واعرف قديش باقي من راتبك.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap",
      },
    ],
  }),
  component: FlowancePage,
});

function FlowancePage() {
  useEffect(() => {
    registerFlowanceUI();
    void bootFlowance();
  }, []);

  return (
    <>
      <LoadScreen />

      <div className="app">
        <div className="scroll-body">
          <div className="app-hero">
            <Header />
            <VideoTip />
          </div>
          <HomeBlocks />
          <DailyArea />
        </div>
        <BottomNav />
      </div>

      <QuickAdd />
      <SectionSheet />
      <Toasts />
      <ScanOverlay />
      <HistoryOverlay />
      <HistoryView />
      <YearView />
      <SearchOverlay />
      <Report />
      <Settings />
      <Customize />
      <Capture />
      <Tour />
      <Welcome />
      <Intro />
    </>
  );
}
