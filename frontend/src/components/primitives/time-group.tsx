import { cn } from "cn";

import { Text } from "@/components/primitives/text";

// One column on phones; from lg the cards fill the row and wrap, however wide the
// page around them is, so a group in the mobile column still stays one column.
function TimeGroupList({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="time-group-list"
      className={cn(
        "flex flex-col gap-3 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] lg:gap-4",
        className,
      )}
      {...props}
    />
  );
}

interface TimeGroupProps {
  title: string;
  children: React.ReactNode;
}

function TimeGroup({ title, children }: TimeGroupProps) {
  return (
    <section data-slot="time-group" className="flex flex-col gap-3">
      <Text as="h2" variant="title">
        {title}
      </Text>
      <TimeGroupList>{children}</TimeGroupList>
    </section>
  );
}

export { TimeGroup, TimeGroupList };
