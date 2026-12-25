import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

import "@/styles/flowance.css";
import "@/styles/redesign.css";
import { bootFlowance, h } from "@/lib/flowance-runtime";
import { registerFlowanceUI } from "@/lib/flowance-ui";
import { LoadScreen } from "@/components/flowance/LoadScreen";
import { Tour } from "@/components/flowance/Tour";
import { Capture } from "@/components/flowance/Capture";
import { Report } from "@/components/flowance/Report";
import { Header } from "@/components/flowance/Header";
import { HeroCard } from "@/components/flowance/HeroCard";
import { MonthBar } from "@/components/flowance/MonthBar";
import { StatsGrid } from "@/components/flowance/StatsGrid";
import { BudgetCard } from "@/components/flowance/BudgetCard";
import { InsightsCard } from "@/components/flowance/InsightsCard";
import { BottomNav } from "@/components/flowance/BottomNav";
import { QuickActions } from "@/components/flowance/QuickActions";
import { DailyArea } from "@/components/flowance/DailyArea";
import { TodayCard } from "@/components/flowance/TodayCard";

import { GroupTabsBar } from "@/components/flowance/GroupTabsBar";
import { ListViewArea } from "@/components/flowance/ListViewArea";
import { Panels } from "@/components/flowance/Panels";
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
              <TodayCard />
              <StickyBar />
            </div>
          </div>
          <QuickActions />
          {/* filled by renderRecent() */}
          <button
            type="button"
            className="recent"
            id="recent"
            hidden
            onClick={h(`setMode('daily')`)}
          />
          <HeroCard />
          <MonthBar />
          {/* <StatsGrid /> hidden for now */}
          <div className="control-stack">
            <div className="sec-head">
              <h2 className="sec-title">مجموعاتي</h2>
              <div className="tools-row" id="toolsRow">
                <div className="tools-right" id="toolsRight"></div>
                <div className="group-tabs-actions" id="groupTabsActions"></div>
              </div>
            </div>
            <GroupTabsBar />
          </div>
          <ListViewArea />
          <Panels />
          <DailyArea />
          <InsightsCard />
        </div>
        <BottomNav />
      </div>

      <QuickAdd />
      <Toasts />
      <ScanOverlay />
      <HistoryOverlay />
      <HistoryView />
      <YearView />
      <SearchOverlay />
      <Report />
      <Capture />
      <Tour />
    </>
  );
}
