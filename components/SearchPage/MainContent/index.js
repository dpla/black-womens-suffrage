import React from "react";

import ListView from "components/shared/ListView";
import Pagination from "components/shared/Pagination";
import Sidebar from "./Sidebar";

import { useResultsWithContext } from "./useResultsWithContext";

import css from "./MainContent.module.scss";

const MainContent = ({
  results,
  route,
  facets,
  paginationInfo,
  hideSidebar,
}) => {
  const { items, rememberSearch } = useResultsWithContext(results);

  return (
    <div className={css.wrapper}>
      <div className={`container ${css.mainContent}`}>
        {results.length > 0 &&
          <div className={`${!hideSidebar ? css.isOpen : ""} ${css.sidebar}`}>
            <Sidebar route={route} facets={facets} />
          </div>}
        <div className={css.resultsAndPagination}>
          {results.length > 0 &&
            <ListView
              route={route}
              items={items}
              onItemClick={rememberSearch}
              viewMode={route.query.list_view}
            />}
          {results.length === 0 &&
            <div>
              <p>
                Your search did not match any items.
              </p>
              <p>
                Some suggestions:
              </p>
              <ul>
                <li>make sure spelling is correct</li>
                <li>try different keywords</li>
                <li>try more general keywords</li>
                <li>try removing filters</li>
              </ul>
            </div>}
          <Pagination
            route={route}
            itemsPerPage={paginationInfo.pageSize}
            currentPage={parseInt(paginationInfo.currentPage, 10)}
            totalItems={paginationInfo.pageCount}
            pageCount={Math.ceil(
              paginationInfo.pageCount / paginationInfo.pageSize
            )}
          />
        </div>
      </div>
    </div>
  );
};

export default MainContent;
