import Image from "next/image";
import Link from "next/link";

import { APP_NAME } from "@/constants/app";
import { routes } from "@/constants/routes";
import { cn } from "@/lib/utils";

const LOGO_SRC = "/images/logo_C.png";

type BrandLogoProps = {
  className?: string;
  imageClassName?: string;
  /** Logo height in px (width auto). */
  size?: number;
  showName?: boolean;
  /** Set false for static logo (no link). */
  link?: boolean;
  href?: string;
};

export function BrandLogo({
  className,
  imageClassName,
  size = 36,
  showName = false,
  link = true,
  href = routes.home,
}: BrandLogoProps) {
  const content = (
    <>
      <Image
        src={LOGO_SRC}
        alt={APP_NAME}
        width={size * 2.4}
        height={size}
        priority
        className={cn("h-auto w-auto object-contain", imageClassName)}
        style={{ height: size, width: "auto" }}
      />
      {showName ? (
        <span className="font-[family-name:var(--font-display)] text-[length:var(--text-md)] font-[number:var(--font-weight-semibold)] tracking-tight text-[var(--color-fg)] sm:text-[length:var(--text-lg)]">
          {APP_NAME}
        </span>
      ) : null}
    </>
  );

  if (link) {
    return (
      <Link
        href={href}
        className={cn(
          "group inline-flex items-center gap-[var(--space-2)] transition-[var(--transition-premium)] hover:opacity-90",
          className,
        )}
      >
        {content}
      </Link>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-[var(--space-2)]", className)}>
      {content}
    </span>
  );
}
