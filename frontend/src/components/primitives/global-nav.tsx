"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import AccountCircleOutlined from "@mui/icons-material/AccountCircleOutlined";
import AddOutlined from "@mui/icons-material/AddOutlined";
import CloseOutlined from "@mui/icons-material/CloseOutlined";
import KeyOutlined from "@mui/icons-material/KeyOutlined";
import LogoutOutlined from "@mui/icons-material/LogoutOutlined";
import ScoreboardOutlined from "@mui/icons-material/ScoreboardOutlined";
import ScienceOutlined from "@mui/icons-material/ScienceOutlined";
import SearchOutlined from "@mui/icons-material/SearchOutlined";
import SettingsOutlined from "@mui/icons-material/SettingsOutlined";
import SpaceDashboardOutlined from "@mui/icons-material/SpaceDashboardOutlined";
import { Fragment, useRef, useState } from "react";
import { Dialog } from "radix-ui";

import { Button } from "@/components/primitives/button";
import { Navbar } from "@/components/primitives/navigation/navbar";
import { DEMO_TOOLS_ENABLED } from "@/features/demo/demo-tools-enabled";
import { LogoutDialog } from "@/features/auth/components/logout-dialog";
import { PrivateTournamentDialog } from "@/features/tournament/components/private-tournament-dialog";

function sidebarItemClassName(selected = false) {
  return cn(
    "relative ml-2.25 flex h-11 cursor-pointer items-center justify-start gap-6 rounded-[10px] p-2 text-left text-sm font-semibold text-white hover:bg-white/10 [&_svg]:size-6",
    "before:absolute before:-left-2.25 before:h-8 before:w-0.75 before:rounded-full",
    selected && "before:bg-accent-green",
  );
}

interface GlobalNavProps {
  signedIn: boolean;
}

function GlobalNav({ signedIn }: GlobalNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const creating = pathname.startsWith("/admin/tournaments/new");

  const searchLink = {
    href: "/tournaments",
    label: "Search Tournaments",
    icon: SearchOutlined,
    selected: pathname.startsWith("/tournaments"),
  };
  const links = signedIn
    ? [
        { href: "/admin/tournaments/new", label: "Create Tournament", icon: AddOutlined, selected: creating },
        {
          href: "/admin/tournaments",
          label: "Manage Tournaments",
          icon: SpaceDashboardOutlined,
          selected: pathname.startsWith("/admin/tournaments") && !creating,
        },
        searchLink,
        { href: "/settings", label: "Admin Settings", icon: ScoreboardOutlined, selected: false },
        ...(DEMO_TOOLS_ENABLED
          ? [{ href: "/admin/demo", label: "Demo Scenarios", icon: ScienceOutlined, selected: pathname === "/admin/demo" }]
          : []),
      ]
    : [
        { href: "/login", label: "Admin Login", icon: AccountCircleOutlined, selected: pathname === "/login" },
        searchLink,
      ];

  return (
    <>
      <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <Navbar
          homeHref={pathname.startsWith("/admin") ? "/admin/tournaments" : "/tournaments"}
          menuRef={menuButton}
          wrapMenuButton={(button) => <Dialog.Trigger asChild>{button}</Dialog.Trigger>}
        >
          {signedIn && (
            <LogoutDialog>
              <Button
                variant="text"
                size="icon"
                aria-label="Log out"
                className="relative mr-2 ml-auto text-white hover:bg-background/10 [&_svg]:size-6"
              >
                <LogoutOutlined aria-hidden />
              </Button>
            </LogoutDialog>
          )}
        </Navbar>

        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-obsidian/40 motion-safe:data-[state=open]:animate-fade-in motion-safe:data-[state=closed]:animate-fade-out" />
          {/* Radix keeps the drawer mounted until its closing animation ends, so it slides back out too. */}
          <Dialog.Content
            aria-describedby={undefined}
            onCloseAutoFocus={(event) => codeOpen && event.preventDefault()}
            className="fixed inset-y-0 left-0 z-50 flex w-73 flex-col justify-between bg-obsidian pb-10 font-manrope shadow-lg motion-safe:data-[state=open]:animate-drawer-in motion-safe:data-[state=closed]:animate-drawer-out"
          >
            <div className="flex flex-col gap-6">
              <div className="flex h-18.5 items-center gap-3 bg-obsidian pr-6 pl-2.5">
                <Dialog.Close asChild>
                  <Button
                    variant="text"
                    size="icon"
                    aria-label="Close menu"
                    className="text-white hover:bg-background/10 [&_svg]:size-6"
                  >
                    <CloseOutlined />
                  </Button>
                </Dialog.Close>
                <Image src="/brand/logo-mark.svg" alt="" width={27} height={32} />
                <Dialog.Title className="font-wordmark text-2xl tracking-[1.44px] text-white">
                  BOUTLINE
                </Dialog.Title>
              </div>
              <nav aria-label="Main" className="flex flex-col gap-3 px-6">
                {links.map(({ href, label, icon: Icon, selected }) => (
                  <Fragment key={href}>
                    <Dialog.Close asChild>
                      <Link
                        href={href}
                        aria-current={pathname === href ? "page" : undefined}
                        className={sidebarItemClassName(selected)}
                      >
                        <Icon aria-hidden />
                        {label}
                      </Link>
                    </Dialog.Close>
                    {href === searchLink.href && (
                      <Button
                        variant="text"
                        onClick={() => {
                          setMenuOpen(false);
                          setCodeOpen(true);
                        }}
                        className={sidebarItemClassName()}
                      >
                        <KeyOutlined aria-hidden />
                        Find Private Tournament
                      </Button>
                    )}
                  </Fragment>
                ))}
              </nav>
            </div>
            {signedIn ? (
              <LogoutDialog onLoggedOut={() => setMenuOpen(false)}>
                <Button
                  variant="text"
                  className="h-11 justify-start gap-6 rounded-none pl-9.5 font-medium text-white hover:bg-transparent hover:text-blue [&_svg]:size-6"
                >
                  <LogoutOutlined aria-hidden />
                  Logout
                </Button>
              </LogoutDialog>
            ) : (
              <Dialog.Close asChild>
                <Link
                  href="/settings"
                  aria-current={pathname === "/settings" ? "page" : undefined}
                  className="flex h-11 items-center gap-6 px-6 text-sm font-medium text-white hover:text-blue aria-[current=page]:text-blue"
                >
                  <SettingsOutlined aria-hidden className="size-6" />
                  Settings
                </Link>
              </Dialog.Close>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <PrivateTournamentDialog
        open={codeOpen}
        onOpenChange={setCodeOpen}
        returnFocusTo={menuButton}
      />
    </>
  );
}

export { GlobalNav };
