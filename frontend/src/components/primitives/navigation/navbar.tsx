import { cn } from "cn";
import MenuOutlined from "@mui/icons-material/MenuOutlined";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/primitives/button";

interface NavbarProps extends React.ComponentProps<"header"> {
  // Where the wordmark leads.
  homeHref: string;
  onMenuClick?: () => void;
  menuRef?: React.Ref<HTMLButtonElement>;
  wrapMenuButton?: (button: React.ReactElement) => React.ReactNode;
}

function Navbar({
  homeHref,
  onMenuClick,
  menuRef,
  wrapMenuButton = (button) => button,
  className,
  children,
  ...props
}: NavbarProps) {
  return (
    <header
      data-slot="navbar"
      className={cn("relative flex h-10 items-center overflow-hidden bg-obsidian", className)}
      {...props}
    >
      {/* Inline so it paints with the bar, not after a fetch. */}
      <svg
        aria-hidden
        width={297}
        height={57}
        viewBox="0 0 297.256 57"
        className="absolute top-1/2 left-0 -translate-y-1/2 fill-blue stroke-charcoal"
      >
        <path d="M0.5 0.5H296.5L272.701 56.5H0.5V0.5Z" />
      </svg>
      <svg
        aria-hidden
        width={28}
        height={55}
        viewBox="0 0 28.5061 55"
        className="absolute top-1/2 left-69.75 -translate-y-1/2 fill-accent-green stroke-charcoal"
      >
        <path d="M23.4899 0.5H27.753L5.0162 54.5H0.75304L23.4899 0.5Z" />
      </svg>
      {wrapMenuButton(
        <Button
          ref={menuRef}
          type="button"
          variant="text"
          size="icon"
          aria-label="Open menu"
          onClick={onMenuClick}
          className="relative ml-2.5 text-white hover:bg-background/10 [&_svg]:size-6"
        >
          <MenuOutlined aria-hidden />
        </Button>,
      )}
      <Link href={homeHref} className="relative ml-2.5 flex items-center gap-2.5">
        <Image src="/brand/logo-mark.svg" alt="" width={21} height={25} />
        <span className="font-wordmark text-[17px] tracking-[1.02px] text-white">BOUTLINE</span>
      </Link>
      {children}
    </header>
  );
}

export { Navbar };
