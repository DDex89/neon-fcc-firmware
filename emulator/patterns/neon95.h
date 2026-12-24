#pragma once
// Crank and cam signal of the 1995 Neon (neon95.csv) for a generator with open-drain outputs.
// neon95::sample(p): p = tenths of a crank degree, 0 = a TDC. Bit 0: crank line high, bit 1: cam line high. Where the bit is 0 the
// transistor has to conduct and pull the line low. ECU-Test-Bench has the same function built in since firmware pat.1 (PROFILE FCC).
//
// Correction of 25 December 2026: the first version of this file had both bits inverted. Do not use it.
#include <stdint.h>
namespace neon95 {
constexpr int early = 11;                      // the falling edge after the 60 degree pulse comes 1.1 degrees early
inline uint8_t sample(int p) {
  p %= 7200; if (p < 0) p += 7200;
  bool crank = false;
  for (int group = 0; group < 4; group++)      // four pulses before every TDC, falling edges 69, 49, 29 and 9 degrees before it
    for (int n = 0; n < 4; n++) {
      const bool wide = n == 0 && !(group & 1);
      const int width = wide ? 600 : 60, start = group * 1800 - 690 + n * 200 - (wide ? early : 0) - width;
      crank |= (p - start + 14400) % 7200 < width;
    }
  const bool cam = (p >= 500 && p < 2000) || (p >= 4100 && p < 6200);
  return (crank ? 1 : 0) | (cam ? 2 : 0);
}
}
