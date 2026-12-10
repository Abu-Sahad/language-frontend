import { ReportView } from "./ReportView";

export const metadata = { title: "Speaking রিপোর্ট" };

export default async function SpeakingReportPage({ searchParams }: PageProps<"/speaking/report">) {
  const raw = (await searchParams).date;
  const date = typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : undefined;
  return <ReportView key={date ?? "latest"} date={date} />;
}
