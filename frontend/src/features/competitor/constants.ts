import { NO_RATING, RATING_CHOICES } from "@/features/competitor/lib/fencer-filters";

export const EMD_FORM_FIELDS =
  "flex flex-col gap-4 [&_label]:text-sm [&_label]:font-normal [&_label]:text-obsidian [&_[data-slot=text-field-control]]:h-11.5 [&_[data-slot=text-field-control]]:rounded-[12px] [&_[data-slot=text-field-control]]:px-4 [&_[data-slot=text-field-control]]:shadow-sm [&_[data-slot=select]]:h-11.5 [&_[data-slot=select]]:rounded-[12px] [&_[data-slot=select]]:px-4 [&_[data-slot=select]]:shadow-sm [&_[data-slot=select]_svg]:size-6 [&_[data-slot=date-field]_button]:h-11.5 [&_[data-slot=date-field]_button]:rounded-[12px] [&_[data-slot=date-field]_button]:px-4 [&_[data-slot=date-field]_button]:shadow-sm [&_[data-slot=date-field]_svg]:size-6";

// The valid rows of the example upload in #80, shown on the creation form as a sample.
export const EXAMPLE_COMPETITOR_IMPORT = `Last Name,First Name,Member #,Club,Division,Country,Birth Date,Gender,Rating,Event
Alvarez,Maria,100234501,Boston Fencing Club,New England,USA,2011-03-14,F,C24,Y14 Women's Foil
Chen,Lily,100234502,Boston Fencing Club,New England,USA,2012-07-02,F,U,Y14 Women's Foil
O'Brien,Kate,100234503,Cambridge Fencing Academy,New England,USA,03/22/2011,F,D2023,Y14 Women's Foil
Nguyen,An,,,New England,USA,2011-09-05,F,E25,Y14 Women's Foil
Smith,Jordan,100234510,Cambridge Fencing Academy,New England,USA,2005-11-30,M,B25,Div II Men's Epee
`;

export const API_DATE = "yyyy-MM-dd";

export const RATINGS = RATING_CHOICES.filter(({ value }) => value !== NO_RATING);

export const SUGGESTION_LIMIT = 10;

// A data URI rather than a Blob URL, so there is no object URL to create and revoke.
export const SAMPLE_CSV_HREF = `data:text/csv;charset=utf-8,${encodeURIComponent(EXAMPLE_COMPETITOR_IMPORT)}`;

export const CSV_ACCEPT = { "text/csv": [".csv"] };

export const EMPTY_FORM = {
  event: "",
  firstName: "",
  lastName: "",
  gender: "",
  birthdate: "",
  division: "",
  club: "",
  rating: "",
  ratingYear: "",
};

export const PAGE_SIZE = 20;
