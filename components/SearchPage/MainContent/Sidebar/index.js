import React from "react";
import Link from "next/link";
import Router from "next/router";

import Button from "components/shared/Button";
import Accordion from "components/shared/Accordion";

import {
  possibleFacets,
  mapFacetsToURLPrettified,
  prettifiedFacetMap,
  DATE_FACET_ID
} from "constants/search";

import {
  addCommasToNumber,
  dateRangeStart,
  dateRangeEnd,
  escapeForRegex,
  isDateRangeReversed,
  isValidFacetQuery,
  removeQueryParams
} from "lib";

import css from "./Sidebar.module.scss";

const FacetLink = ({ route, queryKey, termObject, disabled }) => {
  if (disabled) {
    return (
      <span className={[css.facet].join(" ")}>
        <span className={[css.facetName, css.activeFacetName].join(" ")}>
          {`${termObject.term} `}
        </span>
        <span className={css.facetCount}>
          {addCommasToNumber(termObject.count)}
        </span>
      </span>
    );
  }

  // some facet names have spaces, and we need to wrap them in " "
  const facetQuery = route.query[queryKey]
    ? [`${route.query[queryKey]}`, `"${[termObject.term]}"`].join("|")
    : `"${termObject.term}"`;

  // A term the API would reject as a filter is shown without a link.
  if (!isValidFacetQuery(facetQuery)) {
    return (
      <span className={css.facet}>
        <span className={css.facetName}>
          {`${termObject.term} `}
        </span>
        <span className={css.facetCount}>
          {addCommasToNumber(termObject.count)}
        </span>
      </span>
    );
  }

  return (
    <Link
      href={{
        pathname: route.pathname,
        query: Object.assign({}, route.query, {
          [queryKey]: facetQuery,
          page: 1
        })
      }}
      className={css.facet}
    >
      <span className={css.facetName}>
        {`${termObject.term} `}
      </span>
      <span className={css.facetCount}>
        {addCommasToNumber(termObject.count)}
      </span>
    </Link>
  );
};

const DATE_FORMATS = "YYYY, YYYY-MM or YYYY-MM-DD";

// Error message for each date input (or null when valid)
function getDateErrors(after, before) {
  const errors = { afterError: null, beforeError: null };
  if (after !== "" && !dateRangeStart(after)) {
    errors.afterError = `Enter a valid "From" date: ${DATE_FORMATS}.`;
  }
  if (before !== "" && !dateRangeEnd(before)) {
    errors.beforeError = `Enter a valid "To" date: ${DATE_FORMATS}.`;
  }
  if (isDateRangeReversed(after, before)) {
    errors.beforeError = 'Enter a "To" date on or after the "From" date.';
  }
  return errors;
}

class DateFacet extends React.Component {
  constructor(props) {
    super(props);
    const after = this.props.after || "";
    const before = this.props.before || "";
    this.state = { after, before, ...getDateErrors(after, before) };
    this.afterInput = React.createRef();
    this.beforeInput = React.createRef();
  }

  // Returning null when the values already match keeps a submitted date from
  // re-rendering twice.
  componentDidUpdate(prevProps) {
    if (
      prevProps.after === this.props.after &&
      prevProps.before === this.props.before
    ) {
      return;
    }
    const after = this.props.after || "";
    const before = this.props.before || "";
    this.setState(
      state =>
        state.after === after && state.before === before
          ? null
          : { after, before, ...getDateErrors(after, before) }
    );
  }

  // Clear a shown error once the text is fixed; new errors wait for blur
  handleText(name, value) {
    this.setState(prevState => {
      const dates = { after: prevState.after, before: prevState.before };
      dates[name] = value.trim();
      const errors = getDateErrors(dates.after, dates.before);
      return {
        ...dates,
        afterError: prevState.afterError && errors.afterError,
        beforeError: prevState.beforeError && errors.beforeError
      };
    });
  }

  validate = () => {
    this.setState(prevState =>
      getDateErrors(prevState.after, prevState.before)
    );
  };

  handleKeyDown(e) {
    if (e.keyCode === 13) {
      this.handleDateSubmit(e);
    }
  }

  handleDateSubmit(e) {
    e.preventDefault();
    const errors = getDateErrors(this.state.after, this.state.before);
    this.setState(errors);
    if (errors.afterError) {
      this.afterInput.current.focus();
      return;
    }
    if (errors.beforeError) {
      this.beforeInput.current.focus();
      return;
    }

    const dateProps = this.getDateProps();
    Router.push({
      pathname: this.props.route.pathname,
      query: Object.assign(
        {},
        removeQueryParams(this.props.route.query, ["after", "before"]),
        dateProps,
        {
          page: 1
        }
      )
    });
  }

