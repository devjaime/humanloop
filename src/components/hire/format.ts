export const clp = (value: number) => `$${Math.round(value).toLocaleString("es-CL")}`;

const MONEY = new Set(["price", "limit", "budget"]);

/** Replaces {name} placeholders; prices, limits and budgets are written as money. */
export const fill = (template: string, vars: Record<string, string | number> = {}) =>
  template
    .replace(/\{(\w+)\}/g, (_, key: string) => {
      const value = vars[key];
      return typeof value === "number" && MONEY.has(key) ? clp(value) : String(value ?? "");
    })
    // Names end in an initial ("Marisol C."), which doubles the final period.
    .replace(/\.\.(?!\.)/g, ".");
