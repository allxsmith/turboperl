/* Name of package */
var PACKAGE = "cephes";

/* Version number of package */
var VERSION = "2.7";

// Constant definitions for math error conditions
var DOMAIN     =1 /* argument domain error */
var SING       =2 /* argument singularity */
var OVERFLOW   =3 /* overflow range error */
var UNDERFLOW  =4 /* underflow range error */
var TLOSS      =5 /* total loss of precision */
var PLOSS      =6 /* partial loss of precision */
var EDOM       =33
var ERANGE     =34

// The default size IEEE parameters are as follows.  
var MACHEP =  1.11022302462515654042E-16;       // 2**-53
var MAXLOG =  7.09782712893383996843E2;         // log(2**1024)
var MINLOG = -7.08396418532264106224E2;         // log(2**-1022)
var MAXNUM =  1.7976931348623158E308;           // 2**1024
var MAXGAM = 34.84425627277176174;

// The global symbols for mathematical constants are
var PI     =  3.14159265358979323846;           // pi
var PIO2   =  1.57079632679489661923;           // pi/2
var PIO4   =  7.85398163397448309616E-1;        // pi/4
var SQRT2  =  1.41421356237309504880;           // sqrt(2)
var SQRTH  =  7.07106781186547524401E-1;        // sqrt(2)/2
var LOG2E  =  1.4426950408889634073599;         // 1/log(2)
var SQ2OPI =  7.9788456080286535587989E-1;      // sqrt( 2/pi )
var LOGE2  =  6.93147180559945309417E-1;        // log(2)
var LOGSQ2 =  3.46573590279972654709E-1;        // log(2)/2
var THPIO4 =  2.35619449019234492885;           // 3*pi/4
var TWOOPI =  6.36619772367581343075535E-1;     // 2/pi
var EUL    =  0.57721566490153286061            // Eulers number

