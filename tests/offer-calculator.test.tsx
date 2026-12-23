// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import OfferCalculator from "@/app/scholarships/offer-calculator/OfferCalculator";
import { calculateOffer, parseDollars } from "@/lib/merit/offer-calculator";

afterEach(cleanup);

describe("aid offer arithmetic", () => {
  it("uses cents and parses amounts copied from an award letter", () => {
    expect(parseDollars(" $12,345.67 ")).toBe(1234567);
    expect(parseDollars(".05")).toBe(5);
    expect(parseDollars("0")).toBe(0);
    expect(parseDollars("55.5")).toBe(5550);
    for (const invalid of ["", "$", ".", "-1", "2,30", "9.008", "1e8", "10,000,000", "Infinity"]) {
      expect(parseDollars(invalid)).toBeNull();
    }
  });

  it("applies one-time funds only to year one and ends annual aid after the entered duration", () => {
    const result = calculateOffer({ annualCost: 10001, annualAid: 2500, oneTimeAid: 5000, fundedYears: 2 }, 4);
    expect(result.yearly).toEqual([2501, 7501, 10001, 10001]);
    expect(result.total).toBe(30004);
  });

  it("never carries unused aid to a later year", () => {
    const result = calculateOffer({ annualCost: 1000, annualAid: 500, oneTimeAid: 2500, fundedYears: 2 }, 3);
    expect(result).toEqual({ total: 1500, yearly: [0, 500, 1000], exceedsCost: true });
  });
});

describe("financial aid offer calculator", () => {
  it("keeps example edits separate and restores the original entries and comparison period", () => {
    render(<OfferCalculator />);
    const period = screen.getByRole("combobox", { name: "Compare" });
    const cost = screen.getByRole("textbox", { name: "Offer A Annual cost before aid" }) as HTMLInputElement;
    const print = screen.getByRole("button", { name: "Print" }) as HTMLButtonElement;
    expect(print.disabled).toBe(true);
    fireEvent.change(cost, { target: { value: "24,000" } });
    fireEvent.change(period, { target: { value: "6" } });
    fireEvent.click(screen.getByRole("button", { name: "Try an example" }));
    expect(screen.getByRole("status").textContent).toContain("Offer B costs $17,000 less over 4 years.");
    expect(screen.getByRole("status").textContent).toContain("Offer A costs $4,000 less in year one.");
    expect(print.disabled).toBe(false);
    fireEvent.change(cost, { target: { value: "33,000" } });
    fireEvent.click(screen.getByRole("button", { name: "Back to my offers" }));
    expect(cost.value).toBe("24,000");
    expect((period as HTMLSelectElement).value).toBe("6");
    expect(print.disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(cost.value).toBe("");
    expect((period as HTMLSelectElement).value).toBe("4");
  });

  it("recalculates immediately, handles ties and invalid entries, and prints without sending inputs", () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    const request = vi.spyOn(window, "fetch");
    const save = vi.spyOn(Storage.prototype, "setItem");
    render(<OfferCalculator />);
    const input = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
    input("Offer A Annual cost before aid", "$23,000.10");
    input("Offer B Annual cost before aid", "23000.10");
    expect(screen.getByRole("status").textContent).toContain("Both offers cost the same over 4 years.");
    input("Offer A Renewable aid per year", "10,000");
    input("Offer A Years of renewable aid", "2");
    input("Offer A One-time aid", "2,000.10");
    const table = within(screen.getByRole("table"));
    expect(table.getByRole("row", { name: "Year 1 $11,000 $23,000.10" })).toBeTruthy();
    expect(table.getByRole("row", { name: "Year 3 $23,000.10 $23,000.10" })).toBeTruthy();
    expect(table.getByRole("row", { name: "Total $70,000.30 $92,000.40" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Print" }));
    expect(print).toHaveBeenCalledTimes(1);
    input("Offer B One-time aid", "-10");
    expect(screen.getByLabelText("Offer B One-time aid").getAttribute("aria-invalid")).toBe("true");
    expect(table.getByRole("row", { name: "Total $70,000.30 —" })).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });
});
