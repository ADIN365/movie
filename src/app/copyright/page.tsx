import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "저작권 안내",
  description: "kdb 저작권 및 데이터 출처 안내",
};

export default function CopyrightPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">저작권 안내</h1>
      <p className="mb-6 text-sm text-[var(--muted-foreground)]">시행일: 2026년 4월 27일</p>

      <section className="space-y-6 text-sm leading-7 text-[var(--foreground)]">
        <div>
          <h2 className="mb-2 text-base font-semibold">1. 데이터 출처</h2>
          <ul className="list-disc pl-5">
            <li>
              영화·드라마·예능·애니메이션 메타데이터는{" "}
              <a
                href="https://www.themoviedb.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2"
              >
                TMDB(The Movie Database)
              </a>
              의 API를 통해 제공됩니다. 본 서비스는 TMDB의 인증을 받거나 관계가
              있지 않습니다.
            </li>
            <li>한국 영화 일부 메타데이터는 KMDB(한국영화데이터베이스)를 참고합니다.</li>
            <li>트레일러는 YouTube의 임베드 정책에 따라 제공됩니다.</li>
            <li>OTT 시청 정보는 JustWatch / TMDB Watch Provider 데이터를 따릅니다.</li>
          </ul>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">2. 포스터·이미지</h2>
          <p>
            포스터, 스틸컷, 배경 이미지는 각 권리자(제작사·배급사·OTT 사업자)의
            저작물입니다. 본 서비스는 정보 제공 목적의 인용으로 사용하며,
            저작권은 원 권리자에게 있습니다.
          </p>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">3. 자체 생성 콘텐츠</h2>
          <p>
            서비스 내 한국어 작품 소개·리뷰 등 자체 생성 콘텐츠의 저작권은 회사에
            있으며, 무단 복제·재배포·상업적 이용을 금지합니다.
          </p>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">4. 권리 침해 신고</h2>
          <p>
            본 서비스에 게시된 자료가 귀하의 저작권을 침해한다고 판단되는 경우
            아래 연락처로 통지해 주시면 신속히 검토 후 조치하겠습니다.
          </p>
          <p className="mt-2">신고 메일: contact@kdb.kr</p>
        </div>
      </section>
    </article>
  );
}
