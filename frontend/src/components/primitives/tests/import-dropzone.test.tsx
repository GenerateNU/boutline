import { render } from "@testing-library/react";

import { ImportDropzone } from "@/components/primitives/import-dropzone";

const CSV = { "text/csv": [".csv"] };

describe("ImportDropzone", () => {
  it("limits the file picker to the accepted types", () => {
    const { container } = render(<ImportDropzone accept={CSV} />);

    expect(container.querySelector('input[type="file"]')).toHaveAttribute("accept", "text/csv,.csv");
  });
});
