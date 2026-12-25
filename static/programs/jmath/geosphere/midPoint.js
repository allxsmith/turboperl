// author of original JavaScript code: Chris Vennes
// (c) 2002-2009 Chris Veness
// http://www.movable-type.co.uk/scripts/latlong.html
// Licence: LGPL, without any warranty express or implied

// Much of the above based on formulae by Ed Williams
// http://williams.best.vwh.net/avform.htm

// Port to R by Robert Hijmans
// October 2009
// version 0.1
// License GPL3

// Port to Javascript by turboperl
// November 2015


function midPoint(p1, p2)
{
// calculate midpoint of great circle line between p1 & p2.
// see http:////mathforum.org/library/drmath/view/51822.html for derivation
//  based on  http://www.movable-type.co.uk/scripts/latlong.html
// (c) 2002-2009 Chris Veness

   var toRad = Math.PI / 180,
       lon1 = p1[0] * toRad,
       lat1 = p1[1] * toRad,
       lon2 = p2[0] * toRad,
       lat2 = p2[1] * toRad,
       dLon = (lon2-lon1),

       Bx = Math.cos(lat2) * Math.cos(dLon),
       By = Math.cos(lat2) * Math.sin(dLon),

       lat = Math.atan2(Math.sin(lat1) + Math.sin(lat2), 
	                Math.sqrt((Math.cos(lat1) + Bx)*(Math.cos(lat1) + Bx) + By*By ) ),
       lon = lon1 + Math.atan2(By, Math.cos(lat1) + Bx);

   lon = (lon+Math.PI) % (2*Math.PI) - Math.PI;	
   return [lon / toRad, lat / toRad];
}


/* 
   Examples:
   
    print(midPoint([0,0],[90,90]));
   
*/