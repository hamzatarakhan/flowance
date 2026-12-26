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
import { BudgetCard } from "@/components/flowance/BudgetCard";
import { Nudge } from "@/components/flowance/Nudge";
import { BottomNav } from "@/components/flowance/BottomNav";
import { QuickActions, VideoTip } from "@/components/flowance/QuickActions";
import { DailyArea } from "@/components/flowance/DailyArea";
import { SectionSheet } from "@/components/flowance/SectionSheet";

import { ListViewArea } from "@/components/flowance/ListViewArea";
import { QuickAdd } from "@/components/flowance/QuickAdd";
import { StickyBar } from "@/components/flowance/StickyBar";
import { Toasts } from "@/components/flowance/Toasts";
import { ScanOverlay } from "@/components/flowance/ScanOverlay";
import { HistoryOverlay } from "@/components/flowance/HistoryOverlay";
import { HistoryView } from "@/components/flowance/HistoryView";
import { YearView } from "@/components/flowance/YearView";
import { SearchOverlay } from "@/components/flowance/SearchOverlay";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Flowance — أموالك، بوضوح" },
      {
        name: "description",
        content: "تطبيق فلونس لإدارة المصاريف الشهرية، تتبّع المدفوعات ومراقبة الميزانية بوضوح.",
      },
      { property: "og:title", content: "Flowance — أموالك، بوضوح" },
      {
        property: "og:description",
        content: "تطبيق فلونس لإدارة المصاريف الشهرية، تتبّع المدفوعات ومراقبة الميزانية بوضوح.",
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
            <div className="summary-card">
              <BudgetCard />
              <StickyBar />
            </div>
            <Nudge />
            <VideoTip />
          </div>
          <div className="record">
            <h2 className="sec-title">سجّل مصروفك</h2>
            <p>احكيه، صوّره، أو الصق رسالته</p>
            <QuickActions />
          </div>
          <ListViewArea />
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
      <Capture />
      <Tour />
      <Welcome />
      <Intro />
    </>
  );
}
