import { fireEvent, render, screen } from "@testing-library/react";
import { StarRatingInput } from "./stars";

it("exposes the rating as a labelled radio group", () => {
  const onChange = jest.fn();
  render(<StarRatingInput value={2} onChange={onChange} />);
  expect(
    screen.getByRole("group", { name: "Rating (required)" }),
  ).toBeInTheDocument();
  expect(screen.getAllByRole("radio")).toHaveLength(5);
  expect(screen.getByRole("radio", { name: /2 stars/ })).toBeChecked();
  fireEvent.click(screen.getByRole("radio", { name: /4 stars, Very good/ }));
  expect(onChange).toHaveBeenCalledWith(4);
});
