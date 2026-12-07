import React from "react";


import BWSHead from "components/BWSHead";
import MainLayout from "components/MainLayout";
import BreadcrumbsModule from "components/ItemComponents/BreadcrumbsModule";
import SearchResultsNav from "components/ItemComponents/SearchResultsNav";
import BreadcrumbJsonLd from "components/shared/BreadcrumbJsonLd";
import Content from "components/ItemComponents/Content";
import MaintainerBanner from "components/shared/MaintainerBanner";
import AutoRetryNotice from "components/shared/AutoRetryNotice";

import {
  getDataProviderName,
  joinIfArray,
  getItemThumbnail,
  truncateString,
} from "lib";
import {
  safeFetch,
  isUpstreamUnavailable,
  markUpstreamUnavailable,
  cancelBodies,
  safeJson,
} from "lib/safeFetch";
import { DPLA_ITEM_ID_REGEX } from "constants/items";
import { SITE_URL } from "constants/site";

import css from "components/ItemComponents/itemComponent.module.scss";

const ItemDetail = ({url, item, pageDescription, errorState, retryAfter}) => {
  if (errorState || !item) {
    return (
      <MainLayout>
        <BWSHead pageTitle="Item unavailable | DPLA" />
        <MaintainerBanner />
        <div className="container">
          <div className={css.errorMessage}>
            <p>This item couldn&apos;t be loaded. Please try again.</p>
            {retryAfter != null && <AutoRetryNotice retryAfter={retryAfter} />}
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <BWSHead
        pageTitle={`${joinIfArray(item.title, ", ")} | DPLA`}
        pageDescription={pageDescription}
        pageImage={item.thumbnailUrl}
        canonicalUrl={url}
      />
      <SearchResultsNav />
      <BreadcrumbsModule
        breadcrumbs={[
          { title: "All items", url: { pathname: "/search" } },
          { title: joinIfArray(item.title), search: "" },
        ]}
        route={url}
      />
      <BreadcrumbJsonLd
        breadcrumbs={[
          { title: "All items", url: "/search" },
          { title: joinIfArray(item.title) },
        ]}
      />

      <MaintainerBanner />

      <div className={`container ${css.contentWrapper}`}>
         {/* Keyed so prev/next navigation remounts it:
             sends item_view and re-checks the image for each item. */}
         <Content key={item.id} item={item} url={url} />
         <div className={css.faveAndCiteButtons}>
           <div className={css.metadataLinks}>
             <h2>Metadata</h2>
             <ul>
               <li><a href={`/item/${item.id}.raw`}>Original record</a></li>
               <li><a href={`/item/${item.id}.json`}>Enriched JSON-LD</a></li>
             </ul>
           </div>
         </div>
      </div>

    </MainLayout>
  );
};

export async function getServerSideProps(context) {
  const itemId = context.params.itemId;
  if (typeof itemId !== "string" || !DPLA_ITEM_ID_REGEX.test(itemId)) {
    return { notFound: true };
  }
  const url = `${SITE_URL}/item/${itemId}`;
  const apiVersion = process.env.API_VERSION || "v2";
  const apiRes = await safeFetch(
    `${process.env.API_URL}/${apiVersion}/items/${encodeURIComponent(itemId)}?api_key=${process.env.API_KEY}`,
    { headers: { "DPLA-INTERNAL-ACCESS": process.env.DPLA_INTERNAL_ACCESS } }
  );
  // Real upstream outage (rate-limited or server error): retryable 503 error page.
  if (isUpstreamUnavailable(apiRes) || apiRes.status === 429) {
    const retryAfter = await markUpstreamUnavailable(context.res, apiRes);
    return { props: { url, item: null, errorState: true, retryAfter } };
  }
  if (!apiRes.ok) {
    console.error(`[Item] API request failed: ${apiRes.status} ${apiRes.statusText}`);
    await cancelBodies(apiRes);
    // Client 4xx (404/410/400): item not available — 404 page, not 5xx (see #149).
    return { notFound: true };
  }
  const json = await safeJson(apiRes);
  if (!Array.isArray(json?.docs)) {
    const retryAfter = await markUpstreamUnavailable(context.res, apiRes);
    return { props: { url, item: null, errorState: true, retryAfter } };
  }

  const doc = json.docs[0];
  if (!doc) {
    return { notFound: true };
  }
  const thumbnailUrl = getItemThumbnail(doc);
  const date = doc.sourceResource.date &&
    Array.isArray(doc.sourceResource.date)
    ? doc.sourceResource.date[0]
    : doc.sourceResource.date;
  const language = doc.sourceResource.language &&
      (Array.isArray(doc.sourceResource.language)
    ? doc.sourceResource.language.map(lang => {
        return lang?.name;
      }).filter(Boolean)
    : doc.sourceResource.language) || "";
  const { originalRecord, ...strippedDoc } = doc;

  const descriptionText = joinIfArray(doc.sourceResource.description, " ");
  const typeText = doc.sourceResource.type
    ? `, a ${joinIfArray(doc.sourceResource.type, ", ")}`
    : "";
  const providerText = doc.provider?.name ? ` from ${doc.provider.name}` : "";
  const pageDescription = descriptionText
    ? truncateString(descriptionText, 155)
    : truncateString(
        `${joinIfArray(doc.sourceResource.title, ", ")}${typeText}${providerText}`,
        155
      );
  return { props : {
    url,
    pageDescription,
    item: Object.assign({}, doc.sourceResource, {
      id: doc.id,
      thumbnailUrl,
      contributor: getDataProviderName(doc.dataProvider) ?? "",
      intermediateProvider: doc.intermediateProvider ? doc.intermediateProvider : "",
      date: date ? date : "",
      language: language ? language : "",
      partner: doc.provider?.name ?? "",
      sourceUrl: doc.isShownAt,
      useDefaultImage: !doc.object,
      edmRights: doc.rights ? doc.rights : "",
      doc: strippedDoc,
      originalRecord
    })
  } };
};
export default ItemDetail;
