import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "이용약관",
  description: "kdb 서비스 이용약관",
};

export default function TermsPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">이용약관</h1>
      <p className="mb-6 text-sm text-[var(--muted-foreground)]">시행일: 2026년 4월 27일</p>

      <section className="space-y-6 text-sm leading-7 text-[var(--foreground)]">
        <div>
          <h2 className="mb-2 text-base font-semibold">제1조 (목적)</h2>
          <p>
            본 약관은 kdb(이하 “회사”)가 제공하는 영화·드라마·예능·애니메이션
            정보 서비스(이하 “서비스”)의 이용 조건과 절차, 회사와 이용자의 권리·
            의무 및 책임 사항을 규정함을 목적으로 합니다.
          </p>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">제2조 (약관의 효력 및 변경)</h2>
          <p>
            본 약관은 서비스 화면에 게시함으로써 효력이 발생하며, 회사는 필요 시
            관련 법령을 위배하지 않는 범위에서 약관을 변경할 수 있습니다.
          </p>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">제3조 (서비스의 제공)</h2>
          <ul className="list-disc pl-5">
            <li>콘텐츠 메타데이터(제목, 출연진, 장르, 평점 등) 조회</li>
            <li>OTT 시청 정보 및 트레일러 링크 제공</li>
            <li>검색·추천 기능</li>
          </ul>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">제4조 (이용자의 의무)</h2>
          <p>
            이용자는 서비스를 부당하게 도용·복제·재배포하거나, 자동화 수단으로
            과도하게 수집하는 등 서비스 운영을 방해하는 행위를 해서는 안 됩니다.
          </p>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">제5조 (저작권)</h2>
          <p>
            서비스에 표시된 데이터는 TMDB 등 외부 출처와 회사의 자체 콘텐츠로
            구성되며, 각 출처의 저작권 정책을 따릅니다. 자세한 내용은
            저작권 안내 페이지를 참조하십시오.
          </p>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">제6조 (책임의 제한)</h2>
          <p>
            회사는 외부 데이터 제공자로부터 받은 정보의 정확성·최신성을 보장하지
            않으며, 이로 인한 손해에 대해 법령상 허용되는 범위 내에서 책임을
            지지 않습니다.
          </p>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">제7조 (준거법 및 관할)</h2>
          <p>
            본 약관은 대한민국 법령에 따라 해석되며, 분쟁이 발생할 경우 회사
            소재지를 관할하는 법원을 제1심 관할 법원으로 합니다.
          </p>
        </div>
      </section>
    </article>
  );
}
