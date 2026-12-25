/* The new code of enhanced/spark16-option in the 68HC11 core of the simulator, against a model in C and against the FUEL16 option below it.
 *
 *   spark16_check OLD NEW PATH IDLE OPEN MAP SUM SUM_END END LIMIT LIMIT_END THRESHOLD THRESHOLD_END MAXRTD MAXRTD_END SCATTER SCATTER_ON SCATTER_OFF
 *                 TIME49 TIME49_END TIME29 TIME29_END NEAR1 NEAR2 NEAR3 NEAR4
 *
 * OLD: FUEL16 image, NEW: with the spark option. Addresses in hex.
 *   path       idle or normal spark: all pressures x all flags
 *   sum        spark of the map + table + correction: all pairs of map value and correction at and below 104.6 kPa, random tables above
 *   complete   from the map to the end of the calculation, up to 104.6 kPa and switched off the same as OLD: all pressures x speed coordinates x flags;
 *              above it with an empty table as OLD at 104.6 kPa
 *   limit      largest knock retard in the main loop and in the crank interrupt
 *   threshold  knock threshold, all average signals x speeds
 *   scatter    idle spark control allowed or not: all flags
 *   time       time from the crank edges at 49 and 29 degrees to the spark: every angle and period
 *   near       fire at once, or leave it to the output compare: four places, all times around now
 * After each piece the stack pointer must be as before and nothing but the stack and the results may be written.
 * Output per group: name, inputs, differences, mean cycles old and new, first difference. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../../emulator/hc11.h"
static u8 mem[2][65536], *m; static int wrote, any; static const u16 allowed[] = {0xF4, 0xF5, 0xF6, 0xF7, 0xF8, 0xF9, 0xFA, 0x195, 0xCA, 0xCB, 0x101A, 0x101B, 0x101E, 0x101F, 0};
u8 rd8(u16 a) { return m[a]; }
void wr8(u16 a, u8 v) { m[a] = v; if (!any && (a < 0x480 || a > 0x4E0)) { int ok = 0; for (const u16 *k = allowed; *k; k++) ok |= *k == a; if (!ok) wrote = a + 1; } }
static unsigned long long seed = 88172645463325252ull;
static unsigned rnd(void) { seed ^= seed << 13; seed ^= seed >> 7; seed ^= seed << 17; return (unsigned)(seed >> 11); }
static long n, bad; static double cyc[2]; static long cnt[2]; static char first[300]; static int depth;
#define SP0 0x4E0
static u16 y_in = 0x2345;
static Cpu run(int k, u16 pc, u16 e1, u16 e2, u8 a, int keep_xy) {
    Cpu c; memset(&c, 0, sizeof c); m = mem[k]; c.a = a; c.b = 0x5A; c.x = 0x1000; c.y = y_in; c.cc = 0xD0; c.pc = pc; c.sp = SP0; wrote = 0; int t = 0;
    for (int i = 0; c.pc != e1 && c.pc != e2; i++) { t += cpu_step(&c); if (SP0 - c.sp > depth) depth = SP0 - c.sp; if (i > 3000 || c.illegal) { fprintf(stderr, "piece at $%04X does not end, now $%04X\n", pc, c.pc); exit(2); } }
    if (c.sp != SP0 || (keep_xy && (c.x != 0x1000 || c.y != 0x2345))) wrote = -1;
    cyc[k] += t; cnt[k]++; return c; }
static Cpu go(int k, u16 pc, u16 end, u8 a, u16 y) { y_in = y; Cpu c = run(k, pc, end, end, a, 0); y_in = 0x2345; return c; }
static void test(int ok, const char *f, long a, long b, long c, long got, long want) { n++; if ((!ok || wrote) && !bad++) sprintf(first, "%s (%ld, %ld, %ld): %ld instead of %ld, stray write or register %d", f, a, b, c, got, want, wrote); }
static void report(const char *name) { printf("%s|%ld|%ld|%.0f|%.0f|%s\n", name, n, bad, cnt[0] ? cyc[0] / cnt[0] : 0, cnt[1] ? cyc[1] / cnt[1] : 0, first); n = bad = 0; cyc[0] = cyc[1] = cnt[0] = cnt[1] = 0; *first = 0; }
static u8 *B = mem[1] + 0xDCB0, *KD = mem[1] + 0xDCB0 + 15, *AD = mem[1] + 0xDCB0 + 35;                    /* switch, knock limit, signal limit, retard at 8 to 11 */
static void both(u16 a, int v) { mem[0][a] = mem[1][a] = (u8)v; }
static void pressure(int p) { both(0x464, p >> 8); both(0x465, p); both(0x8B, p > 255 ? 255 : p); }
static void w16(int k, u16 a, int v) { mem[k][a] = (u8)(v >> 8); mem[k][a + 1] = (u8)v; }
static int r16(int k, u16 a) { return mem[k][a] << 8 | mem[k][a + 1]; }
static double sat(double x) { return x > 127 ? 127 : x < -128 ? -128 : x; }
static double advance(int p, int speed) {
    double r = (p - 255) / 2 / 32., c = speed * 16 / 256.; if (r > 191 / 32.) r = 191 / 32.; int j = (int)r, q = (int)c; const signed char *t = (signed char *)AD + 17 * j + q;
    double u = t[0] * (1 - (c - q)) + t[1] * (c - q), v = t[17] * (1 - (c - q)) + t[18] * (c - q); return u + (v - u) * (r - j); }
