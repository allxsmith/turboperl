// Author: turboperl
// November 2015
// version 1
// license GPL3

// Based on dist2Line.R by Robert Hijmans


function dist2Line(p,line,distfun)
{  // line is polyline or polygon of lon/lat points [P1,P2,..,Pn]
   if (typeof distfun === 'undefined')
      distfun = distHaversine;
   for (var i=0, res=[]; i<line.length-1; i++) {
      var p1 = line[i],
          p2 = line[i+1];
      // gc segment is p1,p2
      var atd1 = alongTrackDistance(p1,p2,p),
          atd2 = alongTrackDistance(p2,p1,p),
          xtd = Math.abs(dist2gc(p1,p2,p)),
          seglength = distfun(p1,p2),
          bear, pt;
      if (Math.max(atd1,atd2) <= seglength) {
         // intersection on segment, return cross track distance
         if (atd1 < atd2) {
            bear = bearing(p1,p2);
            pt = destPoint(p1,bear,atd1);
         } else {
            bear = bearing(p2,p1);
            pt = destPoint(p2,bear,atd2);
         }         
         res.push({distance:xtd, point:pt});  
      } else if (atd1 < atd2) {
         // p is nearest p1
         res.push({distance:distfun(p,p1), point:p1});
      } else {
         // p is nearest p2
         res.push({distance:distfun(p,p2), point:p2});
      }
   }
   return min(res,function(x){return x.distance});
}


/* examples

line = [[-180,-20], [-150,-10], [-140,55], [10, 0], [-140,-60)];
pnts = [[-170,0], [-75,0], [-70,-10], [-80,20], [-100,-50], [-100,-60], [-100,-40], [-100,-20], [-100,-10], [-100,0]];
d = dist2Line(pnts, line)
plot( makeLine(line), type='l')
points(line)
points(pnts, col='blue', pch=20)
points(d[,2], d[,3], col='red', pch='x')
for (i in 1:nrow(d)) lines(gcIntermediate(pnts[i,], d[i,2:3], 10), lwd=2)

*/