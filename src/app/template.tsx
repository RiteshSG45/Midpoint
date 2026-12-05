"use client";
import { usePathname } from "next/navigation";

/**
 * Wraps every route change with a fresh keyed container so navigating
 * between Overview (/) and Studio (/lab) triggers a smooth page transition.
 */
export default function Template({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div key={pathname} className="page-transition-stage">
      {children}
    </div>
  );
}
