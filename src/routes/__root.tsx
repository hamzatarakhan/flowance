import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">الصفحة مش موجودة</h2>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            ارجع للرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          صار خطأ والصفحة ما فتحت
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          بياناتك محفوظة على جهازك. جرّب كمان مرة.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            جرّب كمان مرة
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            الرئيسية
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover",
      },
      // "Add to Home Screen" then opens without the browser bars
      { name: "theme-color", content: "#1a2b60" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Flowance" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: `${import.meta.env.BASE_URL}icon-192.png`, type: "image/png" },
      { rel: "apple-touch-icon", href: `${import.meta.env.BASE_URL}icon-180.png` },
      { rel: "manifest", href: `${import.meta.env.BASE_URL}manifest.webmanifest` },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        {/* the theme before the first paint: the splash and the status bar take its colour */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.dataset.theme=localStorage.getItem('ftheme_ar')||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.dataset.look=localStorage.getItem('flook')||'glass';document.documentElement.dataset.dark=localStorage.getItem('fdark')||'mid';document.documentElement.dataset.light=localStorage.getItem('flight')||'white';var d=document.documentElement,g=function(k){return localStorage.getItem('f'+k)};if(g('sky')==='grid'){localStorage.setItem('fsky','glow');localStorage.setItem('fpattern','grid')}for(var k of ['sky','skyk','pattern','edge','edgec','navstyle','card','cardlayout','cardoff','navtext'])if(g(k))d.dataset[k]=g(k);if(g('skyk'))d.style.setProperty('--sky-k',g('skyk'));for(var p of [['accent','--pick'],['cardc','--card-custom'],['skyc','--sky-custom']]){var v=g(p[0]);if(!v||v==='blue'||v==='app')continue;if(v[0]==='#'){d.dataset[p[0]]='custom';d.style.setProperty(p[1],v)}else d.dataset[p[0]]=v}var r=+g('radius');if(r){d.style.setProperty('--r',r);d.style.setProperty('--pill',r<1?Math.round(r*22)+'px':'999px')}",
          }}
        />
        {/* a splash that never leaves gets a way out, and says what it was waiting for */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "var fe='';addEventListener('error',function(e){fe=e.message||fe});addEventListener('unhandledrejection',function(e){fe=String(e.reason&&e.reason.message||e.reason)});setTimeout(function(){if(!document.getElementById('loadScreen'))return;var d=document.createElement('div');d.style.cssText='position:fixed;left:20px;right:20px;bottom:48px;z-index:10001;text-align:center;font:500 14px system-ui;color:#8a94a8';d.innerHTML='<p>التطبيق معلّق. بياناتك محفوظة، لا تحذف الأيقونة.</p><button style=\"height:46px;padding:0 28px;border:0;border-radius:99px;background:#3f6fd8;color:#fff;font:700 15px system-ui\">أعد المحاولة</button><p dir=\"ltr\"></p>';d.querySelector('button').onclick=function(){location.reload()};d.lastChild.textContent=(typeof boot==='function'?'data':'files')+' '+fe;document.body.appendChild(d);var t=setInterval(function(){if(!document.getElementById('loadScreen')){d.remove();clearInterval(t)}},500)},12000)",
          }}
        />
        {/* local preview only: a wide window shows the app inside a phone, at real phone width */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "if(top===self&&innerWidth>=600&&/^(localhost|127[.]0[.]0[.]1)$/.test(location.hostname))location.replace('/frame.html'+location.search)",
          }}
        />
        <HeadContent />
      </head>
      <body>
        {/* keeps iOS 26 from frosting the header; see .status-strip */}
        <div className="status-strip" aria-hidden="true" />
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
