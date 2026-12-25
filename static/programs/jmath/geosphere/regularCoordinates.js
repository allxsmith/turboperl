// author Robert Hijmans
// July 2010
// version 0.1
// license GPL

// Based on pascal code by Nils Haeck, simdesign.nl
// http://mathforum.org/kb/message.jspa?messageID=3985660&tstart=0

// Port to Javascript by turboperl
// November 2015

function regularCoordinates(N)
{
   N = round(N);
   if (N < 1) {
      warn('aborted, N should be >= 1');
      return null;
   }
// subdivision angle
   var beta = 0.5 * Math.PI / N;
// line segment length
   var A = 2 * Math.sin(beta/2);
// endcap
   var points = [];
   points.push([0, 0,  1]);
   points.push([0, 0, -1]);
// rings
   for (var i=1; i<=N; i++) {
      var R = Math.sin(i * beta),
          Z = Math.cos(i * beta),
          M = Math.round(R * 2 * Math.PI / A);
   	for (var j=0; j<M; j++) {
         var Alpha = j/M * 2 * Math.PI,
             X = Math.cos(Alpha) * R,
             Y = Math.sin(Alpha) * R;
         points.push([X, Y, Z]);
         if (i != N)
            points.push([X, Y, -Z]);
   	}
   }
   
   for (var i=0,latlon=[]; i<points.length; i++) {
      var r = Math.sqrt(points[i].ss()),
          theta = Math.acos(points[i][2] / r),
          phi = Math.atan2(points[i][1], points[i][0]),
          lat = theta * 180 / Math.PI - 90,
          lon = phi * 180 / Math.PI;
      latlon.push([lon,lat]);
   }
   return latlon;
}

