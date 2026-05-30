import Image from "next/image";
import Link from "next/link";
import {
  LOGO_ALT,
  LOGO_HEIGHT,
  LOGO_PATH,
  LOGO_WIDTH,
} from "@/lib/brand";

const SIZE_MAP = {
  sm: 28,
  md: 36,
  lg: 44,
};

export default function Logo({
  size = "md",
  className = "",
  asLink = true,
  priority = false,
}) {
  const height = SIZE_MAP[size] ?? SIZE_MAP.md;
  const width = Math.round((LOGO_WIDTH / LOGO_HEIGHT) * height);

  const image = (
    <Image
      src={LOGO_PATH}
      alt={LOGO_ALT}
      width={width}
      height={height}
      priority={priority}
      className={`h-auto w-auto max-w-full object-contain object-left ${className}`}
      style={{ height, width: "auto", maxWidth: width }}
    />
  );

  if (!asLink) {
    return <span className="inline-flex shrink-0 items-center">{image}</span>;
  }

  return (
    <Link href="/" className="inline-flex shrink-0 items-center" aria-label={LOGO_ALT}>
      {image}
    </Link>
  );
}
