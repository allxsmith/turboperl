import React from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';

export default function Shot({src, caption}) {
  return (
    <figure className="shot">
      <img src={useBaseUrl(src)} alt={caption} loading="lazy" />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
