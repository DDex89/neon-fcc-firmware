#pragma once
// Crank and cam signal of the 1995 Neon (neon95.csv) for a generator with open-drain outputs, such as ECU-Test-Bench.
// neon95::sample(p): p = tenths of a crank degree, 0..7199, 0 = a TDC. Bit 0: crank transistor conducts, bit 1: cam transistor
// conducts. A conducting transistor pulls the line low. Same interface as engine::sample of ECU_Test_Bench_Alpha/engine.h.
#include <stdint.h>
namespace neon95 {
inline uint8_t sample(int p) {
  p %= 7200; if (p < 0) p += 7200;
  const int g = p % 1800, group = p / 1800;                                             // one group of four pulses before every TDC
  bool crank = group % 2 ? g >= 510 && g < 1110 : g >= 1050 && g < 1110;                // first pulse: 60 degrees before every second TDC, else 6
  for (int e = 1310; e <= 1710; e += 200) crank |= g >= e - 60 && g < e;                // falling edges 49, 29 and 9 degrees before TDC, the first at 69
  const bool cam = (p >= 500 && p < 2000) || (p >= 4100 && p < 6200);                   // windows of 150 and 210 degrees
  return (crank ? 0 : 1) | (cam ? 0 : 2);
}
}
