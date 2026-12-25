function pow(x,p) { return Math.pow(x,p)   }
function powi(x,p){ return Math.pow(x,p)   }
function sqrt(x)  { return Math.sqrt(x)    }
function exp(x)   { return Math.exp(x)     }
function log(x)   { return Math.log(x)     }
function fabs(x)  { return Math.abs(x)     }
function floor(x) { return Math.floor(x)   }
function ceil(x)  { return Math.ceil(x)    }
function round(x) { return Math.round(x)   }

function sin(x)   { return Math.sin(x)     }
function cos(x)   { return Math.cos(x)     }
function tan(x)   { return Math.tan(x)     }

function asin(x)  { return Math.asin(x)    }
function acos(x)  { return Math.acos(x)    }
function atan(x)  { return Math.atan(x)    }
function atan2(x,y)  { return Math.atan2(x,y)    }

function sinh(x)  { return Math.sinh(x)    }
function cosh(x)  { return Math.cosh(x)    }
function tanh(x)  { return Math.tanh(x)    }

function log10(x) { return log(x)/log(10)  }
function exp10(x) { return exp(x*log(10))  }
function log2(x)  { return log(x)/log(2)   }
function exp2(x)  { return exp(x*log(2))   }

function expm1(x) { return Math.exp(x) - 1 }
function log1p(x) { return Math.log(1 + x) }

function frexp(x) {
   frexp.ex = 0;
   if (isFinite(x = +x) && x !== 0) {
      var sign = x < 0 ? -1 : 1,
      pow2 = Math.floor(1 + log(x *= sign) / log(2));
      frexp.ex = pow2;
      return sign * x / Math.pow(2, pow2);
   }
   return x;
}

function ldexp(x, exp) {
   return x * Math.pow(2, exp);
}