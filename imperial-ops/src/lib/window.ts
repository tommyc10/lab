/** Too narrow for sidebar, list and detail side by side, so a page starts with its sidebar tucked
 *  away. Read as the page mounts: from then on `[` and the button decide. */
export const startsNarrow = () => window.innerWidth < 1100;
