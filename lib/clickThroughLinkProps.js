import { event } from "./gtag";

// Props for tracked external links.
// Tracks click and middle-click; navigation stays native.
// auxclick: button 1 = middle-click; Safari fires it only from 18.2.
// Right-click opens a menu, not the link — untrackable.
// No "noreferrer": partners need the referrer.
const clickThroughLinkProps = (gaEvent) => ({
  target: "_blank",
  rel: "noopener",
  onClick: () => event(gaEvent),
  onAuxClick: (e) => {
    if (e.button === 1) event(gaEvent);
  },
});

export default clickThroughLinkProps;
