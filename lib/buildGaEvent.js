import collectionTitles from "./collectionTitles.js";
import joinIfArray from "./joinIfArray.js";

// GA4 event names use letters, digits and underscores.
// They start with a letter and stay under 40 characters.
export const GA_EVENTS = {
  ITEM_VIEW: "item_view",
  CLICK_THROUGH: "click_through",
};

// Single owner of the GA item-event shape: { name, params }
// Callers pass raw record values
// Arrays and collection objects are flattened
const buildGaEvent = (
  name,
  { itemId, title, partner, contributor, collection },
) => ({
  name,
  params: {
    dpla_id: itemId,
    item_title: joinIfArray(title, ", "),
    partner: joinIfArray(partner, ", "),
    contributor: joinIfArray(contributor, ", "),
    collection: collectionTitles(collection),
  },
});

export default buildGaEvent;
