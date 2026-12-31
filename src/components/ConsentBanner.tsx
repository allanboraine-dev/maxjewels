"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { readConsent, writeConsent } from "@/lib/analytics";
import type { ConsentChoice } from "@/lib/types";

const GA4_ID = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID;
const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const TIKTOK_PIXEL_ID = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID;

export function ConsentBanner() {
  const [mounted, setMounted] = useState(false);
  const [consent, setConsent] = useState<ConsentChoice>(null);

  useEffect(() => {
    setMounted(true);
    setConsent(readConsent());
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<ConsentChoice>).detail;
      setConsent(detail);
    };
    window.addEventListener("mj:consent-changed", handler);
    return () => window.removeEventListener("mj:consent-changed", handler);
  }, []);

  const handleChoice = (choice: "accepted" | "rejected") => {
    writeConsent(choice);
    setConsent(choice);
  };

  return (
    <>
      {consent === "accepted" && GA4_ID ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_ID)}`}
            strategy="afterInteractive"
          />
          <Script id="mj-ga4-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', '${GA4_ID}', { anonymize_ip: true });`}
          </Script>
        </>
      ) : null}

      {consent === "accepted" && META_PIXEL_ID ? (
        <Script id="mj-meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${META_PIXEL_ID}');
fbq('track', 'PageView');`}
        </Script>
      ) : null}

      {consent === "accepted" && TIKTOK_PIXEL_ID ? (
        <Script id="mj-tiktok-pixel" strategy="afterInteractive">
          {`!function (w, d, t) {
w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];
ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];
ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};
for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);
ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";
ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=i;ttq._t=ttq._t||{};ttq._t[e]=+new Date;
var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=i+"?sdkid="+e+"&lib="+t;
var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};
ttq.load('${TIKTOK_PIXEL_ID}');ttq.page();
}(window, document, 'ttq');`}
        </Script>
      ) : null}

      {mounted && consent === null ? (
        <div
          role="dialog"
          aria-label="Privacy and cookie consent"
          className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-2xl border border-white/10 bg-[#13161D]/95 p-5 shadow-2xl backdrop-blur-md"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" />
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
                  POPIA Privacy Notice
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
                  We use essential storage for your shopping bag. Analytics tags
                  (GA4, Meta, TikTok) only activate with your explicit consent.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => handleChoice("rejected")}
                className="btn-outline px-4 py-2 text-xs uppercase tracking-[0.14em]"
              >
                Decline
              </button>
              <button
                type="button"
                onClick={() => handleChoice("accepted")}
                className="btn-gold px-4 py-2 text-xs font-medium uppercase tracking-[0.14em]"
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
