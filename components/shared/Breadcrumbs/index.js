import React from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";

import css from "./Breadcrumbs.module.scss";

const Breadcrumbs = ({ breadcrumbs }) => (
  <div className={css.breadcrumbs}>
    {breadcrumbs.map((breadcrumb, idx) => {
      if (idx < breadcrumbs.length - 1) {
        return (
          <div className={css.breadcrumbLinkWrapper} key={`${idx}`}>
            <Link href={breadcrumb.url}>
              <div className={css.breadcrumbLink}>
                <ReactMarkdown allowedElements={["em"]} unwrapDisallowed>
                  {breadcrumb.title}
                </ReactMarkdown>
              </div>
            </Link>
          </div>
        );
      } else {
        return (
          <div className={css.activeBreadcrumb} key={`${idx}`}>
            <ReactMarkdown allowedElements={["em"]} unwrapDisallowed>
              {breadcrumb.title}
            </ReactMarkdown>
          </div>
        );
      }
    })}
  </div>
);

export default Breadcrumbs;
