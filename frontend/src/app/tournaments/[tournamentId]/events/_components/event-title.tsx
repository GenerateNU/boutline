import { Text } from "@/components/primitives/text";

interface EventTitleProps {
  name: string;
}

function EventTitle({ name }: EventTitleProps) {
  return (
    <Text as="h1" variant="heading" className="truncate font-manrope">
      {name}
    </Text>
  );
}

export { EventTitle };
