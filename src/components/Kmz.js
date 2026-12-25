import React from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';

// The Google Earth files in static/programs/tri-earth/kmz, as links.
const WHOLE = [['US', 'Whole country'], ['Mercury', 'Mercury'], ['Dioxins', 'Dioxins'], ['Carcinogens', 'Carcinogens'], ['US3D', '3D: by state'], ['AZ3D', '3D: Arizona']];
const PLACES = 'AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC District of Columbia,FL Florida,GA Georgia,GU Guam,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,MP Northern Mariana Islands,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,PR Puerto Rico,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VI Virgin Islands,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin'.split(',').map(s => [s.slice(0, 2), s.slice(3)]);

export default function Kmz() {
  const base = useBaseUrl('/programs/tri-earth/kmz/');
  const list = items => <ul className="files">{items.map(([id, name]) => <li key={id}><a href={`${base}TRI_${id}.kmz`} download>{name}</a></li>)}</ul>;
  return <>{list(WHOLE)}<details className="files-more"><summary>By state and territory</summary>{list(PLACES)}</details></>;
}
