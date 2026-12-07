// GA4 drops any parameter value longer than this.
// https://support.google.com/analytics/answer/9267744
const PARAM_VALUE_MAX = 100;

export const trackingId = () => process.env.NEXT_PUBLIC_GA_TRACKING_ID;

// A build with no measurement ID loads no gtag and sends nothing.
const invokeGtag = (...args) => {
  if (!trackingId()) return;
  window.gtag(...args);
};

const isBlank = (value) =>
  value === undefined || value === null || value === "";

// Cut to the limit.
// Do not leave half of a surrogate pair.
const clip = (value) =>
  String(value)
    .slice(0, PARAM_VALUE_MAX)
    .replace(/[\uD800-\uDBFF]$/, "");

const clipParams = (params) =>
  Object.fromEntries(
    Object.entries(params)
      .filter(([, value]) => !isBlank(value))
      .map(([key, value]) => [key, clip(value)]),
  );

// https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications
// One page_view per client-side navigation.
// The first load's page_view comes from the config call in pages/_app.js.
// Turn off history-based page views in the property's Enhanced Measurement.
// With them on, GA4 counts each navigation twice.
export const pageview = ({ url, title }) => {
  invokeGtag("event", "page_view", {
    page_title: title,
    page_location: url,
  });
};

// https://developers.google.com/analytics/devguides/collection/ga4/events
// Takes the shape from buildGaEvent.
// GA4 drops blank fields.
// Each parameter needs a custom dimension in GA4 Admin to show in reports.
export const event = ({ name, params }) => {
  invokeGtag("event", name, clipParams(params));
};
