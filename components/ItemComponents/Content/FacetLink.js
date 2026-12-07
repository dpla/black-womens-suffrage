import React from "react";
import Link from "next/link";

import { isValidFacetQuery } from "lib";

const FacetLink = ({ facet, value, facetLabel, extraQuery }) => {
  const facetQuery = `"${value}"`;

  // The API rejects a search whose filter is out of bounds.
  if (!isValidFacetQuery(facetQuery)) {
    return value;
  }

  return (
    <Link
      href={{ pathname: "/search", query: { [facet]: facetQuery, ...extraQuery } }}
      className="link"
      title={`Find more items with ${facetLabel || facet} "${value}"`}
    >
      {value}
    </Link>
  );
};

export default FacetLink;
