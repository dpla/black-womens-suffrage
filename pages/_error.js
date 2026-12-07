import * as Sentry from "@sentry/nextjs";

import React from "react";

import Custom404 from "./404";
import Custom500 from "./500";

const CustomError = ({ statusCode }) =>
  statusCode === 404 ? <Custom404 /> : <Custom500 />;

CustomError.getInitialProps = async (context) => {
  await Sentry.captureUnderscoreErrorException(context);

  let statusCode;

  if (context?.res) {
    statusCode = context.res.statusCode;
    context.res.setHeader(
      "Cache-Control",
      "max-age=0, private, no-cache, no-store, must-revalidate",
    );
    if (statusCode >= 500) {
      const path = context.asPath?.split("?")[0] ?? "-";
      console.error(`[unhandled-error] ${statusCode} ${path}`);
    }
  } else if (context?.err) {
    statusCode = context.err.statusCode;
  } else {
    statusCode = 500;
  }

  return { statusCode };
};

export default CustomError;
