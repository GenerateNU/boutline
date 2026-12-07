import { NavigationBar, type NavigationBarItem } from "@/components/primitives/navigation/navigation-bar";

interface TabBarProps {
  label: string;
  items: NavigationBarItem[];
}

function TabBar({ label, items }: TabBarProps) {
  return (
    // From lg the row sits inside the global navbar, right of its blade and clear of the
    // logout button. That needs no positioned ancestor between <body> and this nav.
    <div className="bg-obsidian shadow-md lg:absolute lg:top-0 lg:right-16 lg:left-80 lg:h-10 lg:shadow-none">
      <NavigationBar
        aria-label={label}
        className="mx-auto max-w-mobile rounded-none lg:h-full lg:max-w-none"
        items={items}
      />
    </div>
  );
}

export { TabBar };
