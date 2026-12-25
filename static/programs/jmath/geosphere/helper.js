function normalizeLonRad(x) { return (x+Math.PI) % (2*Math.PI) - Math.PI }
function normalizeLonDeg(x) { return (x + 180) % 360 - 180 }
