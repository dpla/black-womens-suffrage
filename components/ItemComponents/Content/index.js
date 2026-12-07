import React from "react";

import MainMetadata from "./MainMetadata";
import OtherMetadata from "./OtherMetadata";
import JsonLdMarkup from "./JsonLdMarkup";
import { itemViewEvent } from "./itemEvents";

import { gtag } from "lib";

import css from "./Content.module.scss";

class Content extends React.Component {
  // items track the clickthroughs and the view for the partner
  componentDidMount() {
    gtag.event(itemViewEvent(this.props.item));
  }

  render() {
    const { item, url } = this.props;
    return (
      <div className={`section__default ${css.content}`}>
        <MainMetadata item={item} />
        <OtherMetadata item={item} />
        <JsonLdMarkup item={item} url={url} />
      </div>
    );
  }
}

export default Content;
