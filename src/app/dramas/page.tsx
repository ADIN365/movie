import type { Metadata } from "next";

import {
  buildCategoryMetadata,
  CategoryPage,
  type CategoryConfig,
} from "@/components/list/list-route";

export const revalidate = 3600;

const CFG: CategoryConfig = {
  type: "drama",
  basePath: "/dramas",
  title: "한국 드라마",
  description: "최근 화제작부터 명작까지, 한국 드라마 정보를 한눈에.",
  metaTitle: "한국 드라마 정보 | kdb",
  metaDescription:
    "한국 드라마 출연진·평점·OTT·트레일러를 한 곳에서. 인기·최신·평점 순으로 정렬하고 장르·연도로 좁혀보세요.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return buildCategoryMetadata(CFG, searchParams);
}

export default function Page({ searchParams }: Props) {
  return <CategoryPage cfg={CFG} searchParams={searchParams} />;
}
