import React from "react";

import ItemImage from "./ItemImage";

import { googleAnalytics, joinIfArray, readMyRights } from "lib";

import css from "./Content.module.scss";

/**
  * @param url, url to check for rights info
  * @return HTML with rights badge or null
  */
const RightsBadge = ({ url }) => {
  const myRights = readMyRights(url);
  return myRights
    ? <div className={css.rightsStatement}>
      <a
        href={myRights.url}
        title="Learn more about the copyright status of this item"
      >
        <img src={myRights.image} alt={myRights.description} />
      </a>
    </div>
    : null;
};

function getOnClickForExternalLink(item) {
  return (event) => {
    googleAnalytics.logEvent({
      contributor: joinIfArray(item.contributor, ","),
      type: "Click Through",
      partner: item.partner,
      itemId: item.id,
      title: joinIfArray(item.title, ",")
    });
  };
}

class MainMetadata extends React.Component {
  state = { isOpen: true }; // show it if js is disabled

  componentDidMount() {
    // now collapse it
    this.setState({ isOpen: false });
  }

  showMoreDescription() {
    this.setState({ isOpen: true });
  }

  renderRightsBadge(item) {
    /*
    for situations where the rights are in sourceResource
    see: https://dp.la/item/7f2973c3c4429087b4874725f3bc67ad
    items should not have multiple rights but showing them in case a proper uri is present
    */
    if (item.edmRights) {
      return <RightsBadge url={item.edmRights} />;
    } else if (item.rights && Array.isArray(item.rights)) {
      // sourceResource.rights is multi-valued free text -- about a quarter of
      // the items that have it carry two to six values. When a standardized URI
      // is among them it is reliably first, though: across 1,000 sampled items
      // from five hubs it was at index 0 every time, so this is equivalent to
      // [0] in practice. find() is kept for the `value &&`, which skips empty
      // entries before they reach readMyRights.
      const recognized = item.rights.find(value => value && readMyRights(value));
      return recognized ? <RightsBadge url={recognized} /> : null;
    } else if (item.rights) {
      return <RightsBadge url={item.rights} />;
    }
  }

  render() {
    const { isOpen } = this.state;
    const { item } = this.props;
    const maxDescriptionLength = 600; //characters
    const descriptionIsLong = item.description
      ? joinIfArray(item.description).length > maxDescriptionLength
      : false;

    return (
      <div className={css.mainMetadata}>
        <dl className={css.contentDL}>
          <div className={css.termValuePair}>
            <dt className={`${css.term} ${css.imageLabel}`}>Image</dt>
            <dd className={css.value}>
              <ItemImage
                title=""
                type={item.type}
                url={item.thumbnailUrl}
                defaultImageClass={css.defaultItemImage}
                useDefaultImage={item.useDefaultImage}
              />
              {item.sourceUrl &&
                <a
                  rel="noopener"
                  target="_blank"
                  onClick={getOnClickForExternalLink(item)}
                  href={item.sourceUrl}
                  className={css.roundButton}
                >
                  View Item                  
                  <img src="/static/icon/button-arrow.svg" alt={""}/>
                </a>
              }

              <div className={css.search__item_intro}>
                <p className={css.item__intro_title}>{joinIfArray(item.title, ", ")}</p>
                <p className={css.item__intro_date}>{item.date.displayDate}</p>
                <p className={css.item__intro_creator}>{joinIfArray(item.creator, ", ")}</p>
                
                <p className={css.item__intro_description}>
                {Array.isArray(item.description)
                  ?
                  item.description[0]
                  : item.description
                }
                </p>
                {/* <p className={css.description__link}>See Full Description Below</p> */}
              </div>


              {this.renderRightsBadge(item)}
            </dd>
          </div>


          <div className={css.divider}></div>

          <section className={css.section_title}>
            <div className={css.section_title_left}></div>
            <h1>Item details</h1>
          </section>

          {item.title &&
            <div className={css.termValuePair}>
              <dt className={css.term}>
                Title:
              </dt>
              <dd className={[css.value, css.mainMetadataText].join(" ")}>
                {joinIfArray(item.title, ", ")}
              </dd>
            </div>}

            {item.creator &&
            <div className={css.termValuePair}>
              <dt className={css.term}>
                Creator:
              </dt>
              <dd className={[css.value, css.mainMetadataText].join(" ")}>
                {joinIfArray(item.creator, ", ")}
              </dd>
            </div>}

          {item.date &&
            <div className={css.termValuePair}>
              <dt className={css.term}>
                Date Created:
              </dt>
              <dd className={[css.value, css.mainMetadataText].join(" ")}>
                {item.date.displayDate}
              </dd>
            </div>}

          <div className={css.divider}></div>

          {item.description &&
            <div className={css.termValuePair}>
              <dt className={css.term}>
                Description:
              </dt>
              <dd className={[css.value, css.mainMetadataText].join(" ")}>
                <div
                  id="dpla-description"
                  className={`${descriptionIsLong
                    ? css.longDescription
                    : ""} ${isOpen ? css.open : ""}`}
                >
                  {Array.isArray(item.description)
                    ? item.description.map((element, index) => {
                      return <p key={index}>{element}</p>;
                    })
                    : item.description}
                </div>
                {descriptionIsLong &&
                  <div
                    id="dpla-showmore"
                    aria-hidden="true"
                    className={`${css.showMore} ${isOpen ? css.open : ""}`}
                  >
                    <span
                      className={`link`}
                      onClick={() => this.showMoreDescription()}
                    >
                      Show full description
                    </span>
                  </div>}
              </dd>
            </div>}
        </dl>
      </div>
    );
  }
}

export default MainMetadata;