  getDateProps() {
    let dateProps = {};
    if (this.state.after !== "") dateProps.after = this.state.after;
    if (this.state.before !== "") dateProps.before = this.state.before;
    return dateProps;
  }

  render() {
    // NOTE: this form should maybe be wrapping the entire sidebar?
    const { afterError, beforeError } = this.state;
    const formVals = Object.assign(
      {},
      removeQueryParams(this.props.route.query, ["after", "before", "page"]),
      {
        page: 1
      }
    );
    return (
      <form
        action={this.props.route.pathname}
        method="get"
        className={css.dateRangeFacet}
        onSubmit={e => this.handleDateSubmit(e)}
      >
        <label className={css.dateFacet} htmlFor="after-date">
          <span>From ({DATE_FORMATS})</span>
          <input
            id="after-date"
            type="text"
            name="after"
            value={this.state.after}
            ref={this.afterInput}
            aria-invalid={afterError ? "true" : "false"}
            aria-describedby={afterError ? "after-date-error" : undefined}
            onChange={e => this.handleText("after", e.target.value)}
            onBlur={this.validate}
            onKeyDown={e => this.handleKeyDown(e)}
          />
        </label>
        <label className={css.dateFacet} htmlFor="before-date">
          <span>To</span>
          <input
            id="before-date"
            type="text"
            name="before"
            value={this.state.before}
            ref={this.beforeInput}
            aria-invalid={beforeError ? "true" : "false"}
            aria-describedby={beforeError ? "before-date-error" : undefined}
            onChange={e => this.handleText("before", e.target.value)}
            onBlur={this.validate}
            onKeyDown={e => this.handleKeyDown(e)}
          />
        </label>
        {/* Announce new errors from one live region */}
        <div aria-live="polite">
          {afterError &&
            <p id="after-date-error" className={css.dateError}>
              {afterError}
            </p>}
          {beforeError &&
            <p id="before-date-error" className={css.dateError}>
              {beforeError}
            </p>}
        </div>
        {Object.entries(formVals).map(([k, v], index) => {
          return <input type="hidden" name={k} key={index} value={v} />;
        })}
        <Button type="secondary" className={css.dateButton} mustSubmit={true}>
          SET
        </Button>
      </form>
    );
  }
}

class Sidebar extends React.Component {
  render() {
    const { route, facets } = this.props;
    const isFacetValueInQuery = (facetKey, value) =>
      route.query[mapFacetsToURLPrettified[facetKey]] &&
      // handles case of sources with both
      // "moving image" and "image" as types
      new RegExp('"' + escapeForRegex(value) + '"').test(
        route.query[mapFacetsToURLPrettified[facetKey]]
      );
    const isDateKey = key => key.indexOf("sourceResource.date") === 0;
    // facets also carries "tags", a synthetic entry the search page injects to
    // hold the site filter. It is not browsable, and possibleFacets is already
    // the list of real ones, so reuse it rather than naming "tags" here.
    const displayable = Object.keys(facets).filter(key =>
      possibleFacets.includes(key)
    );
    // date.begin and date.end both describe the one Date accordion; the first
    // present key builds it and the other is dropped.
    const dateKey = displayable.find(isDateKey);

    const termItem = (key, i) => ({
      id: key,
      name: prettifiedFacetMap[key],
      // first two items should be expanded as well as any items
      // with an active subitem found in the query string
      active:
        i < 2 ||
        facets[key].terms.some(termObject =>
          isFacetValueInQuery(key, termObject.term)
        ),
      type: "term",
      subitems: facets[key].terms.map(termObject => ({
        id: termObject.term,
        content: (
          <FacetLink
            route={route}
            termObject={termObject}
            queryKey={mapFacetsToURLPrettified[key]}
            disabled={isFacetValueInQuery(key, termObject.term)}
          />
        )
      }))
    });

    const dateItem = key => {
      const dateProps = {};
      if (route.query.after) dateProps.after = route.query.after;
      if (route.query.before) dateProps.before = route.query.before;
      return {
        id: DATE_FACET_ID,
        name: prettifiedFacetMap[key],
        active: true,
        type: "date",
        subitems: <DateFacet route={route} {...dateProps} />
      };
    };

    // Accordion renders whatever it is handed, so drop anything with nothing to
    // show here rather than leaving holes for it to skip over.
    const items = displayable
      .map((key, i) => {
        if (key === dateKey) return dateItem(key);
        if (isDateKey(key)) return null;
        return facets[key].terms.length ? termItem(key, i) : null;
      })
      .filter(Boolean);

    return (
      <div className={css.sidebar}>
        <h2>REFINE YOUR SEARCH</h2>
        <Accordion items={items} />
      </div>
    );
  }
}

export default Sidebar;
