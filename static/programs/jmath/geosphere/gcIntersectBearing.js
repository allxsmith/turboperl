
/*
 author Chris Veness
 based on formulae by Ed Willians
 
Intersecting radials

Now how to compute the latitude, lat3, and longitude, lon3 of an
intersection formed by the crs13 true bearing from point 1 and the crs23
true bearing from point 2:
*/

function gcIntersectBearing(p1,crs13,p2,crs23)
{
   var toRad = Math.PI / 180,
       lon1 = p1[0] * toRad,
       lat1 = p1[1] * toRad,
       lon2 = p2[0] * toRad,
       lat2 = p2[1] * toRad;
       
   crs13 *= toRad;
   crs23 *= toRad;
   
   var dlat = lat2-lat1;
   var dlon = lon2-lon1;
   var dst12 = 2*Math.asin(sqrt(Math.sin(dlat/2)*Math.sin(dlat/2) + Math.cos(lat1)*Math.cos(lat2)*Math.sin(dlon/2)*Math.sin(dlon/2)));
   var tha = Math.acos((Math.sin(lat2)-Math.sin(lat1)*Math.cos(dst12))/(Math.sin(dst12)*Math.cos(lat1)));
   var thb = Math.acos((Math.sin(lat1)-Math.sin(lat2)*Math.cos(dst12))/(Math.sin(dst12)*Math.cos(lat2)));
   if (Math.sin(dlon)>0) {
      var crs12=tha;
      var crs21=2*Math.PI-thb;
   } else {
      var crs12=2*Math.PI-tha;
      var crs21=thb;
   }
   var a1 = crs13 - crs12;
   var a2 = crs21 - crs23;
   
   if (Math.sin(a1)==0 && Math.sin(a2)==0) // infinite solutions
      return null;
   if (Math.sin(a1)*Math.sin(a2)<0)         // ambiguous solution
      return null;
   
   var a3=Math.acos(-Math.cos(a1)*Math.cos(a2)+Math.sin(a1)*Math.sin(a2)*Math.cos(dst12));
   var dst13=Math.atan2(Math.sin(dst12)*Math.sin(a1)*Math.sin(a2),Math.cos(a2)+Math.cos(a1)*Math.cos(a3));
   
   var lat3=Math.asin(Math.sin(lat1)*Math.cos(dst13)+Math.cos(lat1)*Math.sin(dst13)*Math.cos(crs13));
   
   var dl13=Math.atan2(Math.sin(crs13)*Math.sin(dst13)*Math.cos(lat1),Math.cos(dst13)-Math.sin(lat1)*Math.sin(lat3));
   
   lon3=lon1 + dl13;
         
   return [lon3 / toRad, lat3 / toRad];
}
   
/* examples
   
   print(gcIntersectBearing([0.2545,51.8853],100.55,[2.5735,49.0034],32.44))
   
   p1 = [5,52]
   p2 = [-120,37]
   p3 = [-60,0]
   p4 = [0,70]
   
   from bearing import bearing
   
   print(gcIntersectBearing(p1,bearing(p1,p2),p3,bearing(p3,p4)))
   
*/