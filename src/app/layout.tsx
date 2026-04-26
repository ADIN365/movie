import type { Metadata } from "next";
import Script from "next/script";

import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://kdb.kr"),
  title: {
    default: "kdb — 한국 영화·드라마·예능·애니 데이터베이스",
    template: "%s | kdb",
  },
  description:
    "한국에서 볼 수 있는 영화·드라마·예능·애니메이션의 출연진, 평점, OTT 정보, 트레일러를 한 곳에서.",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "kdb",
  },
};

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        {GA_ID ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}',{anonymize_ip:true});`}
            </Script>
          </>
        ) : null}
      </head>
      <body className="min-h-full flex flex-col bg-[var(--surface)] text-[var(--foreground)]">
        <Header />
        <main className="flex-1 w-full">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
