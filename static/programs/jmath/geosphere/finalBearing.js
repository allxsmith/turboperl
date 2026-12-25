// Robert Hijmans
// October 2009
// version 0.1
// Licence: GPL3

// Port to Javascript by turboperl
// November 2015

function finalBearing(p1, p2)
{
	var b = bearing(p2, p1)
	return (b+180) % 360;
}

/* examples

print('bearing:',bearing([10,10],[20,20]));
print('final:',finalBearing([10,10],[20,20]));

*/

