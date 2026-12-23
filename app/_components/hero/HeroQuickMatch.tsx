import Link from "next/link";
import { PRIORITY_PATH } from "@/lib/merit/priority-path";

export default function HeroQuickMatch() {
  return <Link href={PRIORITY_PATH}>Decide which scholarships to start first →</Link>;
}
