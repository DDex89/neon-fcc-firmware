/* The new code of enhanced/rise16-option in the 68HC11 core of the simulator, against a model in C and against the SPARK16 image below it.
 *
 *   rise16_check OLD NEW PREPARE PREPARE_END NEUTRAL PUBLISH MAPMIN DELTA DUTY
 *
 * OLD: SPARK16 image, NEW: with the option. Addresses in hex.
 *   neutral   up to 104.6 kPa: the filter takes the filtered MAP of the original, no correction: every value
 *   combine   filter, lead, limit and the new factor: random tables, pressures, filter values, coolant temperatures, factors,
 *             pulse widths and speeds: no addition beyond the limit of the injectors less 6 %
 *   prepare   the whole piece of the main loop: up to 104.6 kPa, switched off or with a row of zeros the same factor as OLD
*   duty      fuel cut at the limit of the injectors: without an addition as OLD, with it as OLD would decide for the pulse without it
 *   delta     the place that no longer writes IdleRpmDelta: same registers, carry and decision as OLD (the other flags are set anew at both ends)
 * After each piece the stack pointer must be as before and nothing but the stack and the results may be written.
 * Output per group: name, inputs, differences, mean cycles old and new, first difference. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../../emulator/hc11.h"
static u8 mem[2][65536], *m; static int wrote; static const u16 allowed[] = {0x1BE, 0x1BF, 0x1EE, 0x466, 0x467, 0x452, 0xF9, 0xFA, 0};
u8 rd8(u16 a) { return m[a]; }
void wr8(u16 a, u8 v) { m[a] = v; if (a < 0x480 || a > 0x4E0) { int ok = 0; for (const u16 *k = allowed; *k; k++) ok |= *k == a; if (!ok) wrote = a + 1; } }
static unsigned long long seed = 88172645463325252ull;
static unsigned rnd(void) { seed ^= seed << 13; seed ^= seed >> 7; seed ^= seed << 17; return (unsigned)(seed >> 11); }
static long n, bad; static double cyc[2]; static long cnt[2]; static char first[300]; static int depth;
#define SP0 0x4E0
static Cpu run(int k, u16 pc, u16 e1, u16 e2, int d, int y) {
    Cpu c; memset(&c, 0, sizeof c); m = mem[k]; c.a = (u8)(d >> 8); c.b = (u8)d; c.x = 0x1000; c.y = (u16)y; c.cc = 0xD0; c.pc = pc; c.sp = SP0; wrote = 0; int t = 0;
    for (int i = 0; c.pc != e1 && c.pc != e2; i++) { t += cpu_step(&c); if (SP0 - c.sp > depth) depth = SP0 - c.sp; if (i > 3000 || c.illegal) { fprintf(stderr, "piece at $%04X does not end, now $%04X\n", pc, c.pc); exit(2); } }
    if (c.sp != SP0) wrote = -1;
    cyc[k] += t; cnt[k]++; return c; }
static void test(int ok, const char *f, long a, long b, long c, long got, long want) { n++; if ((!ok || wrote) && !bad++) sprintf(first, "%s (%ld, %ld, %ld): %ld instead of %ld, stray write or register %d", f, a, b, c, got, want, wrote); }
static void report(const char *name) { printf("%s|%ld|%ld|%.0f|%.0f|%s\n", name, n, bad, cnt[0] ? cyc[0] / cnt[0] : 0, cnt[1] ? cyc[1] / cnt[1] : 0, first); n = bad = 0; cyc[0] = cyc[1] = cnt[0] = cnt[1] = 0; *first = 0; }
static u8 *B = mem[1] + 0xDE50, *TC = mem[1] + 0xDE50 + 14, *GN = mem[1] + 0xDE50 + 26;                    /* switch at 7, largest addition at 8, smallest lag at 9 */
static void w16(int k, u16 a, int v) { mem[k][a] = (u8)(v >> 8); mem[k][a + 1] = (u8)v; }
static int r16(int k, u16 a) { return mem[k][a] << 8 | mem[k][a + 1]; }
static void pressure(int p) { for (int k = 0; k < 2; k++) { w16(k, 0x464, p); mem[k][0x8B] = (u8)(p > 255 ? 255 : p); } }
static double row(const u8 *t, int cool) { double x = cool / 32.; int j = (int)x; return t[j] + (t[j + 1] - t[j]) * (x - j); }
int main(int argc, char **argv) {
    if (argc != 10) return 2;
    for (int k = 0; k < 2; k++) { FILE *f = fopen(argv[1 + k], "rb"); if (!f || fread(mem[k] + 0x1200, 1, 60928, f) != 60928) return 2; fclose(f); }
    u16 h[10]; for (int k = 3; k < 10; k++) h[k] = (u16)strtoul(argv[k], 0, 16);
    u16 prep = h[3], prep_end = h[4], neutral = h[5], publish = h[6], delta = h[8]; int min0 = mem[1][h[7]], dc = mem[1][0xDB28] << 8 | mem[1][0xDB29]; u8 b0[35]; memcpy(b0, B, 35);
    if (memcmp(B, "RISE16\1", 7) || TC[-3] != 1 || TC[-2] != 9 || TC[-1] || GN[-3] != 1 || GN[-2] != 9 || GN[-1]) return 3;
    /* neutral */
    for (int v = 0; v < 65536; v++) { w16(1, 0x83, v); w16(1, 0x1BE, (int)(rnd() & 65535)); Cpu c = run(1, neutral, publish, publish, (int)(rnd() & 65535), 0x2345); test((c.a << 8 | c.b) == 0 && r16(1, 0x1BE) == v >> 2, "filtered MAP x 256", v, 0, 0, r16(1, 0x1BE), v >> 2); }
    report("neutral");
    /* combine */
    for (long j = 0; j < 1500000; j++) {
        if (j % 40 == 0) { for (int k = 0; k < 9; k++) { TC[k] = (u8)(j % 80 ? 1 + rnd() % 60 : rnd() % 256); GN[k] = (u8)(j % 120 ? rnd() % 120 : rnd() % 256); } B[8] = (u8)(j % 200 ? 60 + rnd() % 100 : rnd() % 256); w16(1, 0xDE59, j % 120 ? (int)(rnd() % 1000) : (int)(rnd() % 60000)); if (j % 4000 == 0) memcpy(B + 8, b0 + 8, 27); }
        int sw = j % 17 != 0, p = 250 + (int)(rnd() % (j % 5 ? 420 : 774)), f = j % 3 ? p * 64 - (int)(rnd() % 6000) : (int)(rnd() % 65536), cool = (int)(rnd() & 255), d = 128 + (int)(rnd() % 500), y = 128 + (int)(rnd() % 500), share = (int)(rnd() % (j % 7 ? 60 : 256)), rpm = (int)(rnd() % 230), pw = j % 2 ? (int)((0.3 + (rnd() % 1000) / 1000.) * dc * 256 / (rpm + 1)) : (int)(rnd() % 16000); if (f < 0) f = 0; if (pw > 65535) pw = 65535;
        B[7] = (u8)sw; pressure(p); w16(1, 0x1BE, f); mem[1][0x90] = (u8)cool; mem[0][0x90] = (u8)cool; mem[1][0x1EE] = (u8)share; mem[1][0x7A] = (u8)rpm; w16(1, 0x9A, pw);
        Cpu o = run(0, publish - 4, publish - 1, publish - 1, d, y), c = run(1, publish - 4, publish - 1, publish - 1, d, y); int before = o.a << 8 | o.b, got = c.a << 8 | c.b, filter = r16(1, 0x1BE);
        double lag = p * 64. - f, w = row(TC, cool), g = row(GN, cool);
        if (!sw) { test(got == before && filter == f, "switched off: pressure, factor", p, before, 0, got, before); continue; }
        double step = lag * w / 256, tf = fabs(lag) / 256 * 1.01 + 1.01; test(fabs(filter - (f + step)) <= tf, "filter: pressure, value before, coolant", p, f, cool, filter, lround(f + step));
        double use = lag - r16(1, 0xDE59); if (use < 0) use = 0;
        double part = use * g / 256 / ((p - min0) * 16.) * 256, tol = lag >= 0 ? use / 256 / ((p - min0) * 16.) * 256 * 1.01 + 1.1 : 0; double lo = part - tol, hi = part + tol; if (lo < 0) lo = 0; if (lo > B[8]) lo = B[8]; if (hi > B[8]) hi = B[8];
        int duty = (pw * rpm + 128) >> 8; double room = duty ? dc * (1 + share / 256.) / duty * 256 - 272 : 1e9; if (duty <= dc / 2) room = 1e9; if (room < 0) room = 0;                      /* limit of the injectors */
        if (lo > room - 2.1) lo = room < 2.1 ? 0 : room - 2.1;
        if (hi > room + 1.1) hi = room + 1.1;
        if (part > room) part = room;
        test((lag >= 0 || mem[1][0x1EE] == 0) && got >= before * (1 + lo / 256) - 1 && got <= before * (1 + hi / 256) + 1, "factor: pressure, filter, coolant", p, f, cool, got, lround(before * (1 + (part > B[8] ? B[8] : part) / 256))); }
    memcpy(B, b0, 35); report("combine");
    /* prepare */
    for (int way = 0; way < 3; way++) for (long j = 0; j < 200000; j++) {
        int p = way ? (int)(rnd() % 1024) : (int)(rnd() % 256), baro = 150 + (int)(rnd() % 106), sp = (int)(rnd() & 255), mf = (int)(rnd() & 255), cool = (int)(rnd() & 255), f = (int)(rnd() & 65535), mp = (int)(rnd() & 65535);
        B[7] = way != 1; if (way == 2) memset(GN, 0, 9); pressure(p); for (int k = 0; k < 2; k++) { mem[k][0x33] = (u8)baro; mem[k][0x97] = (u8)sp; mem[k][0x90] = (u8)cool; w16(k, 0x1BE, f); w16(k, 0x83, mp); w16(k, 0x466, (int)(rnd() & 65535)); }
        run(0, prep, prep_end, prep_end, mf << 8, 0x2345); run(1, prep, prep_end, prep_end, mf << 8, 0x2345); test(r16(0, 0x466) == r16(1, 0x466) && mem[0][0x452] == mem[1][0x452] && (way || mem[1][0x1EE] == 0), "pressure, coolant, way", p, cool, way, r16(1, 0x466), r16(0, 0x466)); }
    memcpy(B, b0, 35); report("prepare");
    /* duty */
    for (long j = 0; j < 600000; j++) {
        int share = j % 4 ? (int)(rnd() % 256) : 0, rpm = 1 + (int)(rnd() % 230), limit = share ? (dc * (256 + share) + 128) >> 8 : dc, pw = j % 3 ? limit * 256 / rpm + (int)(rnd() % 101) - 50 : (int)(rnd() % 20000), p = j % 5 ? 256 + (int)(rnd() % 300) : (int)(rnd() % 300); if (pw < 0) pw = 0; if (pw > 65535) pw = 65535;
        pressure(p); for (int k = 0; k < 2; k++) { w16(k, 0x9A, pw); mem[k][0x7A] = (u8)rpm; } mem[1][0x1EE] = (u8)share; u16 stop = 0xFFF0; for (int k = 0; k < 2; k++) { w16(k, SP0 + 1, stop); }
        Cpu c[2]; for (int k = 0; k < 2; k++) { Cpu q; memset(&q, 0, sizeof q); m = mem[k]; q.x = 0x1357; q.y = 0x2345; q.cc = 0xD0; q.pc = h[9]; q.sp = SP0; wrote = 0; for (int i = 0; q.pc != stop && i < 3000; i++) cnt[k] += 0, cyc[k] += cpu_step(&q); cnt[k]++; if (q.x != 0x1357 || q.y != 0x2345 || q.sp != SP0 + 2) wrote = -1; c[k] = q; }
        int from = mem[1][0xDB2A] << 8 | mem[1][0xDB2B], e = p <= from || (pw * rpm + 128) / 256 < limit; test((c[1].cc & 1) == e && (share || (c[0].cc & 1) == e), "pulse, rpm / 32, addition", pw, rpm, share, c[1].cc & 1, e); }
    report("duty");
    /* delta */
    for (long j = 0; j < 400000; j++) { int a = (int)(rnd() & 65535), b = j % 3 ? (a + (int)(rnd() % 200) - 100) & 65535 : (int)(rnd() & 65535), hist = mem[0][delta - 2] << 8 | mem[0][delta - 1]; for (int k = 0; k < 2; k++) { w16(k, 0x7A, a); w16(k, (u16)hist, b); w16(k, 0x1BE, 0x1234); }
        Cpu o = run(0, delta - 5, delta + 5, delta + 10, 0, 0x2345), c = run(1, delta - 5, delta + 5, delta + 10, 0, 0x2345); test(o.pc == c.pc && o.a == c.a && o.b == c.b && (o.cc & 1) == (c.cc & 1) && r16(1, 0x1BE) == 0x1234, "speed, speed before", a, b, 0, c.pc, o.pc); }
    report("delta");
    printf("stack|%d\n", depth);
    return 0; }
