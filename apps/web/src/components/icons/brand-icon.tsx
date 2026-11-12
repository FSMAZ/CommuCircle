"use client";

import Image from "next/image";

export type BrandIconId =
  | "linkedin"
  | "instagram"
  | "whatsapp"
  | "easypaisa"
  | "jazzcash"
  | "bank";

const BRAND_SRC: Record<BrandIconId, string> = {
  linkedin: "/images/brands/linkedin.svg",
  instagram: "/images/brands/instagram.svg",
  whatsapp: "/images/brands/whatsapp.svg",
  easypaisa: "/images/brands/easypaisa.svg",
  jazzcash: "/images/brands/jazzcash.svg",
  bank: "/images/brands/bank-hbl.svg",
};

type BrandIconProps = {
  id: BrandIconId;
  size?: number;
  className?: string;
  label?: string;
};

/** Official-style brand marks (SVG assets in /public/images/brands). */
export function BrandIcon({
  id,
  size = 22,
  className = "",
  label,
}: BrandIconProps) {
  return (
    <Image
      src={BRAND_SRC[id]}
      alt={label ?? id}
      width={size}
      height={size}
      className={className}
      unoptimized
    />
  );
}
