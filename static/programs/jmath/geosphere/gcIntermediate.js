// author Robert Hijmans
// October 2009
// version 0.1
// license GPL

// Port to Javascript by turboperl
// November 2015

function gcIntermediate(p1, p2, n, addStartEnd)
{
// Intermediate points on a great circle
// source: http://williams.best.vwh.net/avform.htm

   if (isNaN(n)) n = 50;
   n = Math.max(Math.round(n), 1);
   if (typeof addStartEnd == 'undefined') addStartEnd=false;
   
// The two points cannot be antipodal ( i.e. lat1+lat2=0 and abs(lon1-lon2)=pi) because then the route is undefined. 
   if (antipodal(p1, p2)) {
      warn("gcIntermediate failed. Antipodal.");
      return rep([NaN,NaN], n);
   }
   if (p1[0]==p2[0] && p1[1]==p2[1]) {
      return rep(p1,n);
   }
	
   var toRad = Math.PI / 180,
       lon1 = p1[0] * toRad,
       lat1 = p1[1] * toRad,
       lon2 = p2[0] * toRad,
       lat2 = p2[1] * toRad,
       d = distHaversine(p1, p2, 1),
       f,A,B,x,y,z,lat,lon;
   for (var i=1, res=[]; i<=n; i++) {
      f = i/(n+1);
      A = Math.sin((1-f)*d) / Math.sin(d);
      B = Math.sin(f*d) / Math.sin(d);
      x = A*Math.cos(lat1)*Math.cos(lon1) +  B*Math.cos(lat2)*Math.cos(lon2);
      y = A*Math.cos(lat1)*Math.sin(lon1) +  B*Math.cos(lat2)*Math.sin(lon2);
      z = A*Math.sin(lat1)                +  B*Math.sin(lat2);
      lat = Math.atan2(z,Math.sqrt(1-z*z)) / toRad;
      lon = Math.atan2(y,x) / toRad;
      res.push([lon,lat]);
   }
      
   if (addStartEnd) {
      res.push(p2);
      res.unshift(p1);
   }
   
   return res;
}

// gcIntermediates([38,-71],[39,-70],10,true).forEach(function(e){print(e)});


function gcIntermediatePoint(p1, p2, f)
{
// Intermediate point on a great circle between p1,p2
// source: http://williams.best.vwh.net/avform.htm
   
// The two points cannot be antipodal ( i.e. lat1+lat2=0 and abs(lon1-lon2)=pi) because then the route is undefined. 
   if (antipodal(p1, p2)) {
      warn("gcIntermediate failed. Antipodal.");
      return NaN;
   }
   if (p1[0]==p2[0] && p1[1]==p2[1]) {
      return p1;
   }
	
   var toRad = Math.PI / 180,
       lon1 = p1[0] * toRad,
       lat1 = p1[1] * toRad,
       lon2 = p2[0] * toRad,
       lat2 = p2[1] * toRad,
       d = distHaversine(p1, p2, 1),
       f,A,B,x,y,z,lat,lon;
   A = Math.sin((1-f)*d) / Math.sin(d);
   B = Math.sin(f*d) / Math.sin(d);
   x = A*Math.cos(lat1)*Math.cos(lon1) +  B*Math.cos(lat2)*Math.cos(lon2);
   y = A*Math.cos(lat1)*Math.sin(lon1) +  B*Math.cos(lat2)*Math.sin(lon2);
   z = A*Math.sin(lat1)                +  B*Math.sin(lat2);
   lat = Math.atan2(z,Math.sqrt(1-z*z));
   lon = Math.atan2(y,x);
   return [lon / toRad, lat / toRad];
}