// author of original JavaScript code: Chris Vennes
// (c) 2002-2009 Chris Veness
// http://www.movable-type.co.uk/scripts/latlong.html
// Licence: LGPL, without any warranty express or implied

// Port to R by Robert Hijmans
// October 2009
// version 0.1
// license GPL3

// Port to Javascript by turboperl
// November 2015

function distVincentyEllipsoid(p1, p2, a, b, f)
{
/* function distVincentyEllipsoid(p1, p2, a=6378137, b=6356752.3142, f=1/298.257223563) {
 *  Vincenty Inverse Solution of Geodesics on the Ellipsoid (c) Chris Veness 2002-2009
 * Calculate geodesic distance (in m) between two points specified by latitude/longitude 
 * (in numeric degrees) using Vincenty inverse formula for ellipsoids
 * source http://www.movable-type.co.uk/scripts/latlong-vincenty.html
 * (c) 2002-2009 Chris Veness
 * WGS-84 earth ellipsoid is default.
 *   The most accurate and widely used globally-applicable model for the earth ellipsoid is WGS-84.
 * arguments:
 *   p1  latitude/longitude of point(s), in degrees;  first one is latitude, second is longitude
 *   p2  as above
 *   a   Equatorial axis of ellipsoid
 *   b   Polar axis of ellipsoid
 *   f   Inverse flattening of ellipsoid
 
   The WGS84 ellipsoid is used by default. It is the best available global ellipsoid, 
   but for some areas other ellipsoids could be preferable, or even necessary if you 
   work with a printed map that refers to that ellipsoid. Here are parameters for some 
   commonly used ellipsoids:
   
    ellipsoid        a            b                f
    -------------    -----------  -------------    ---------------
    WGS84            6378137      6356752.3142     1/298.257223563
    GRS80            6378137      6356752.3141     1/298.257222101 
    GRS67            6378160      6356774.719      1/298.25 
    Airy 1830        6377563.396  6356256.909      1/299.3249646 
    Bessel 1841      6377397.155  6356078.965      1/299.1528434 
    Clarke 1880      6378249.145  6356514.86955    1/293.465 
    Clarke 1866      6378206.4    6356583.8        1/294.9786982 
    Internat'l 1924  6378388      6356911.946      1/297 
    Krasovsky 1940   6378245      6356863          1/298.2997381
    
    a is the 'semi-major axis'
    b is the 'semi-minor axis' of the ellipsoid
    f is the flattening. Note that f = (a-b)/a 
    more info: http://en.wikipedia.org/wiki/Reference_ellipsoid
   
   Distance value in the same units as the ellipsoid (default is meters)
   
   US Census Bureau GIS FAQ which is no longer available, so I’ve made a copy.
   http://www.movable-type.co.uk/scripts/gis-faq-5.1.html
   Thanks to Ed Williams’ Aviation Formulary for many of the formulæ.
   For miles, divide km by 1.609344
   For nautical miles, divide km by 1.852

 */
   if (isNaN(a)) a = 6378137;
   if (isNaN(b)) b = 6356752.3142;
   if (isNaN(f)) f = 1/298.257223563;
   var toRad = Math.PI / 180,
       lon1 = p1[0] * toRad,
       lat1 = p1[1] * toRad,
       lon2 = p2[0] * toRad,
       lat2 = p2[1] * toRad,
       L = (lon2-lon1),
       tanU1 = (1-f) * Math.tan(lat1),
       tanU2 = (1-f) * Math.tan(lat2)  ,
       cosU1 = 1 / Math.sqrt(1+tanU1*tanU1),
       sinU1 = tanU1 * cosU1,
       cosU2 = 1 / Math.sqrt(1+tanU2*tanU2),
       sinU2 = tanU2 * cosU2,
       lambda = L,
       iterLimit = 100;
   do {
      var sinLambda = Math.sin(lambda);
      var cosLambda = Math.cos(lambda);
      var sinSigma = Math.sqrt((cosU2*sinLambda) * (cosU2*sinLambda) +
                     (cosU1*sinU2-sinU1*cosU2*cosLambda) * (cosU1*sinU2-sinU1*cosU2*cosLambda));
      if (sinSigma==0)        // co-incident points
         return 0;  
      var cosSigma = sinU1*sinU2 + cosU1*cosU2*cosLambda;
      var sigma = Math.atan2(sinSigma, cosSigma);
      var sinAlpha = cosU1 * cosU2 * sinLambda / sinSigma;
      var cosSqAlpha = 1 - sinAlpha*sinAlpha;
      var cos2SigmaM = cosSigma - 2*sinU1*sinU2/cosSqAlpha;
      
      if (isNaN(cos2SigmaM)) cos2SigmaM = 0;  // equatorial line: cosSqAlpha=0 (§6)
      
      var C = f/16*cosSqAlpha*(4+f*(4-3*cosSqAlpha));
      var lambdaP = lambda;
      lambda = L + (1-C) * f * sinAlpha * (sigma + C*sinSigma*(cos2SigmaM+C*cosSigma*(-1+2*cos2SigmaM*cos2SigmaM)));
   } while (Math.abs(lambda-lambdaP) > 1e-12 && --iterLimit > 0);
   if (iterLimit == 0) {
      warn("distVincentyEllipsoid failed to converge");
      return NaN;  // failed to converge
   } else {
   	var uSq = cosSqAlpha * (a*a - b*b) / (b*b);
   	var A = 1 + uSq/16384*(4096+uSq*(-768+uSq*(320-175*uSq)));
   	var B = uSq/1024 * (256+uSq*(-128+uSq*(74-47*uSq)));
   	var deltaSigma = B*sinSigma*(cos2SigmaM+B/4*(cosSigma*(-1+2*cos2SigmaM*cos2SigmaM)-
                         B/6*cos2SigmaM*(-3+4*sinSigma*sinSigma)*(-3+4*cos2SigmaM*cos2SigmaM)))
      
      // initial bearing                   
      var Az = atan2(cosU2*sinLambda, cosU1*sinU2-sinU1*cosU2*cosLambda);
      // final bearing
      var revAz = atan2(cosU1*sinLambda, -sinU1*cosU2+cosU1*sinU2*cosLambda);

      // For miles, divide km by 1.609344
      // For nautical miles, divide km by 1.852
      
   	return b*A*(sigma-deltaSigma);   // meters, because a,b defined in meters
   }  
}

//print(distVincentyEllipsoid([0,0],[90,0]), gcd([0,0],[90,0],6378137));
//print(distVincentyEllipsoid([0,0],[1,1]), gcd([0,0],[1,1],6378137));
