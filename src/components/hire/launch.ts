export const HIRE_EVENT = "hl:hire";

/** Starts the console with the example of one skill card (same order as skills.items). */
export const launchHire = (index: number) => window.dispatchEvent(new CustomEvent<number>(HIRE_EVENT, { detail: index }));
