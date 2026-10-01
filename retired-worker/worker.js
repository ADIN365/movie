// Replacement for the retired kdb-site (2026-07-27): its Supabase backend no longer exists.
// 410 tells search engines the pages are gone for good; the body explains it to people.
const BODY = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>운영 종료</title><style>body{font-family:system-ui,sans-serif;max-width:32rem;margin:20vh auto;padding:0 16px;color:#222;background:#fff;line-height:1.6}
@media (prefers-color-scheme:dark){body{color:#ddd;background:#111}}</style></head>
<body><h1>운영을 종료한 사이트입니다</h1><p>이 영화 정보 사이트는 2026년 7월에 운영을 마쳤습니다. 이용해 주셔서 감사합니다.</p></body></html>`;

export default {
  fetch(request) {
    if (new URL(request.url).pathname === "/robots.txt") {
      return new Response("User-agent: *\nDisallow:\n", { headers: { "content-type": "text/plain" } });
    }
    return new Response(BODY, {
      status: 410,
      headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex", "cache-control": "public, max-age=86400" },
    });
  },
};
