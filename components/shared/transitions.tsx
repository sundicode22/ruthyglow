import { ViewTransition } from "react";

/** Put this on links and `router.replace` calls that only change the filters or the page number, so the page does not fade. */
export const samePage = ["same-page"];

/** Fades the new page in when a link is followed. Styled in globals.css under "Motion". */
export const PageTransition = ({ children }: { children: React.ReactNode }) => (
  <ViewTransition update={{ "same-page": "none", default: "page" }} default="none">{children}</ViewTransition>
);

/** Put this on links from a card to its page: `transitionTypes={openPhoto}`. */
export const openPhoto = ["open-photo"];

/**
 * After such a link, photos with the same name on both pages become one moving photo. A name may be used once per page.
 * Without a name the photo stays out of it, for example in "more to try" lists.
 */
export const SharedPhoto = ({ name, children }: { name: string | null; children: React.ReactNode }) => (
  name ? <ViewTransition name={name} share={{ "open-photo": "photo", default: "none" }} default="none">{children}</ViewTransition> : children
);
