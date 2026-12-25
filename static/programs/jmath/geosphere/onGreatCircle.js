// Author: Robert J. Hijmans
// based on Dr. Rick's advice at:
// http://mathforum.org/library/drmath/view/66114.html
// August 2010
// version 1
// license GPL3

// Port to Javascript by turboperl
// November 2015

// Port to Javascript by turboperl
// November 2015


function onGreatCircle(p1, p2, p3)
{  // is p3 an intermediate point on a great circle defined by p1 and p2?
   var toRad = Math.PI / 180,
       lon1 = p1[0] * toRad,
       lat1 = p1[1] * toRad,
       lon2 = p2[0] * toRad,
       lat2 = p2[1] * toRad,
       lon  = p3[0] * toRad,
       lat  = p3[1] * toRad,
       newlat = Math.atan((Math.sin(lat1)*Math.cos(lat2)*Math.sin(lon-lon2) - 
                  Math.sin(lat2)*Math.cos(lat1)*Math.sin(lon-lon1)) / (Math.cos(lat1)*Math.cos(lat2)*Math.sin(lon1-lon2))),
       res = Math.abs(newlat - lat) < 0.0001,
       meridian = (p1[1]==p2[1] && p1[1]==p3[1]);
       if (meridian) res = true;
   return res;
}

