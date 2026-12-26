import type { Metadata } from "next";
import { NotFoundContent } from "@/components/not-found-content";

export const metadata: Metadata = {
  title: "404",
  description: "这一页，没有落在时间线上。",
};

export default function NotFound() {
  return <NotFoundContent />;
}
