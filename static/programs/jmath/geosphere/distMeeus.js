// R code by Robert Hijmans
// based on Java script code by
// Stephen R. Schmitt (copyright, 2004)

// http://web.archive.org/web/20070108024032/http://home.att.net/~srschmitt/script_greatcircle.html

// algorithm taken from "Astronomical Algorithms" by Jean Meeus

// Port to Javascript by turboperl
// November 2015

function distMeeus(p1, p2, a, f) {

   if (isNaN(a)) a=6378137;
   if (isNaN(f)) f=1/298.257223563;
   var toRad = Math.PI / 180,
       lon1 = p1[0] * toRad,
       lat1 = p1[1] * toRad,
       lon2 = p2[0] * toRad,
       lat2 = p2[1] * toRad,
       F = (lat1 + lat2) / 2,
		 G = (lat1 - lat2) / 2,
		 L = (lon1 - lon2) / 2,
		 sinG2 = Math.sin(G) * Math.sin(G),
		 cosG2 = Math.cos(G) * Math.cos(G),
		 sinF2 = Math.sin(F) * Math.sin(F),
		 cosF2 = Math.cos(F) * Math.cos(F),
		 sinL2 = Math.sin(L) * Math.sin(L),
		 cosL2 = Math.cos(L) * Math.cos(L),
		 S = sinG2 * cosL2 + cosF2 * sinL2,
		 C = cosG2 * cosL2 + sinF2 * sinL2,
		 w = Math.atan( Math.sqrt( S/C ) ),
		 R = Math.sqrt( S*C )/w,
		 D = 2 * w * a,
		 H1 = (3*R - 1)/(2*C),
		 H2 = (3*R + 1)/(2*S),
		 dist = D*( 1 + f*H1*sinF2*cosG2 - f*H2*cosF2*sinG2 );
   // remove NaN for when p1==p2
	if (isNaN(R)) dist = 0;

	return dist;
}

