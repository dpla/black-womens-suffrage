import React, { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/router";

import { findSearchNav, keepSearchContext } from "lib/searchNav";

import css from "./SearchResultsNav.module.scss";

const Chevron = ({ className }) =>
  <svg
    className={className}
    width="7"
    height="10"
    viewBox="0 0 7 10"
    aria-hidden="true"
  >
    <polyline
      points="1 1 5 5 1 9"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>;

const subscribe = () => () => {};

function SearchResultsNav() {
  const { query } = useRouter();
  const itemPath = `/item/${query.itemId}`;

  // Nav passed as JSON string
  const navJson = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(findSearchNav(itemPath)),
    () => "null",
  );
  const nav = JSON.parse(navJson);

  useEffect(() => {
    keepSearchContext(itemPath);
  }, [itemPath]);

  if (!nav) return null;

  return (
    <div className={css.wrapper}>
      <div className={`container ${css.searchNav}`}>
        <Link href={nav.backUri} className={css.backLink}>
          <Chevron className={css.backArrow} />
          Back to results
        </Link>
        {(nav.prev || nav.next) && (
          <div className={css.prevNext}>
            {nav.prev && (
              <Link href={nav.prev} className={css.prevLink}>
                <Chevron className={css.prevArrow} />
                Previous item
              </Link>
            )}
            {nav.next && (
              <Link href={nav.next} className={css.nextLink}>
                Next item
                <Chevron className={css.nextArrow} />
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default SearchResultsNav;
