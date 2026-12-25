// intersection of two great circles defined by p1 to p2 and p3 to p4.
// uses gcIntersectBearing

function gcIntersect(p1,p2,p3,p4)
{
   p = gcIntersectBearing(p1,bearing(p1,p2),p3,bearing(p3,p4))
   return [p, antipode(p)]
}  
   
/* examples
      
   p1 = [5,52]
   p2 = [-120,37]
   p3 = [-60,0]
   p4 = [0,70]
      
   print(gcIntersect(p1,p2,p3,p4))

*/
