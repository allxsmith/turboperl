// author Robert Hijmans
// July 2010
// version 0.1
// license GPL

// based on suggstions by Michael Orion
// http://sci.tech-archive.net/Archive/sci.math/2005-09/msg04691.html


// Port to Javascript by turboperl
// November 2015
// modified by turboperl Nov 2015: dropped r because it does not affect phi, or theta

function randomCoordinates(n) {
   var z,t,r,x,y,theta,phi,lat,lon;
   for (var i=0, a=[]; i<n; i++) {

      z = Math.random() * 2 - 1;
      t = Math.random() * 2 * Math.PI;
      x = Math.cos(t);
      y = Math.sin(t);

      theta = Math.acos(z);
      phi = Math.atan2(y,x);

      lat = theta * 180 / Math.PI - 90;
      lon = phi * 180 / Math.PI;
      a.push([lon,lat]);
   }
   return a;
}


/* examples

randomCoordinates(100).forEach(function(p){print(p[0].toFixed(5),p[1].toFixed(5))});

*/
