import type { Metadata } from "next";

import { buildDetailMetadata, DetailRoute } from "@/components/detail/detail-route";

export const revalidate = 86400;

type Params = Promise<{ slug: string }>;

export function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return buildDetailMetadata("variety", params);
}

export default function Page({ params }: { params: Params }) {
  return <DetailRoute type="variety" params={params} />;
}
