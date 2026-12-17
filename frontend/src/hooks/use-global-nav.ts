import { usePathname } from "next/navigation";
import AccountCircleOutlined from "@mui/icons-material/AccountCircleOutlined";
import AddOutlined from "@mui/icons-material/AddOutlined";
import ScoreboardOutlined from "@mui/icons-material/ScoreboardOutlined";
import SearchOutlined from "@mui/icons-material/SearchOutlined";
import SpaceDashboardOutlined from "@mui/icons-material/SpaceDashboardOutlined";
import { useRef, useState } from "react";

const SEARCH_HREF = "/tournaments";

function useGlobalNav(signedIn: boolean) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const creating = pathname.startsWith("/admin/tournaments/new");

  const searchLink = {
    href: SEARCH_HREF,
    label: "Search Tournaments",
    icon: SearchOutlined,
    selected: pathname.startsWith(SEARCH_HREF),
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
      ]
    : [
        { href: "/login", label: "Admin Login", icon: AccountCircleOutlined, selected: pathname === "/login" },
        searchLink,
      ];

  // The code dialog replaces the menu rather than stacking on it.
  function openPrivateTournament() {
    setMenuOpen(false);
    setCodeOpen(true);
  }

  return {
    menuOpen,
    setMenuOpen,
    codeOpen,
    setCodeOpen,
    openPrivateTournament,
    menuButton,
    pathname,
    links,
    searchHref: SEARCH_HREF,
    homeHref: pathname.startsWith("/admin") ? "/admin/tournaments" : SEARCH_HREF,
  };
}

export { useGlobalNav };
