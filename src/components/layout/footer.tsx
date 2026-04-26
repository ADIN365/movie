import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-white">
      <div className="mx-auto w-full max-w-[1280px] px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-3 flex items-center gap-1.5">
              <span className="rounded-md bg-[#f5c518] px-2 py-0.5 text-sm font-extrabold text-black">
                kdb
              </span>
            </div>
            <p className="text-sm leading-6 text-[var(--muted-foreground)]">
              한국에서 볼 수 있는 영화·드라마·예능·애니메이션 데이터베이스.
              출연진, 평점, OTT, 트레일러를 한 곳에서 확인하세요.
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold text-[var(--foreground)]">탐색</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/movies" className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]">영화</Link></li>
              <li><Link href="/dramas" className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]">드라마</Link></li>
              <li><Link href="/variety" className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]">예능</Link></li>
              <li><Link href="/anime" className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]">애니</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold text-[var(--foreground)]">정책</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/privacy" className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]">개인정보처리방침</Link></li>
              <li><Link href="/terms" className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]">이용약관</Link></li>
              <li><Link href="/copyright" className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]">저작권 안내</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold text-[var(--foreground)]">데이터 제공</h3>
            <a
              href="https://www.themoviedb.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2"
              aria-label="TMDB"
            >
              <TmdbLogo />
            </a>
            <p className="mt-3 text-xs leading-5 text-[var(--muted-foreground)]">
              이 서비스는 TMDB API를 사용하지만 TMDB의 인증을 받거나
              관계가 있지 않습니다.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted-foreground)] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} kdb. All rights reserved.</p>
          <p>문의: contact@kdb.kr</p>
        </div>
      </div>
    </footer>
  );
}

function TmdbLogo() {
  return (
    <svg
      width="120"
      height="16"
      viewBox="0 0 273 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="tmdb-grad" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#90cea1" />
          <stop offset="56%" stopColor="#3cbec9" />
          <stop offset="100%" stopColor="#00b3e5" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" rx="6" ry="6" width="100" height="36" fill="url(#tmdb-grad)" />
      <text x="50" y="24" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="18" fill="#062E40">TMDB</text>
      <text x="110" y="24" fontFamily="Arial, sans-serif" fontSize="14" fill="#1a1a1a">The Movie Database</text>
    </svg>
  );
}
