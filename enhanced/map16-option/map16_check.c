/* The new code of enhanced/map16-option in the 68HC11 core of the simulator, against a model in C and against the original.
 *
 *   map16_check OLD NEW LINES SensorPressure CONVERT LIVE LIVE_END SUBSTITUTE PID PID_END ON ON_GAUGE ON_BELOW ON_CUT OFF OFF_GAUGE OFF_BELOW OFF_CUT MAPHIG
 *
 * OLD: OEM Fast, NEW: with the option. Addresses in hex, LINES = number of random sensor lines. Every input of every piece, not samples:
 *   line   A/D value -> pressure: the line of the image, the original with the switch off, and random lines (slope, offset, limit)
 *   same   original sensor, switch on and off: every result as in OLD
 *   live   crank interrupt: all pairs of the two samples, value before below and above 104.6 kPa
 *   pid    PID $0B for every reading
 *   cut    fuel cut: all pressures 0..700 with all barometric values, both states, and in the range of the original against OLD
 * After each piece the stack pointer, X and Y must be as before and nothing but the stack and the result may be written.
 * Output per group: name, inputs, differences, mean cycles old and new, first difference. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../../emulator/hc11.h"
static u8 mem[2][65536], *m; static int wrote, allowed[4];
u8 rd8(u16 a) { return m[a]; }
void wr8(u16 a, u8 v) { m[a] = v; if (a < 0x480 || a > 0x4E0) { int ok = 0; for (int k = 0; k < 4; k++) ok |= allowed[k] == a; if (!ok) wrote = a + 1; } }
static unsigned long long seed = 88172645463325252ull;
static unsigned rnd(void) { seed ^= seed << 13; seed ^= seed >> 7; seed ^= seed << 17; return (unsigned)(seed >> 11); }
static long n, bad; static double cyc[2]; static long cnt[2]; static char first[300]; static int depth;
#define SP0 0x4E0
static Cpu run(int k, u16 pc, const u16 *end, int ne, u8 a, u8 b) {
    Cpu c; memset(&c, 0, sizeof c); m = mem[k]; c.a = a; c.b = b; c.x = 0x1000; c.y = 0x2345; c.cc = 0xD0; c.pc = pc; wrote = 0;
    m[SP0 - 1] = 0x0F; m[SP0] = 0xEE; c.sp = SP0 - 2; int t = 0;
    for (int i = 0; ; i++) { if (c.pc == 0x0FEE) break; int e = 0; for (int q = 0; q < ne; q++) e |= c.pc == end[q]; if (e) break; t += cpu_step(&c); if (SP0 - 2 - c.sp > depth) depth = SP0 - 2 - c.sp; if (i > 1000 || c.illegal) { fprintf(stderr, "piece at $%04X does not end\n", pc); exit(2); } }
    if (c.x != 0x1000 || c.y != 0x2345 || (c.pc == 0x0FEE ? c.sp != SP0 : c.sp != SP0 - 2)) wrote = -1;
    cyc[k] += t; cnt[k]++; return c; }
static void test(int ok, const char *f, long a, long b, long c, long got, long want) { n++; if ((!ok || wrote) && !bad++) sprintf(first, "%s (%ld, %ld, %ld): %ld instead of %ld, stray write or register %d", f, a, b, c, got, want, wrote); }
static void report(const char *name) { printf("%s|%ld|%ld|%.0f|%.0f|%s\n", name, n, bad, cnt[0] ? cyc[0] / cnt[0] : 0, cnt[1] ? cyc[1] / cnt[1] : 0, first); n = bad = 0; cyc[0] = cyc[1] = cnt[0] = cnt[1] = 0; *first = 0; }
static u8 *B = mem[1] + 0xDA20;                           /* calibration block */
static int slope, offs, top, on;
static void setline(int s, int o, int t, int sw) { slope = s; offs = o; top = t; on = sw; B[6] = (u8)sw; B[7] = (u8)(s >> 8); B[8] = (u8)s; o += 32768; B[9] = (u8)(o >> 8); B[10] = (u8)o; B[11] = (u8)(t >> 8); B[12] = (u8)t; }
static int fl(int v) { return v >= 0 ? v / 256 : -((-v + 255) / 256); }
static int press(int a) { if (!on) { int v = (a * 244 + 5596) / 256; return v > 255 ? 255 : v; } int v = fl(a * slope + offs); return v < 0 ? 0 : v > top ? top : v; }
static void w16(int k, u16 a, int v) { mem[k][a] = (u8)(v >> 8); mem[k][a + 1] = (u8)v; }
static int r16(int k, u16 a) { return mem[k][a] << 8 | mem[k][a + 1]; }
int main(int argc, char **argv) {
    if (argc != 20) return 2;
    for (int k = 0; k < 2; k++) { FILE *f = fopen(argv[1 + k], "rb"); if (!f || fread(mem[k] + 0x1200, 1, 60928, f) != 60928) return 2; fclose(f); }
    u16 h[20]; for (int k = 4; k < 20; k++) h[k] = (u16)strtoul(argv[k], 0, 16);
    long lines = atol(argv[3]); u16 sensor = h[4], conv = h[5], live = h[6], live_end = h[7], subst = h[8], pid = h[9], pid_end = h[10], *cut[2] = {h + 11, h + 15}; int high = mem[1][h[19]];
    int s0 = B[7] << 8 | B[8], o0 = (B[9] << 8 | B[10]) - 32768, t0 = B[11] << 8 | B[12], lim = B[13] << 8 | B[14];
    allowed[0] = 0x464; allowed[1] = 0x465; allowed[2] = allowed[3] = -1;
    /* line */
    for (long j = -2; j < lines; j++) {
        if (j == -2) setline(s0, o0, t0, 1); else if (j == -1) setline(s0, o0, t0, 0);
        else setline(128 + (int)(rnd() % 1920), (int)(rnd() % 65536) - 32768, j % 4 ? 256 + (int)(rnd() % 400) : 1 + (int)(rnd() % 32767), 1);
        for (int a = 0; a < 256; a++) { Cpu c = run(1, sensor, 0, 0, (u8)a, (u8)rnd()); int d = c.a << 8 | c.b; test(d == press(a), "A/D, slope, offset", a, slope, offs, d, press(a)); } }
    report("line");
    /* same */
    for (int sw = 0; sw < 2; sw++) { setline(244, 5596, 255, sw);
        for (int a = 0; a < 256; a++) {
            Cpu p = run(0, conv, 0, 0, (u8)a, 0), c = run(1, conv, 0, 0, (u8)a, 0); test(p.a == c.a, "conversion", a, sw, 0, c.a, p.a);
            for (int k = 0; k < 2; k++) mem[k][0x219] = k ? (u8)a : p.a;
            p = run(0, pid, &pid_end, 1, 0, 0); c = run(1, pid, &pid_end, 1, 0, 0); test(p.a == c.a, "PID $0B", a, sw, 0, c.a, p.a);
            p = run(0, subst, &live_end, 1, (u8)a, 0); c = run(1, subst, &live_end, 1, (u8)a, 0); test(p.a == c.a && r16(1, 0x464) == p.a, "substitute", a, sw, 0, c.a, p.a);
            for (int v = 0; v < 256; v++) { mem[0][0x82] = mem[1][0x82] = (u8)v; w16(1, 0x464, (int)(rnd() % 256));
                p = run(0, live, &live_end, 1, (u8)a, 0); c = run(1, live, &live_end, 1, (u8)a, 0); test(p.a == c.a && r16(1, 0x464) == p.a, "crank interrupt", a, v, sw, c.a, p.a); } } }
    report("same");
    /* live */
    setline(s0, o0, t0, 1);
    for (int a = 0; a < 256; a++) for (int v = 0; v < 256; v++) for (int q = 0; q < 2; q++) {
        int prev = q ? 256 + (int)(rnd() % 366) : (int)(rnd() % 256), w = press((a + v) >> 1); mem[1][0x82] = (u8)v; w16(1, 0x464, prev);
        if (w > 255 && (a >= high || v >= high)) w = prev > 255 ? prev : 255;
        Cpu c = run(1, live, &live_end, 1, (u8)a, 0); test(r16(1, 0x464) == w && c.a == (w > 255 ? 255 : w), "sample, sample before, pressure before", a, v, prev, r16(1, 0x464), w); }
    report("live");
    /* pid */
    for (int a = 0; a < 256; a++) { int w = (press(a) * 105 + 128) >> 8; if (w > 255) w = 255; mem[1][0x219] = (u8)a; Cpu c = run(1, pid, &pid_end, 1, 0, 0); test(c.a == w, "reading", a, 0, 0, c.a, w); }
    report("pid");
    /* cut */
    for (int s = 0; s < 2; s++) for (int p = 0; p <= 700; p++) for (int b = 0; b < 256; b++) {
        mem[0][0x33] = mem[1][0x33] = (u8)b; w16(1, 0x464, p); mem[1][0x8B] = mem[0][0x8B] = (u8)(p > 255 ? 255 : p);
        Cpu c = run(1, cut[s][0], cut[s] + 1, 3, 0, 0); u16 e = p > lim ? cut[s][3] : p < b ? cut[s][2] : cut[s][1]; int g = p - b > 255 ? 255 : p - b;
        test(c.pc == e && (e != cut[s][1] || c.a == g), "pressure, barometric, state", p, b, s, c.a, g);
        if (p < 256 && p <= lim) { Cpu o = run(0, cut[s][0], cut[s] + 1, 3, 0, 0); test(o.pc == c.pc && (o.pc != cut[s][1] || o.a == c.a), "against the original: pressure, barometric, state", p, b, s, c.a, o.a); } }
    report("cut");
    printf("stack|%d\n", depth);
    return 0; }
