import type { Metadata } from "next";

import {
  buildCategoryMetadata,
  CategoryPage,
  type CategoryConfig,
} from "@/components/list/list-route";

export const revalidate = 3600;

const CFG: CategoryConfig = {
  type: "anime",
  basePath: "/anime",
  title: "애니메이션",
  description: "한국 시청자에게 친숙한 일본·한국 애니메이션 정보를 한눈에.",
  metaTitle: "애니메이션 정보 | kdb",
  metaDescription:
    "애니메이션 출연진·평점·OTT·트레일러를 한 곳에서. 장르, 연도, OTT 제공처별로 빠르게 찾아보세요.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return buildCategoryMetadata(CFG, searchParams);
}

export default function Page({ searchParams }: Props) {
  return <CategoryPage cfg={CFG} searchParams={searchParams} />;
}
