import type { Metadata } from "next";

import {
  buildCategoryMetadata,
  CategoryPage,
  type CategoryConfig,
} from "@/components/list/list-route";

export const revalidate = 3600;

const CFG: CategoryConfig = {
  type: "variety",
  basePath: "/variety",
  title: "한국 예능",
  description: "주말 정주행하기 좋은 한국 예능 정보를 한눈에.",
  metaTitle: "한국 예능 정보 | kdb",
  metaDescription:
    "한국 예능 출연진·평점·OTT·트레일러를 한 곳에서. 장르, 연도, OTT 제공처별로 빠르게 찾아보세요.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return buildCategoryMetadata(CFG, searchParams);
}

export default function Page({ searchParams }: Props) {
  return <CategoryPage cfg={CFG} searchParams={searchParams} />;
}
