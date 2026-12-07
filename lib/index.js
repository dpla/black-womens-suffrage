// Files marked [sync] are duplicated in dpla-frontend/lib/ and should be kept
// in sync manually. When improving a [sync] file here, apply the same change
// there, and vice versa. readMyRights.js: this repo adopted dpla-frontend's
// constants/rights.js wholesale, so the CC fast-path that needs fully-versioned
// keys applies here too. It differs in one line -- the version substitution
// copies the map entry instead of mutating it. dpla-frontend has not taken
// that fix yet; apply it there before re-syncing this file.
//
// [sync]: addCommasToNumber.js, endsWith.js, extractItemId.js,
//         getDefaultThumbnail.js, getItemThumbnail.js, joinIfArray.js,
//         readMyRights.js, removeEndPunctuation.js, removeQueryParams.js,
//         searchNav.js, truncateString.js

import getDefaultThumbnail from "./getDefaultThumbnail";
import getItemThumbnail from "./getItemThumbnail";
import joinIfArray from "./joinIfArray";
import addCommasToNumber from "./addCommasToNumber";
import splitAndURIEncodeFacet from "./splitAndURIEncodeFacet";
import escapeForRegex from "./escapeForRegex";
import removeQueryParams from "./removeQueryParams";
import truncateString from "./truncateString";
import addLinkInfoToResults from "./addLinkInfoToResults";
import removeEndPunctuation from "./removeEndPunctuation";
import readMyRights from "./readMyRights";
import * as gtag from "./gtag";
import buildGaEvent, { GA_EVENTS } from "./buildGaEvent";
import clickThroughLinkProps from "./clickThroughLinkProps";
import { dateRangeStart, dateRangeEnd, isDateRangeReversed } from "./dateRange";
import getDataProviderName from "./getDataProviderName";
import isValidFacetQuery from "./isValidFacetQuery";
import { isBalanced } from "./balancing.mjs";

export {
    getDefaultThumbnail,
    getItemThumbnail,
    splitAndURIEncodeFacet,
    joinIfArray,
    addCommasToNumber,
    escapeForRegex,
    removeQueryParams,
    truncateString,
    addLinkInfoToResults,
    removeEndPunctuation,
    readMyRights,
    gtag,
    buildGaEvent,
    GA_EVENTS,
    clickThroughLinkProps,
    dateRangeStart,
    dateRangeEnd,
    isDateRangeReversed,
    getDataProviderName,
    isValidFacetQuery,
    isBalanced
}

