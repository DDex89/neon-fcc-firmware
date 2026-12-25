/* The new code of enhanced/fuel16-option in the 68HC11 core of the simulator, against a model in C and against the MAP16 option below it.
 *
 *   fuel16_check OLD NEW CALCULATE PRODUCT PRODUCT_END CORRECT CORRECT_END PREPARE PREPARE_END ENRICH ENRICH_FULL ENRICH_PART
 *                ON ON_GAUGE ON_BELOW ON_CUT OFF OFF_GAUGE OFF_BELOW OFF_CUT MAPMIN DFPART BARO BARO_END UP_TIME DOWN_TIME BARO_HIGH
 *
 * OLD: MAP16 image, NEW: with the fuel option. Addresses in hex.
 *   product  (pressure - MAPMIN) x DFPART: all pressures 0..1023, all DFPART, several MAPMIN, switch on and off
 *   correct  base pulse x prepared factor: limits and random values
 *   prepare  factor from both tables, against interpolation in floating point: all pressures, random tables, speeds, barometric pressures
 *   enrich   which enrichment is taken, B kept
 *   cut      fuel cut by injector duty, and otherwise the same decision as OLD
 *   whole    the complete calculation: up to 255 counts the same result as OLD, all pressures x all speed coordinates; above it against the formula
 *   baro     barometric pressure while running: the same as OLD, but not raised above 104.6 kPa or above the given speed
 * After each piece the stack pointer must be as before and nothing but the stack and the results may be written.
 * Output per group: name, inputs, differences, mean cycles old and new, first difference. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../../emulator/hc11.h"
static u8 mem[2][65536], *m; static int wrote; static const u16 allowed[] = {0x466, 0x467, 0x452, 0xA1, 0xA2, 0xF9, 0xFA, 0x96, 0x33, 0x67, 0x81, 0};
u8 rd8(u16 a) { return m[a]; }
void wr8(u16 a, u8 v) { m[a] = v; if (a < 0x480 || a > 0x4E0) { int ok = 0; for (const u16 *k = allowed; *k; k++) ok |= *k == a; if (!ok) wrote = a + 1; } }
static unsigned long long seed = 88172645463325252ull;
static unsigned rnd(void) { seed ^= seed << 13; seed ^= seed >> 7; seed ^= seed << 17; return (unsigned)(seed >> 11); }
static long n, bad; static double cyc[2]; static long cnt[2]; static char first[300]; static int depth;
#define SP0 0x4E0
static Cpu run(int k, u16 pc, const u16 *end, int ne, u8 a, u8 b, int keep_xy) {
    Cpu c; memset(&c, 0, sizeof c); m = mem[k]; c.a = a; c.b = b; c.x = 0x1000; c.y = 0x2345; c.cc = 0xD0; c.pc = pc; c.sp = SP0; wrote = 0; int t = 0;
    for (int i = 0; ; i++) { int e = 0; for (int q = 0; q < ne; q++) e |= c.pc == end[q]; if (e) break; t += cpu_step(&c); if (SP0 - c.sp > depth) depth = SP0 - c.sp; if (i > 3000 || c.illegal) { fprintf(stderr, "piece at $%04X does not end, now $%04X\n", pc, c.pc); exit(2); } }
    if (c.sp != SP0 || (keep_xy && (c.x != 0x1000 || c.y != 0x2345))) wrote = -1;
    cyc[k] += t; cnt[k]++; return c; }
static void test(int ok, const char *f, long a, long b, long c, long got, long want) { n++; if ((!ok || wrote) && !bad++) sprintf(first, "%s (%ld, %ld, %ld): %ld instead of %ld, stray write or register %d", f, a, b, c, got, want, wrote); }
static void report(const char *name) { printf("%s|%ld|%ld|%.0f|%.0f|%s\n", name, n, bad, cnt[0] ? cyc[0] / cnt[0] : 0, cnt[1] ? cyc[1] / cnt[1] : 0, first); n = bad = 0; cyc[0] = cyc[1] = cnt[0] = cnt[1] = 0; *first = 0; }
static void w16(int k, u16 a, int v) { mem[k][a] = (u8)(v >> 8); mem[k][a + 1] = (u8)v; }
static int r16(int k, u16 a) { return mem[k][a] << 8 | mem[k][a + 1]; }
static u8 *B = mem[1] + 0xDB20, *PR = mem[1] + 0xDB20 + 15, *VE = mem[1] + 0xDB20 + 27;      /* switch at 7, limit at 8, its pressure at 10, cells of both tables */
static void pressure(int p) { for (int k = 0; k < 2; k++) { w16(k, 0x464, p); mem[k][0x8B] = (u8)(p > 255 ? 255 : p); } }
static double cell(const u8 *t, int k, int sg) { return sg ? (signed char)t[k] : t[k]; }
static double factor(int p, int baro, int speed) {                                            /* what the main loop should prepare */
    if (p < 256) return 1;
    double x = (p - baro) / 2 / 32., r = (p - 255) / 2 / 32., c = speed * 16 / 256.; if (x > 255 / 32.) x = 255 / 32.; if (r > 191 / 32.) r = 191 / 32.;
    int i = (int)x, j = (int)r, q = (int)c;
    double a = cell(PR, i, 0) + (cell(PR, i + 1, 0) - cell(PR, i, 0)) * (x - i);
    double u = cell(VE, 17 * j + q, 1) * (1 - (c - q)) + cell(VE, 17 * j + q + 1, 1) * (c - q), v = cell(VE, 17 * j + 17 + q, 1) * (1 - (c - q)) + cell(VE, 17 * j + 18 + q, 1) * (c - q);
    return (1 + a / 256) * (1 + (u + (v - u) * (r - j)) / 256); }
