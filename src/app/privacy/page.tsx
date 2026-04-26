import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: "kdb 개인정보처리방침",
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">개인정보처리방침</h1>
      <p className="mb-6 text-sm text-[var(--muted-foreground)]">
        시행일: 2026년 4월 27일
      </p>

      <section className="space-y-6 text-sm leading-7 text-[var(--foreground)]">
        <div>
          <h2 className="mb-2 text-base font-semibold">1. 총칙</h2>
          <p>
            kdb(이하 “회사”)는 이용자의 개인정보를 중요시하며, 「개인정보 보호법」 등
            관련 법령을 준수하기 위해 노력하고 있습니다. 본 방침은 회사가 제공하는
            서비스에 적용됩니다.
          </p>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">2. 수집하는 개인정보 항목</h2>
          <p>
            회사는 별도의 회원가입 없이 서비스를 제공하며, 서비스 이용 과정에서
            아래 정보가 자동으로 수집될 수 있습니다.
          </p>
          <ul className="mt-2 list-disc pl-5">
            <li>접속 IP, 쿠키, 접속 로그, 이용 기록(분석 도구를 통한 비식별 데이터)</li>
            <li>기기·브라우저 정보(User-Agent)</li>
          </ul>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">3. 개인정보의 처리 목적</h2>
          <ul className="list-disc pl-5">
            <li>서비스 품질 개선 및 통계 분석</li>
            <li>부정 이용 방지 및 보안</li>
            <li>맞춤형 콘텐츠·광고 제공</li>
          </ul>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">4. 보유 및 이용기간</h2>
          <p>법령에서 정한 기간을 따르며, 그 외에는 목적 달성 즉시 파기합니다.</p>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">5. 제3자 제공 및 위탁</h2>
          <p>
            회사는 분석·광고 제공을 위해 Google Analytics, Google AdSense 등의
            서비스를 이용하며, 해당 사업자의 개인정보처리방침을 따릅니다.
          </p>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">6. 이용자의 권리</h2>
          <p>
            이용자는 언제든지 자신의 개인정보 열람·정정·삭제·처리정지를 요구할 수
            있으며, 브라우저 설정에서 쿠키를 거부할 수 있습니다.
          </p>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">7. 문의처</h2>
          <p>개인정보 관련 문의: contact@kdb.kr</p>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">8. 고지</h2>
          <p>
            본 방침은 법령 및 서비스 변경에 따라 개정될 수 있으며, 변경 시 본
            페이지를 통해 사전 공지합니다.
          </p>
        </div>
      </section>
    </article>
  );
}