static void result(const char *f, double low, double high, u8 got, long a, long b, long c) { int g = (signed char)got; test(g >= low - 1e-6 && g <= high + 1e-6, f, a, b, c, g, lround((low + high) / 2)); }
int main(int argc, char **argv) {
    if (argc != 27) return 2;
    for (int k = 0; k < 2; k++) { FILE *f = fopen(argv[1 + k], "rb"); if (!f || fread(mem[k] + 0x1200, 1, 60928, f) != 60928) return 2; fclose(f); }
    u16 h[27]; for (int k = 3; k < 27; k++) h[k] = (u16)strtoul(argv[k], 0, 16);
    u16 path = h[3], idle = h[4], open = h[5], map = h[6], sum = h[7], sum_end = h[8], end = h[9], lim = h[10], lim_end = h[11], thr = h[12], thr_end = h[13], mx = h[14], mx_end = h[15], sc = h[16], sc_on = h[17], sc_off = h[18];
    u8 kd0[17], ad0[119], block0[4]; memcpy(kd0, KD, 17); memcpy(ad0, AD, 119); memcpy(block0, B + 8, 4);
    if (memcmp(B, "SPARK16\1", 8) || KD[-3] != 1 || KD[-2] != 17 || KD[-1] || AD[-3] != 9 || AD[-2] != 17 || AD[-1] != 1) return 3;
    /* path */
    for (int sw = 0; sw < 2; sw++) for (int p = 0; p < 1024; p++) for (int f = 0; f < 256; f++) {
        B[8] = (u8)sw; pressure(p); both(0x65, f); Cpu o = run(0, path, idle, open, 0, 1), c = run(1, path, idle, open, 0, 1); u16 e = sw && p > 255 ? open : o.pc; test(c.pc == e, "pressure, flags, switch", p, f, sw, c.pc, e); }
    report("path");
    /* sum, at and below 104.6 kPa or switched off: every pair */
    static const int ps[] = {0, 100, 255, 300, 600};
    for (int q = 0; q < 5; q++) for (int a = 0; a < 256; a++) for (int t = 0; t < 256; t++) {
        B[8] = ps[q] < 256; pressure(ps[q]); both(0x195, (int)(rnd() & 255)); both(0x97, (int)(rnd() & 255)); both(0x8E, (int)(rnd() & 7));
        both(0xF4, t); Cpu o = run(0, sum, sum_end, sum_end, (u8)a, 0), c = run(1, sum, sum_end, sum_end, (u8)a, 0); test(c.a == o.a, "map, correction, pressure", (signed char)a, (signed char)t, ps[q], (signed char)c.a, (signed char)o.a); }
    B[8] = 1;
    for (long j = 0; j < 1500000; j++) {
        int same = j % 3 == 0;
        if (j % 50 == 0) { for (int k = 0; k < 119; k++) AD[k] = (u8)(j % 100 ? rnd() % 256 : rnd() % 60 - 60); B[10] = (u8)(rnd() % 40); B[11] = (u8)(rnd() % 128); if (j % 1000 == 0) memcpy(AD, ad0, 119); }
        int p = j % 4 ? 256 + (int)(rnd() % 440) : 256 + (int)(rnd() % 800), a = (signed char)rnd(), t = (signed char)(j % 2 ? rnd() % 41 - 20 : rnd()), w = (signed char)rnd(), s = (int)(rnd() & 255), kv = (int)(rnd() % 50);
        pressure(p); both(0x195, w); both(0x97, s); both(0x8E, kv); both(0xF4, t);
        double x = advance(p, s), sens = kv < B[10] ? (signed char)B[11] : 0, tol = 1.6;
        int base = a < w ? a : w; Cpu c = run(1, sum, sum_end, sum_end, (u8)a, 0);
        if (!same && fabs(x - sens + 128) < 3) continue;                                                          /* the limit of the retard itself, met by no real table */
        double lo = sat(sat(sat(x - tol - sens) + base) + t), hi = sat(sat(sat(x + tol - sens) + base) + t); result("map, pressure, speed coordinate", lo, hi, c.a, a, p, s); }
    memcpy(AD, ad0, 119); memcpy(B + 8, block0, 4);
    /* row values are met exactly: a table with the same number in a row */
    for (int r = 0; r < 6; r++) for (int s = 0; s < 256; s++) { for (int k = 0; k < 119; k++) AD[k] = (u8)(-5 * (k / 17)); pressure(255 + 64 * r + (r == 0)); both(0x195, 40); both(0x97, s); both(0x8E, 90); both(0xF4, 3); Cpu c = run(1, sum, sum_end, sum_end, 50, 0); test((signed char)c.a == 43 - 5 * r, "row, speed coordinate", r, s, 0, (signed char)c.a, 43 - 5 * r); }
    memcpy(AD, ad0, 119); report("sum");
    /* complete */
    for (int sw = 0; sw < 2; sw++) for (int f = 0; f < 2; f++) for (int s = 0; s < 256; s++) for (int p = 0; p < 300; p++) {
        if (p > 255 && sw) { for (int k = 0; k < 119; k++) AD[k] = 0; B[10] = 0; }
        B[8] = (u8)sw; int t = (int)(rnd() % 30) - 10; any = 1;
        for (int k = 0; k < 256; k++) if (k != 0x8B) { int v = (int)(rnd() & 255); both((u16)k, v); }
        for (int k = 0x100; k < 0x400; k++) both((u16)k, (int)(rnd() & 255));
        pressure(p); both(0x97, s); both(0x65, 0x80 | f); both(0xF4, t);
        run(0, map, end, end, 0, 0); run(1, map, end, end, 0, 0); any = 0; wrote = 0;
        if (!(p > 255 && sw && !f)) test(mem[0][0xC8] == mem[1][0xC8] && mem[0][0x195] == mem[1][0x195], "pressure, speed coordinate, flags", p, s, 2 * sw + f, (signed char)mem[1][0xC8], (signed char)mem[0][0xC8]);
        memcpy(AD, ad0, 119); memcpy(B + 8, block0, 4); }
    report("complete");
    /* limit */
    for (int sw = 0; sw < 2; sw++) for (int kl = 0; kl < 256; kl += 5) for (int p = 0; p < 700; p++) {
        B[8] = (u8)sw; B[9] = (u8)kl; pressure(p); u8 a = mem[1][0x8B];
        Cpu o = run(0, lim, lim_end, lim_end, a, 0), c = run(1, lim, lim_end, lim_end, a, 0); int e = sw && p > 255 ? kl : o.a; test(c.a == e, "main loop: pressure, limit, switch", p, kl, sw, c.a, e);
        o = run(0, mx, mx_end, mx_end, a, 0); c = run(1, mx, mx_end, mx_end, a, 0); e = sw && p > 255 ? kl : o.a; test(c.a == e, "crank interrupt: pressure, limit, switch", p, kl, sw, c.a, e); }
    memcpy(B + 8, block0, 4); report("limit");
    /* threshold */
    for (int j = 0; j < 40; j++) { if (j) for (int k = 0; k < 17; k++) KD[k] = (u8)(rnd() % (j & 1 ? 256 : 150));
        for (int s = 0; s < 256; s++) for (int av = 0; av < 256; av += 3) { int p = (int)(rnd() % 700), sw = rnd() % 8 != 0, rpm = (int)(rnd() % 230);
            B[8] = (u8)sw; pressure(p); both(0x97, s); both(0x06, av); both(0x7A, rpm); run(0, thr, thr_end, thr_end, 0, 0); run(1, thr, thr_end, thr_end, 0, 0);
            if (!sw || p < 256) test(mem[0][0xCB] == mem[1][0xCB], "as before: average, rpm / 32, pressure", av, rpm, p, mem[1][0xCB], mem[0][0xCB]);
            else { double x = s * 16 / 256.; int q = (int)x; double e = KD[q] + (KD[q + 1] - KD[q]) * (x - q) + av; if (e > 255) e = 255; test(fabs(mem[1][0xCB] - e) <= 1.1, "average, speed coordinate, pressure", av, s, p, mem[1][0xCB], lround(e)); } } }
    memcpy(KD, kd0, 17); memcpy(B + 8, block0, 4); report("threshold");
    /* scatter */
    for (int sw = 0; sw < 2; sw++) for (int q = 0; q < 5; q++) for (int f = 0; f < 256; f++) for (int g = 0; g < 256; g++) {
        B[8] = (u8)sw; pressure(ps[q]); both(0x65, f); both(0x71, g); Cpu o = run(0, sc, sc_on, sc_off, 0, 1), c = run(1, sc, sc_on, sc_off, 0, 1); u16 e = sw && ps[q] > 255 ? sc_off : o.pc; test(c.pc == e, "flags, pressure", f, g, ps[q], c.pc, e); }
    report("scatter");
    /* time */
    for (int e = 0; e < 2; e++) for (int sw = 0; sw < 2; sw++) for (int q = 1; q < 4; q++) for (int x = 0; x < 256; x++) for (int per = 128 + (int)(rnd() % 7); per < 8192; per += sw && q == 3 ? 7 : 61) {
        B[8] = (u8)sw; pressure(ps[q]); int y = per * 8 & 65535; u16 from = h[19 + 2 * e], to = h[20 + 2 * e]; Cpu o = go(0, from, to, (u8)x, (u16)y), c = go(1, from, to, (u8)x, (u16)y);
        int f = (x * 205 + 128) / 256;
        if (sw && ps[q] > 255) test(abs(c.y - (int)lround(y * f / 256.)) <= 1, "angle, period of 20 degrees, edge", x, per, e, c.y, lround(y * f / 256.)); else test(c.y == o.y, "as before: angle, period, edge", x, per, e, c.y, o.y); }
    report("time");
    /* near */
    for (int e = 0; e < 4; e++) { u16 at = h[23 + e], oc = 0x1000 + mem[0][at + 9], fire = at + 20, ok = at + 23;
        for (int sw = 0; sw < 2; sw++) for (int q = 1; q < 4; q++) for (int i = -40; i < 100; i++) for (int j = -40; j < 100; j++) {
            int t = (int)(rnd() & 65535), old = i < 60 ? i : (int)(rnd() % 32000) * (i & 1 ? 1 : -1), new = j < 60 ? j : (int)(rnd() % 32000) * (j & 1 ? 1 : -1), boost = sw && ps[q] > 255;
            B[8] = (u8)sw; pressure(ps[q]); for (int k = 0; k < 2; k++) { w16(k, 0x100E, t); w16(k, oc, t + old); w16(k, 0xF9, t + new); }
            Cpu o = run(0, at - 6, fire, ok, 0, 1), c = run(1, at - 6, fire, ok, 0, 1);
            int early = old < 0 || (old < 32 && !boost), left = old >= 0 && old < 32 && boost; u16 pc = early ? fire : left ? ok : new < (boost ? 2 : 32) ? fire : ok; int set = early || left ? old : new;
            test(c.pc == pc && r16(1, oc) == ((t + set) & 65535) && (boost || (o.pc == c.pc && r16(0, oc) == r16(1, oc))), "left before, left now, place", old, new, e, c.pc, pc); } }
    report("near");
    printf("stack|%d\n", depth);
    return 0; }