int main(int argc, char **argv) {
    if (argc != 28) return 2;
    for (int k = 0; k < 2; k++) { FILE *f = fopen(argv[1 + k], "rb"); if (!f || fread(mem[k] + 0x1200, 1, 60928, f) != 60928) return 2; fclose(f); }
    u16 h[28]; for (int k = 3; k < 28; k++) h[k] = (u16)strtoul(argv[k], 0, 16);
    u16 calc = h[3], prod = h[4], prod_end = h[5], corr = h[6], corr_end = h[7], prep = h[8], prep_end = h[9], enr = h[10], *cut[2] = {h + 13, h + 17}, mapmin = h[21], dfpart = h[22];
    int lim = B[8] << 8 | B[9], from = B[10] << 8 | B[11], min0 = mem[1][mapmin], df0 = mem[1][dfpart]; u8 pr0[9], ve0[119]; memcpy(pr0, PR, 9); memcpy(ve0, VE, 119);
    if (memcmp(B, "FUEL16\1", 7) || PR[-3] != 1 || PR[-2] != 9 || PR[-1] || VE[-3] != 9 || VE[-2] != 17 || VE[-1] != 1) return 3;
    static const int mins[] = {0, 13, 22, 200, 255};
    /* product */
    for (int sw = 1; sw >= 0; sw--) for (int q = 0; q < 5; q++) for (int df = 0; df < 256; df++) for (int p = 0; p < 1024; p += sw ? 1 : 7) {
        for (int k = 0; k < 2; k++) { mem[k][mapmin] = (u8)mins[q]; mem[k][dfpart] = (u8)df; } B[7] = (u8)sw; pressure(p);
        int e = sw ? p : p > 255 ? 255 : p; e = e > mins[q] ? e - mins[q] : 0; e *= df; if (e > 65535) e = 65535;
        Cpu c = run(1, prod, &prod_end, 1, 0, 0, 0); test((c.a << 8 | c.b) == e, "pressure, DFPART, MAPMIN", p, df, mins[q], c.a << 8 | c.b, e);
        if (q == 1 && df == df0 && p < 256) { Cpu o = run(0, prod, &prod_end, 1, 0, 0, 0); test(o.a == c.a && o.b == c.b, "against MAP16: pressure", p, 0, 0, c.a << 8 | c.b, o.a << 8 | o.b); } }
    for (int k = 0; k < 2; k++) { mem[k][mapmin] = (u8)min0; mem[k][dfpart] = (u8)df0; }
    report("product");
    /* correct */
    for (long j = 0; j < 400000; j++) {
        int p = j % 3 ? 256 + (int)(rnd() % 400) : (int)(rnd() % 256), base = j % 5 ? (int)(rnd() % 12000) : (int)(rnd() % 65536), f = j % 7 ? 128 + (int)(rnd() % 500) : 256, sw = j % 11 != 0, t = (int)(rnd() & 255);
        B[7] = (u8)sw; pressure(p); w16(1, 0x466, f - 256); mem[1][0x9E] = (u8)t;
        long e = sw && p > 255 ? ((long)base * f + 128) >> 8 : base; if (e > 65535) e = 65535;
        Cpu c = run(1, corr, &corr_end, 1, (u8)(base >> 8), (u8)base, 0); test(r16(1, 0xA1) == e && c.a == t, "base, factor, pressure", base, f, p, r16(1, 0xA1), e); }
    report("correct");
    /* prepare */
    for (int j = 0; j < 400; j++) {
        if (j) { for (int k = 0; k < 9; k++) PR[k] = (u8)(k * (rnd() % 32)); for (int k = 0; k < 119; k++) VE[k] = (u8)(j & 1 ? rnd() % 60 - 30 : rnd() % 201 - 100); }
        for (int p = 0; p < 1024; p += j % 4 ? 5 : 1) {
            int baro = 150 + (int)(rnd() % 106), sp = (int)(rnd() & 255), sw = rnd() % 16 != 0, mf = (int)(rnd() & 255);
            B[7] = (u8)sw; pressure(p); mem[1][0x33] = (u8)baro; mem[1][0x97] = (u8)sp; w16(1, 0x466, (int)(rnd() & 65535));
            Cpu c = run(1, prep, &prep_end, 1, (u8)mf, 0, 0); (void)c; int got = r16(1, 0x466); if (got > 32767) got -= 65536; double e = sw ? 256 * factor(p, baro, sp) - 256 : 0;
            test((p < 256 || !sw ? got == 0 : fabs(got - e) < 3) && mem[1][0x452] == mf, "pressure, barometric, speed coordinate", p, baro, sp, got, lround(e)); } }
    memcpy(PR, pr0, 9); memcpy(VE, ve0, 119); report("prepare");
    /* enrich */
    for (int sw = 0; sw < 2; sw++) for (int p = 0; p < 1024; p++) for (int f = 0; f < 256; f++) {
        B[7] = (u8)sw; pressure(p); mem[1][0x65] = (u8)f; int b = (int)(rnd() & 255); Cpu c = run(1, enr, h + 11, 2, 0, (u8)b, 1); u16 e = (sw && p > 255) || (f & 1) ? h[11] : h[12]; test(c.pc == e && c.b == b, "pressure, flags, switch", p, f, sw, c.pc, e); }
    report("enrich");
    /* cut */
    for (long j = 0; j < 1500000; j++) {
        int s = j & 1, sw = j % 13 != 0, p = j % 3 ? 250 + (int)(rnd() % 40) : (int)(rnd() % 700), baro = 150 + (int)(rnd() % 106), pw = (int)(rnd() % 14000), r = (int)(rnd() % 220);
        for (int k = 0; k < 2; k++) { mem[k][0x33] = (u8)baro; mem[k][0x9A] = (u8)(pw >> 8); mem[k][0x9B] = (u8)pw; mem[k][0x7A] = (u8)r; } B[7] = (u8)sw; pressure(p);
        Cpu o = run(0, cut[s][0], cut[s] + 1, 3, 0, 0, 1), c = run(1, cut[s][0], cut[s] + 1, 3, 0, 0, 1); int full = sw && p > from && (pw * r + 128) / 256 >= lim;
        test(full ? c.pc == cut[s][3] : c.pc == o.pc && (c.pc != cut[s][1] || c.a == o.a), "pressure, pulse, rpm / 32", p, pw, r, c.pc, full ? cut[s][3] : o.pc); }
    report("cut");
    /* whole */
    for (int sw = 0; sw < 2; sw++) for (int sp = 0; sp < 256; sp++) for (int p = 0; p < (sw ? 660 : 256); p++) {
        B[7] = (u8)sw; pressure(p); for (int k = 0; k < 2; k++) { mem[k][0x97] = (u8)sp; mem[k][0x33] = 247; mem[k][0x9E] = 50; } w16(1, 0x466, 0);
        if (p < 256) { run(0, calc, &corr_end, 1, 0, 0, 0); run(1, calc, &corr_end, 1, 0, 0, 0); test(r16(0, 0xA1) == r16(1, 0xA1) && mem[0][0x96] == mem[1][0x96], "against MAP16: pressure, speed coordinate", p, sp, sw, r16(1, 0xA1), r16(0, 0xA1)); }
        else { pressure(255); run(0, calc, &corr_end, 1, 0, 0, 0); double top = r16(0, 0xA1) / (double)((255 - min0) * df0); pressure(p);
            run(1, prep, &prep_end, 1, 254, 0, 0); run(1, calc, &corr_end, 1, 0, 0, 0); double e = top * (p - min0) * df0 * factor(p, 247, sp);
            test(fabs(r16(1, 0xA1) - e) < e * 0.006 + 2, "above 104.6 kPa: pressure, speed coordinate", p, sp, sw, r16(1, 0xA1), lround(e)); } }
    report("whole");
    /* baro */
    u8 br0 = B[146], t0[2][2] = {{mem[0][h[25]], mem[0][h[26]]}, {mem[1][h[25]], mem[1][h[26]]}};
    for (long j = 0; j < 1500000; j++) {
        int sw = j % 9 != 0, br = j % 7 ? j % 7 == 1 ? 255 : 48 : (int)(rnd() % 256), p = j % 3 ? (int)(rnd() % 256) : (int)(rnd() % 700), base = p < 256 && j % 4 ? p + (int)(rnd() % 21) - 10 : (int)(rnd() % 256);
        int baro = base < 0 ? 0 : base > 254 ? 254 : base, rpm = (int)(rnd() % 256), tm = (int)(rnd() % (j & 8 ? 256 : 4)), tps = (int)(rnd() % 256), up = j % 5 ? 1 : (int)(rnd() % 256), down = j % 5 ? j % 5 < 3 ? 1 : 64 : (int)(rnd() % 256);
        B[7] = (u8)sw; B[146] = (u8)br; pressure(p);
        for (int k = 0; k < 2; k++) { mem[k][0x33] = (u8)baro; mem[k][0x7A] = (u8)rpm; mem[k][0x81] = 0; mem[k][0x8A] = (u8)tps; mem[k][0x67] = 0x40; mem[k][0x71] = 0; mem[k][h[25]] = 0; mem[k][h[26]] = 0; }
        u8 lo = mem[0][h[27] + 1], hi = mem[0][h[27]]; mem[0][h[27]] = 255; mem[0][h[27] + 1] = 0; run(0, h[23], h + 24, 1, 0, 0, 0); int higher = mem[0][0x33] == baro + 1; mem[0][h[27]] = hi; mem[0][h[27] + 1] = lo;   /* does it want to go up */
        for (int k = 0; k < 2; k++) { mem[k][0x33] = (u8)baro; mem[k][0x81] = (u8)tm; mem[k][h[25]] = (u8)up; mem[k][h[26]] = (u8)down; }
        run(0, h[23], h + 24, 1, 0, 0, 0); run(1, h[23], h + 24, 1, 0, 0, 0); int keep = sw && br != 255 && higher && (p > 255 || rpm >= br), e = keep ? baro : mem[0][0x33], et = keep ? 1 : mem[0][0x81];
        test(mem[1][0x33] == e && mem[1][0x81] == et, "pressure, stored value, rpm / 32", p, baro, rpm, mem[1][0x33], e); }
    for (int k = 0; k < 2; k++) { mem[k][h[25]] = t0[k][0]; mem[k][h[26]] = t0[k][1]; } B[146] = br0; report("baro");
    printf("stack|%d\n", depth);
    return 0; }
