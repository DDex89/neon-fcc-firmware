/* FCC engine controller simulator: 68HC11 core (hc11.h), the on-chip peripherals that the firmware uses, the external
 * I/O device at $0400, the companion chip on the SPI bus, the output driver chip, and a simple engine with sensors.
 * It runs an unmodified ROM image from reset. See emulator/README.md for what is modelled and what is assumed.
 * SPDX-License-Identifier: MIT */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include "hc11.h"

#define EHZ 2000000.0
static u8 mem[65536], covered[65536], rom_ok[65536];
static u64 now;                       /* E cycles since power-up */
static Cpu cpu;

/* ---------------------------------------------------------------- on-chip registers */
#define REG(o) mem[0x1000 + (o)]
enum { PORTA = 0, PORTD = 8, OC1M = 0xC, OC1D = 0xD, TIC1 = 0x10, TIC2 = 0x12, TIC3 = 0x14, TOC1 = 0x16, TCTL1 = 0x20, TCTL2 = 0x21,
       TMSK1 = 0x22, TFLG1 = 0x23, TMSK2 = 0x24, TFLG2 = 0x25, PACTL = 0x26, PACNT = 0x27, SPCR = 0x28, SPSR = 0x29, SPDR = 0x2A,
       BAUD = 0x2B, SCCR2 = 0x2D, SCSR = 0x2E, SCDR = 0x2F, ADCTL = 0x30, ADR1 = 0x31, BPROT = 0x35, OPTION = 0x39, COPRST = 0x3A, PPROG = 0x3B, HPRIO = 0x3C };
static u64 oc_at[5], tof_at, cop_at, spi_done, adc_start, tx_done, rx_at, next_evt;
static int adc_busy, cop_armed, spif, tx_busy, rx_full;
static u8 spi_rx, rx_byte, pin_a;     /* pin_a: levels of port A as seen from outside */
static u64 pa_gate_from;
static double pa_gate_frac;
static u8 ee[512]; static int ee_addr = -1; static u8 ee_data;

static inline u16 tcnt(void) { return (u16)(now >> 2); }
static void resched(void);

/* ---------------------------------------------------------------- statistics */
static u64 n_ins, i_since; static int i_masked; static double max_imask; static u16 max_imask_pc, imask_pc;
static u16 min_sp = 0xFFFF, min_sp_pc; static u64 loop_last; static double loop_max; static u64 n_loops, n_irq[21], n_cop, n_ill, n_reset;
static u64 cop_last; static double cop_gap_max; static u16 loop_pc, loop2_pc;
static u64 bad_write[64]; static int n_bad; static u16 bad_addr[64], bad_pc[64];
static u8 written[0x1000]; static int uninit_n; static u16 uninit_addr[64], uninit_pc[64];

/* ---------------------------------------------------------------- scenario inputs and engine state */
static double in_key, in_starter, in_tps, in_gear, in_ac, in_amb = 20, in_baro = 100, in_knock, in_knockadv, in_brake, in_heat = 1, in_clutch, in_grade, in_speed = -1, in_o2mode, in_bat, in_rpm = -1, in_fault_cam, in_iso, in_tpsv = -1, in_mapv = -1, in_ectv = -1, in_iatv = -1, in_ambv = -1, in_fuel = 50, in_fuelv = -1, in_drvfault, in_linkfault, in_maph = -1, in_cruisev = -1, in_vss = 4971, in_ps, in_linkwait = 20, in_egr, in_purge, in_catdead, in_o2lag = 0.04, in_heaterfault, egr_kpa, o2temp[2];
static double rpm, map_kpa = 100, ect = 20, iat = 20, vbat = 12.4, lambda_ = 1, o2v = 0.45, o2v2 = 0.45, speed_kmh, theta, run_s;
static double o2_line[64]; static int o2_pos;
static double in_widestep = 1 / 12., in_wide0 = 0.5, in_wide5, in_widev = -1, in_widedelay = 0.15, in_widepin = 8, wide_v;       /* wideband sensor instead of the upstream one (pin 8) or the downstream one (pin 7): lambda at 0 and at 5 V */
static double map_gain, map_offs;             /* -m: straight MAP sensor line, A/D counts per kPa and at 0 kPa, for images with a wider range */
static u8 inv_map[256], inv_hot[256], inv_cold[256], inv_amb[256]; static int have_inv;
static double inj_open_until[4]; static double fuel_us[4], fuel_last[4]; static int inj_n[4], inj_double[4], inj_total;
static double spark_adv[2] = {NAN, NAN}; static double coil_on_at[2]; static double dwell_ms[2]; static int spark_n[2], coil_lvl[2];
static double adv_meas = NAN, torque; static int misfires, events; static int ais_phase = -1; static double ais_pos = 0;
static double fuel_g, dist_m; static double coil_sat_ms = 3.2;
static double last_plant; static double next_edge_deg; static int edge_ix; static u64 edge_at, plant_at, vss_at = ~0ull; static double vss_phase;
static int cam_lvl, crank_lvl;
static FILE *evt;
static double in_noasd;                   /* 1: pin 42 gets no voltage when the ASD relay is switched on (nothing connected) */
static u8 io[64]; static u64 link_ready; static int link_last, link_n; static u8 link_rx[5]; static u8 link_reg_prev; static u8 sw_inputs, ee_hi, ee_lo, link_err; static u8 drv_latch = 0xEB;
static u8 out_ee, out_ef, p58_off, p58_on, r48; static int ccd_tx_n; static u64 ccd_ids[256]; static u8 ccd_in[8][3]; static int ccd_in_n;
static u8 txlog[65536]; static int txn; static u8 rxq[4096]; static int rxn, rxp; static u64 rx_next; static double rx_gap = 0.018;       /* a scan tool waits for the echo of every byte */
static double cooltgt;

static double sec(void) { return now / EHZ; }
static double servo;                   /* throttle opening made by the cruise servo, % */
static double thr(void) { return in_tps > servo ? in_tps : servo; }

#define PWUS 4.0                      /* one count of the pulse width registers in microseconds, see README */
static double dead_us(double v) {     /* injector dead time over battery voltage: the BATOFF curve at 16 us per count */
    static const double x[5] = {6.1, 9.1, 12.1, 14.2, 15.9}, y[5] = {3008, 1728, 976, 720, 560};
    if (v <= x[0]) return y[0]; for (int k = 0; k < 4; k++) if (v < x[k + 1]) return y[k] + (y[k + 1] - y[k]) * (v - x[k]) / (x[k + 1] - x[k]); return y[4]; }

static u8 clamp8(double v) { return v <= 0 ? 0 : v >= 255 ? 255 : (u8)(v + 0.5); }

/* key-off heater test: with the test load on (OutputBits2 bit 3) a cold sensor, which has a high resistance, reads a higher voltage */
static double o2_load(int k) { return out_ee & 8 ? 0.4 + 2.5 * (1 - o2temp[k]) : 0; }

/* analogue inputs, raw A/D value */
static int wide_at(int pin) { return (in_widev >= 0 || in_wide5 > 0) && in_widepin == pin; }
static u8 adc_in(int ch) {
    int sel = io[0] & 3; double t;
    switch (ch) {
    case 0: if (in_mapv >= 0) return clamp8(in_mapv * 51); if (map_gain > 0) return clamp8((map_kpa + egr_kpa) * map_gain + map_offs); return inv_map[clamp8((map_kpa + egr_kpa) * 256 / 105)];
    case 1: return clamp8(vbat * 16);
    case 2: return wide_at(8) ? clamp8((in_widev >= 0 ? in_widev : wide_v) * 51) : clamp8((o2v + o2_load(0)) * 51);
    case 3: return clamp8(20 + in_knock + (in_knockadv > 0 && !isnan(adv_meas) && adv_meas > in_knockadv ? 60 + 15 * (adv_meas - in_knockadv) : 0));   /* knock grows with the spark beyond knockadv */
    case 4: if (sel == 0) { if (in_ectv >= 0) return clamp8(in_ectv * 51); t = ect + 128; return (io[0] & 0x80) ? inv_cold[clamp8(t)] : inv_hot[clamp8(t)]; }
            if (sel == 2) return clamp8((in_fuelv >= 0 ? in_fuelv : vbat / 14.1 * (3.25 - 0.026 * in_fuel)) * 51);   /* fuel level sensor, fed from the battery: empty = high */
            return 0;
    case 5: if (sel == 0) { if (in_iatv >= 0) return clamp8(in_iatv * 51); t = iat + 128; return (pin_a & 0x40) ? inv_cold[clamp8(t)] : inv_hot[clamp8(t)]; }
            if (sel == 1) return wide_at(7) ? clamp8((in_widev >= 0 ? in_widev : wide_v) * 51) : clamp8((o2v2 + o2_load(1)) * 51);
            if (in_ambv >= 0) return clamp8(in_ambv * 51); return inv_amb[clamp8(in_amb + 128)];
    case 6: if (in_tpsv >= 0) return clamp8(in_tpsv * 51); return clamp8((0.72 + thr() / 100 * 3.5) * 51);
    default: if (in_cruisev >= 0) return clamp8(in_cruisev * 51); return 0xF8;                                                       /* cruise switches: no button */
    } }

/* ---------------------------------------------------------------- port A pins */
static double ang(void) { return fmod(theta + rpm * 6 * (sec() - last_plant), 720); }
static void coil_edge(int k, int on) {
    if (coil_lvl[k] == on) return;
    coil_lvl[k] = on;
    if (on) { coil_on_at[k] = sec(); return; }
    dwell_ms[k] = (sec() - coil_on_at[k]) * 1000;
    if (rpm < 20 || dwell_ms[k] < 0.4) return;
    double a = ang(); int tdc = (int)floor((a + 90) / 180); double adv = tdc * 180 - a;       /* nearest TDC */
    spark_adv[tdc & 1] = adv; adv_meas = adv; spark_n[k]++;
    if (evt) fprintf(evt, "%.6f spark %c adv %.1f dwell %.2f tdc %d\n", sec(), "AB"[k], adv, dwell_ms[k], (tdc + 4) % 4); }
static void set_pin(int bit, int lvl) {
    u8 old = pin_a; pin_a = (u8)(lvl ? pin_a | 1 << bit : pin_a & ~(1 << bit));
    if (old == pin_a) return;
    if (bit == 3) coil_edge(0, lvl);
    if (bit == 5) coil_edge(1, lvl); }
static void oc_action(int n) {        /* n = 1..5 */
    if (n == 1) { for (int b = 3; b < 8; b++) if (REG(OC1M) & 1 << b) set_pin(b, REG(OC1D) >> b & 1); return; }
    int sh = (5 - n) * 2, m = REG(TCTL1) >> sh & 3, bit = 8 - n;
    if (m == 1) set_pin(bit, !(pin_a >> bit & 1)); else if (m == 2) set_pin(bit, 0); else if (m == 3) set_pin(bit, 1); }
static int overrun[4]; static u64 isr_t0; static int isr_k = -1; static double isr_max[13], isr_sum[13], ph_max[4]; static int isr_ph;
static void capture(int n) {          /* n = 1..3 */
    if (REG(TFLG1) & (n == 1 ? 4 : n == 2 ? 2 : 1)) { overrun[n]++; if (evt && n == 1) fprintf(evt, "%.6f overrun IC%d pc %04X\n", sec(), n, cpu.pc); }
    REG(TIC1 + 2 * (n - 1)) = tcnt() >> 8; REG(TIC1 + 2 * (n - 1) + 1) = tcnt() & 255; REG(TFLG1) |= (u8)(n == 1 ? 4 : n == 2 ? 2 : 1); }
static void in_edge(int bit, int lvl) {   /* external edge on PA0-PA2 or PA7 */
    if ((pin_a >> bit & 1) == lvl) return;
    pin_a = (u8)(lvl ? pin_a | 1 << bit : pin_a & ~(1 << bit));
    if (bit < 3) { int n = 3 - bit, m = REG(TCTL2) >> (4 - 2 * (n - 1)) & 3; if ((m & 1 && lvl) || (m & 2 && !lvl)) capture(n); return; }
    int pe = REG(PACTL) >> 4 & 1, gated = REG(PACTL) >> 5 & 1;
    if (!(REG(PACTL) & 0x40)) return;
    if (pe == lvl) { REG(TFLG2) |= 0x10; if (!gated) { if (++REG(PACNT) == 0) REG(TFLG2) |= 0x20; } } }
/* gated time accumulation: one count per 64 E cycles while the level enables it */
static void pa_gate(u64 from, u64 to) {
    if ((REG(PACTL) & 0x60) != 0x60) return;
    int en = (REG(PACTL) >> 4 & 1) ? !(pin_a >> 7) : pin_a >> 7;
    if (!en) return;
    pa_gate_frac += (double)(to - from); while (pa_gate_frac >= 64) { pa_gate_frac -= 64; if (++REG(PACNT) == 0) REG(TFLG2) |= 0x20; } }

/* ---------------------------------------------------------------- SPI devices */
static u8 link_header(void) { u8 c = (u8)link_last; return (u8)((~c & 7) << 3 | c); }
static u8 x409;                        /* $0409 inputs that are inverted: 04 A/C request, 02 cruise main switch */
static int link_mute;                  /* 1: the chip answers $FF, as if it were dead */
static u8 link_xfer(u8 out) {         /* one byte to and from the companion chip */
    if (link_mute) return 0xFF;
    static u8 rep[5]; static int len;
    u8 ret;
    if (link_n == 0) {
        u8 h = out & 0xF8; rep[0] = link_header(); rep[1] = rep[2] = rep[3] = 0; link_err = 0;
        if ((out & 0xC0) == 0x80) len = 1;
        else if (h >= 0xC0) { len = 5; if (ccd_in_n) { memcpy(rep + 1, ccd_in[0], 3); memmove(ccd_in, ccd_in + 1, sizeof ccd_in - 3); ccd_in_n--; } }
        else { len = 4; if (h >= 0x48 && h <= 0x58) { u8 p = link_reg_prev & 0xF8;
                 if (p == 0x48) rep[1] = sw_inputs; else if (p == 0x50) { rep[1] = (u8)((out_ee & 9) | ((int)in_linkfault & 0xB0)); rep[2] = (u8)((int)in_linkfault >> 8 & 0x8F); }
                 link_reg_prev = out; } }
        rep[len - 1] = len > 1 ? (u8)~(rep[0] + rep[1] + rep[2] + (len == 5 ? rep[3] : 0)) : rep[0];
    }
    link_rx[link_n] = out; ret = rep[link_n]; link_n++;
    if (link_n == len) {
        u8 h = link_rx[0] & 0xF8; int code = link_rx[0] & 7;
        if (len > 1) { u8 s = 0; for (int k = 0; k < len - 1; k++) s = (u8)(s + link_rx[k]); if ((u8)~s != link_rx[len - 1]) link_err = 1; }
        if (code >= 1 && code <= 4) {                                          /* idle valve motor phase */
            int ph = code - 1; if (ais_phase >= 0) { int d = (ph - ais_phase) & 3; if (d == 1) ais_pos++; else if (d == 3) ais_pos--; }
            if (ais_pos < 0) ais_pos = 0;
            ais_phase = ph; }
        link_last = code;
        if (h == 0x50) { out_ee = link_rx[1]; out_ef = link_rx[2]; } else if (h == 0x58) { p58_off = link_rx[1]; p58_on = link_rx[2]; } else if (h == 0x48) r48 = link_rx[1];
        if (h >= 0xC0 && h != 0xD8) { ccd_tx_n++; ccd_ids[link_rx[1]]++; if (evt) fprintf(evt, "%.6f ccd %02X %02X %02X\n", sec(), link_rx[1], link_rx[2], link_rx[3]); }
        link_n = 0; }
    return ret; }

/* ---------------------------------------------------------------- memory map */
static void adc_finish(void) {        /* results that are due */
    if (!adc_busy) return;
    int cc = REG(ADCTL) & 15, n = (int)((now - adc_start) / 32);
    for (int k = 0; k < 4 && k < n; k++) mem[0x1000 + ADR1 + k] = adc_in((REG(ADCTL) & 0x10) ? (cc & 12) + k : cc);
    if (n >= 4) { adc_busy = 0; REG(ADCTL) |= 0x80; } }

/* K line comparator: 1 without an ISO tester or while the line is pulled low, 0 while a tester holds it high */
static double iso_from = -1; static int iso_addr, iso_key;          /* the tester answers the third start-up byte with its complement */

static int kline(void) {
    if (in_iso < 0.5) return 1;
    double b = (sec() - iso_from) / 0.2; if (iso_from < 0 || b < 0 || b >= 9) return 0;
    return b < 1 ? 1 : !(iso_addr >> ((int)b - 1) & 1); }
static int inj_wait;                  /* injectors whose turn-off has not been flagged yet */
static void inj_flags(void) { for (int c = 0; c < 4; c++) if (inj_wait >> c & 1 && inj_open_until[c] <= sec()) { inj_wait &= ~(1 << c); io[16] |= 4; } }

u8 rd8(u16 a) {
    if (a >= 0x1040) { if (a >= 0xB600 && a < 0xB800) return ee[a - 0xB600]; return mem[a]; }
    if (a < 0x1000) {
        if (a >= 0x400 && a < 0x438) {
            switch (a) {
            case 0x400: return (u8)((io[0] & 0xA7) | (now < link_ready ? 8 : 0) | ((drv_latch & 4) || in_noasd > 0.5 ? 0 : 0x10) | (in_key > 0.5 ? 0 : 0x40));
            case 0x401: { u8 v = 0; for (int c = 0; c < 4; c++) if (inj_open_until[c] > sec()) v |= (u8)(0x10 << c); return v; }   /* injector on */
            case 0x410: inj_flags(); return io[16];
            case 0x409: /* bit 2 low: A/C request; bit 1: cruise main switch of the second wiring */ return (u8)(((io[9] & 0xF9) | (in_ac > 0.5 ? 0 : 4)) ^ x409);
            case 0x40E: return (u8)((io[14] & 0xF7) | 1 | (kline() ? 8 : 0));
            case 0x424: case 0x428: case 0x42C: case 0x430: case 0x425: case 0x429: case 0x42D: case 0x431: {
                double rem = (inj_open_until[(a - 0x424) >> 2] - sec()) * 1e6; u16 v = rem > 0 ? (u16)(rem / PWUS) : 0; return a & 1 ? v & 255 : v >> 8; }
            default: return io[a - 0x400]; } }
        if (!written[a] && uninit_n < 64) { written[a] = 1; uninit_addr[uninit_n] = a; uninit_pc[uninit_n++] = cpu.op_pc; }
        return mem[a]; }
    switch (a - 0x1000) {
    case PORTA: return pin_a;
    case 0xE: return tcnt() >> 8; case 0xF: return tcnt() & 255;
    case SPSR: if (spif == 0 && now >= spi_done) spif = 1; return spif ? 0x80 : 0;
    case SPDR: spif = 0; return spi_rx;
    case SCSR: return (u8)((tx_busy ? 0 : 0xC0) | (rx_full ? 0x20 : 0));
    case SCDR: rx_full = 0; return rx_byte;
    case ADCTL: case ADR1: case ADR1 + 1: case ADR1 + 2: case ADR1 + 3: adc_finish(); return mem[a];
    case PORTD: return (u8)((REG(PORTD) & 0x3E) | 1);
    default: return mem[a]; } }

static u64 oc_next(int k) { u16 t = (u16)(REG(TOC1 + 2 * k) << 8 | REG(TOC1 + 2 * k + 1)); u16 d = (u16)(t - tcnt()); return ((now >> 2) + (d ? d : 65536)) << 2; }

static double char_time(void) { static const int pre[4] = {1, 3, 4, 13}; u8 b = REG(BAUD); return 16.0 * pre[b >> 4 & 3] * (1 << (b & 7)) * 10 / EHZ; }

void wr8(u16 a, u8 v) {
    if (a >= 0x1040) {
        if (a >= 0xB600 && a < 0xB800 && (REG(PPROG) & 2)) { ee_addr = a - 0xB600; ee_data = v; return; }
        for (int k = 0; k < n_bad; k++) if (bad_addr[k] == a && bad_pc[k] == cpu.op_pc) { bad_write[k]++; return; }
        if (n_bad < 64) { bad_addr[n_bad] = a; bad_pc[n_bad] = cpu.op_pc; bad_write[n_bad++] = 1; }
        return; }
    if (a < 0x1000) {
        if (a >= 0x400 && a < 0x438) {
            if (a == 0x410) { inj_flags(); io[16] &= (u8)~v; return; }                       /* event flags, write one to clear */
            u8 old = io[a - 0x400]; io[a - 0x400] = v;
            if (a == 0x402 && (v & 8) && !(old & 8)) link_ready = now + (u64)(in_linkwait * 2);      /* strobe: the chip is busy for a moment */
            if (a == 0x409 && !(v & 8) && (old & 8)) { link_n = 0; link_last = 0; link_reg_prev = 0; }
            if (a >= 0x424 && a <= 0x431 && (a & 3) == 1) {                      /* low byte of a pulse width: start or reload */
                int c = (a - 0x424) >> 2; u16 pw = (u16)(io[a - 0x401] << 8 | v); double t = sec(), rem = inj_open_until[c] > t ? inj_open_until[c] - t : 0;
                if (rem == 0) { inj_n[c]++; inj_total++; if (fuel_us[c] > 0) inj_double[c]++; }
                double eff = pw * PWUS - rem * 1e6 - (rem > 0 ? 0 : dead_us(vbat));
                if (!(drv_latch & 4) && eff > 0) { fuel_us[c] += eff; }
                inj_open_until[c] = t + pw * PWUS * 1e-6; if (!(drv_latch & 4)) inj_wait |= 1 << c;
                if (evt) fprintf(evt, "%.6f inj cyl%d %u%s\n", t, (int[]){1, 2, 3, 4}[c], pw, rem > 0 ? " reload" : ""); }
            return; }
        written[a] = 1; mem[a] = v; return; }
    int o = a - 0x1000;
    switch (o) {
    case PORTA: { u8 keep = 0x87; for (int n = 2; n <= 5; n++) if (REG(TCTL1) >> ((5 - n) * 2) & 3) keep |= (u8)(1 << (8 - n)); keep |= REG(OC1M);
                  for (int b = 3; b < 7; b++) if (!(keep >> b & 1)) set_pin(b, v >> b & 1); REG(PORTA) = v; return; }
    case PORTD: if ((v & 0x20) && !(mem[a] & 0x20)) link_n = 0; mem[a] = v; return;       /* chip select of the companion chip */
    case 0xB: for (int n = 1; n <= 5; n++) if (v & 1 << (8 - n)) oc_action(n); return;       /* CFORC */
    case TFLG1: REG(TFLG1) &= (u8)~v; return;
    case TFLG2: REG(TFLG2) &= (u8)~v; return;
    case SPSR: case ADR1: case ADR1 + 1: case ADR1 + 2: case ADR1 + 3: case SCSR: case 0xE: case 0xF: return;
    case HPRIO: if (cpu.cc & CC_I) mem[a] = v;                                /* PSEL can be written only while interrupts are masked */
        if (evt) fprintf(evt, "%.6f hprio %02X %s, now %02X\n", now / EHZ, v, cpu.cc & CC_I ? "taken" : "ignored", mem[a]); return;
    case ADCTL: mem[a] = v & 0x3F; adc_start = now; adc_busy = 1; return;
    case SPDR: { u8 ret = 0xFF; if (!(io[3] & 4)) { ret = (u8)(drv_latch ^ (u8)in_drvfault); if (evt && v != drv_latch) fprintf(evt, "%.6f out %02X\n", sec(), v); drv_latch = v; } else if (!(REG(PORTD) & 0x20)) ret = link_xfer(v);
                 spi_rx = ret; spif = 0; spi_done = now + 16; return; }
    case SCDR: if (txn < 65535) txlog[txn++] = v; tx_busy = 1; tx_done = now + (u64)(char_time() * EHZ); if (evt) fprintf(evt, "%.6f tx %02X\n", sec(), v); resched(); return;
    case COPRST: if (v == 0x55) cop_armed = 1; else if (v == 0xAA && cop_armed) { double g = (double)(now - cop_last) / EHZ * 1000; if (g > cop_gap_max && cop_last) cop_gap_max = g; cop_last = now; cop_armed = 0; cop_at = now + (32768ull << 2 * (REG(OPTION) & 3)); resched(); } return;
    case PPROG: if ((mem[a] & 3) == 3 && !(v & 1) && ee_addr >= 0) { if (mem[a] & 4) ee[ee_addr] = 0xFF; else ee[ee_addr] &= ee_data; ee_addr = -1; } mem[a] = v; return;
    default: mem[a] = v; }
    if (o >= TOC1 && o < TOC1 + 10) { int k = (o - TOC1) >> 1; oc_at[k] = oc_next(k); resched(); } }

/* ---------------------------------------------------------------- engine */
/* Crank signal at the CPU pins: low during a slot, rising edge at its end. Rising edges at 69, 49, 29 and 9 degrees before
 * every TDC; the slot before the first edge is 60 degrees wide for every second cylinder, otherwise SLOT degrees.
 * The edge after a wide slot comes 1.13 degrees early: the firmware calculates the speed of these groups with 61.13 instead of
 * 60 degrees ($CB90/$CB92 against $CB94/$CB96). */
#define SLOT 5.0
#define EARLY 1.13
static double in_crankinv, in_caminv;     /* 1: the input circuit inverts the signal */
/* Pattern of a signal generator instead of the geometry above (scenario key "pattern"): levels at the CONNECTOR, valid from each
 * angle on. The input circuit of the controller inverts both signals (scope picture of the car against what the firmware needs). */
static struct { double a; int crank, cam; } pat[128]; static int n_pat;
static double in_edgegrid;                /* the generator changes its outputs only every so many us; 0 = at the exact moment */
static int pat_at(double a) { int k = n_pat - 1; while (k > 0 && pat[k].a > a) k--; return pat[k].a > a ? n_pat - 1 : k; }
static int crank_level(double a) {
    if (n_pat) return pat[pat_at(a)].crank ^ (in_crankinv < 0.5);
    double t = fmod(a, 180); int g = (int)(a / 180);
    static const double e[4] = {111, 131, 151, 171};
    for (int k = 0; k < 4; k++) { int wide = k == 0 && (g & 1); double w = wide ? 60 : SLOT, x = wide ? e[k] - EARLY : e[k]; if (t >= x - w && t < x) return in_crankinv > 0.5; }
    return in_crankinv < 0.5; }
/* Camshaft windows of 210, 150, 150 and 210 crank degrees */
static int cam_level(double a) { if (in_fault_cam > 0.5) return 0; if (n_pat) return pat[pat_at(a)].cam ^ (in_caminv < 0.5); return ((a >= 260 && a < 410) || a >= 560 || a < 50) ^ (in_caminv > 0.5); }
static double edges[140]; static int n_edges;
static int cmpd(const void *a, const void *b) { double x = *(double *)a, y = *(double *)b; return x < y ? -1 : x > y; }
static void make_edges(void) {
    for (int g = 0; g < 4; g++) for (int k = 0; k < 4; k++) { int wide = k == 0 && (g & 1); double e = g * 180 + 111 + 20 * k - (wide ? EARLY : 0), w = wide ? 60 : SLOT; edges[n_edges++] = e - w; edges[n_edges++] = e; }
    double c[4] = {50, 260, 410, 560}; for (int k = 0; k < 4; k++) edges[n_edges++] = c[k] + 0.01;
    qsort(edges, (size_t)n_edges, sizeof *edges, cmpd); }
static int load_pattern(const char *name) {   /* lines: angle,crank,cam over 720 degrees, angle 0 = a TDC, # = comment */
    FILE *f = fopen(name, "r"); char l[200]; if (!f) return 0; n_pat = 0;
    while (fgets(l, sizeof l, f) && n_pat < 128) if (sscanf(l, "%lf,%d,%d", &pat[n_pat].a, &pat[n_pat].crank, &pat[n_pat].cam) == 3) n_pat++;
    fclose(f); if (!n_pat) return 0;
    n_edges = 0; for (int k = 0; k < n_pat; k++) edges[n_edges++] = pat[k].a; return 1; }

static double thr_flow(double area_mm2) {   /* kg/s through the throttle plate */
    double p0 = in_baro * 1000, r = map_kpa / in_baro, psi;
    if (r < 0.528) psi = 0.685; else if (r >= 0.999) psi = 0; else psi = sqrt(2 * 1.4 / 0.4 * (pow(r, 2 / 1.4) - pow(r, 2.4 / 1.4)));
    return area_mm2 * 1e-6 * p0 / sqrt(287 * (in_amb + 273)) * psi; }
static double ve(double n, double p) { double x = (n - 4800) / 4800; return (0.90 - 0.22 * x * x) * (0.80 + 0.20 * p / 100); }
static double inj_gain = 1.4;          /* chosen so that the fuel trim is near zero at idle; not a measured flow */
static double inj_rail = 0;            /* fuel pressure over the air outside, kPa: flow with the root of the pressure across the injector. 0 = always the same flow */
static int cyl_of_tdc[4] = {0, 2, 3, 1};     /* firing order 1-3-4-2 as index of the injector registers (cyl 1,2,3,4) */

#ifndef FILM_X0
#define FILM_X0 0.15
#define FILM_M0 2.0
#define FILM_M1 0.15
#define FILM_X1 0.0050
#define FILM_T0 0.20
#define FILM_T1 0.030
#endif
static double tq_cyc;                         /* torque of the last combustion event */
static void cylinder_event(int tdc) {         /* at TDC number tdc (0..3): burn what was metered */
    int c = cyl_of_tdc[tdc]; events++;
    double m = ve(rpm, map_kpa) * map_kpa * 1000 * 0.0005 / (287 * (iat + 273 + 25));             /* kg air */
    if (rpm > 0 && fuel_us[c] > 120e6 / rpm) fuel_us[c] = 120e6 / rpm;                            /* open all the time: no more than that */
    double f = fuel_us[c] * 1e-6 * 2.35e-3 * inj_gain;                                            /* kg fuel, 2.35 g/s */
    if (inj_rail > 0) f *= sqrt(fmax(inj_rail + in_baro - map_kpa, 0) / inj_rail);
    fuel_last[c] = fuel_us[c]; fuel_us[c] = 0; fuel_g += f * 1000;
    /* purge: fuel vapour through the EVAP solenoid, by its duty and the vacuum. Only a plausible amount, for the purge monitor */
    double duty = out_ee & 0x80 || p58_on + p58_off == 0 ? 0 : p58_on / (double)(p58_on + p58_off);
    f += in_purge * duty * (in_baro - map_kpa) / 65 * m / 14.7;
    /* fuel film in the port (x-tau model): share x lands on the wall and evaporates with the time constant tau; a cold engine also
       burns only a part of the fuel that reaches it */
    static double film[4]; double cl = ect < 80 ? 80 - ect : 0, x = FILM_X0 + FILM_X1 * cl, tau = FILM_T0 + FILM_T1 * cl, dt = rpm > 30 ? 120 / rpm : 4;
    film[c] += x * f; double off = film[c] * (1 - exp(-dt / tau)); film[c] -= off;
    double cold = ect < 60 ? 1 - (60 - ect) * 0.0035 : 1, crank = 0.15 + 0.0075 * (ect + 20), mix = run_s / (FILM_M0 + FILM_M1 * cl);
    if (crank < 0.12) crank = 0.12; if (mix > 1) mix = 1; if (crank < cold) cold = crank + (cold - crank) * mix;
    double vap = ((1 - x) * f + off) * cold;
    double lam = vap > 0 ? m / (vap * 14.7) : 9;
    double adv = spark_adv[tdc & 1]; spark_adv[tdc & 1] = NAN;
    double q = 0;
    if (lam < 1.6 && lam > 0.45 && !isnan(adv)) {
        double fl = lam < 0.9 ? 1 - 1.5 * (0.9 - lam) * (0.9 - lam) : lam > 0.95 ? 1 - 4 * (lam - 0.95) * (lam - 0.95) : 1; if (fl < 0) fl = 0;
        double mbt = 30 - 0.10 * (map_kpa - 40) + (rpm - 2000) * 0.002, fs = 1 - (adv - mbt) * (adv - mbt) / 2600; if (fs < 0) fs = 0;
        q = m / 14.7 / (lam > 1 ? lam : 1) * 43e6 * 0.34 * fl * fs; }
    else if (rpm > 0 && !(f == 0)) misfires++;
    lambda_ += (lam > 3 ? 3 - lambda_ : lam - lambda_) * 0.5;
    tq_cyc = q / 3.14159; }                    /* J per 180 degrees -> mean torque */

static void plant(void) {
    double t = sec(), dt = t - last_plant; if (dt <= 0) return;
    last_plant = t;
    double oldth = theta;
    theta += rpm * 6 * dt;
    if (floor(theta / 180) > floor(oldth / 180)) cylinder_event((int)floor(theta / 180) % 4);
    if (theta >= 720) theta -= 720;
    { int v = drv_latch & 0xC0; if (v == 0) servo += 14 * dt; else if (v == 0xC0) servo -= 30 * dt; if (servo < 0) servo = 0; if (servo > 70) servo = 70; }   /* vacuum, vent, hold */
    /* air */
    double th = thr() / 100 * 82 * 3.14159 / 180, area = 2.2 + 0.19 * ais_pos + 2100 * (1 - cos(th)) / (1 - cos(82 * 3.14159 / 180)) * 0.72;
    double mi = thr_flow(area), rho = map_kpa * 1000 / (287 * (iat + 273 + 25)), mo = ve(rpm, map_kpa) * rho * 0.002 * rpm / 120;
    map_kpa += (mi - mo) * 287 * (iat + 298) / 0.0032 * dt / 1000; if (map_kpa > in_baro) map_kpa = in_baro; if (map_kpa < 12) map_kpa = 12; if (in_maph >= 0) map_kpa = in_maph;
    /* EGR: exhaust gas adds to the manifold pressure without adding air. Only a plausible amount, for the EGR monitor */
    { double e = in_egr > 0 && drv_latch & 2 && thr() > 2 && map_kpa < 0.85 * in_baro ? in_egr * map_kpa : 0; egr_kpa += (e - egr_kpa) * (1 - exp(-dt / 0.3)); }
    /* torque balance */
    double wheel = 0, J = 0.20, ratio = 0; static const double gr[6] = {0, 3.54, 2.13, 1.36, 1.03, 0.81}; int g = (int)in_gear;
    if (g > 0 && in_clutch < 0.5) ratio = gr[g] * 3.55 / 0.29;                 /* engine rad per metre */
    double v = speed_kmh / 3.6, load = 0;
    if (v > 0.05) load = 1150 * 9.81 * 0.012 + 0.42 * v * v * 1.0; load += 1150 * 9.81 * in_grade / 100; if (in_brake > 0.5 && v > 0.05) load += 1150 * 5;
    double fr = rpm > 5 ? 11 + 0.0032 * rpm + (in_baro - map_kpa) * 0.159 + (in_ac > 0.5 && !(drv_latch & 1) ? 9 : 0) + (ect < 60 ? (60 - ect) * 0.12 : 0) : 0;
    double st = in_starter > 0.5 && rpm < 330 ? 110 * (1 - rpm / 330) : 0;
    torque = tq_cyc - fr + st;
    if (ratio > 0) { J += 1150 / (ratio * ratio); wheel = load / ratio; }
    double w = rpm * 0.10472 + (torque - wheel) / J * dt; if (w < 0) w = 0; if (in_rpm < 0) rpm = w / 0.10472;
    if (in_rpm >= 0) { double d = in_rpm - rpm, m = 2500 * dt; rpm += d > m ? m : d < -m ? -m : d; }   /* forced speed, at most 2500 rpm/s */
    if (rpm < 60 && st == 0 && in_rpm < 0) { rpm = 0; tq_cyc = 0; }
    if (ratio > 0) speed_kmh = rpm * 0.10472 / ratio * 3.6; else { v -= load / 1150 * dt; if (v < 0) v = 0; speed_kmh = v * 3.6; }
    if (in_speed >= 0) speed_kmh = in_speed;
    dist_m += speed_kmh / 3.6 * dt;
    /* temperatures, battery */
    double pf = mi / 14.7 * 43e6 * (rpm > 300 ? 1 : 0) * 0.28 * in_heat, tst = ect > 88 ? (ect < 96 ? (ect - 88) / 8 : 1) : 0;
    ect += (pf - tst * (300 + 60 * speed_kmh + (drv_latch & 8 ? 0 : 900)) * (ect - in_amb) * 0.1 * in_heat - 9 * (ect - in_amb) * in_heat) / 28000 * dt;
    iat += ((in_amb + (rpm > 300 ? 10 : 0)) - iat) * dt / 60;
    int fld = io[0] & 4; double vt = rpm > 500 ? (fld ? 16.5 : 12.6) : in_starter > 0.5 ? 10.4 : 12.4; vbat += (vt - vbat) * dt / (rpm > 500 ? 0.25 : 0.1); if (in_bat > 0) vbat = in_bat;
    /* O2 sensors: transport delay, then a first-order step */
    static double acc; acc += dt; while (acc > 0.004) { acc -= 0.004; o2_pos = (o2_pos + 1) & 63; o2_line[o2_pos] = lambda_;
        /* wideband: transport delay, the sensor 0.1 s, the controller sets its output twelve times a second, 0 to 5 V */
        static double line[256], lw = 1; static int pos, tick; line[pos = (pos + 1) & 255] = lambda_; int back = (int)(in_widedelay * 250);
        lw += (line[(pos - (back > 255 ? 255 : back)) & 255] - lw) * 0.04; if (++tick >= in_widestep * 250) { tick = 0; wide_v = in_wide5 > 0 ? 5 * (lw - in_wide0) / (in_wide5 - in_wide0) : 0; wide_v = wide_v < 0 ? 0 : wide_v > 5 ? 5 : wide_v; } }
    double lx = o2_line[(o2_pos - 28) & 63], hot = run_s > 15 ? 1 : run_s / 15, tgt = 0.45 - hot * 0.40 * tanh((lx - 1) * 70);
    if (in_o2mode == 1) tgt = 0.05; else if (in_o2mode == 2) tgt = 0.85; else if (in_o2mode == 3) tgt = 0.45;
    o2v += (tgt - o2v) * (1 - exp(-dt / in_o2lag)); o2v2 += (o2v - o2v2) * (1 - exp(-dt / (in_catdead > 0 ? 0.1 : 2.5)));
    for (int k = 0; k < 2; k++) { int on = rpm > 400 || (!(drv_latch & 4) && !((int)in_heaterfault >> k & 1)); o2temp[k] += (on - o2temp[k]) * (1 - exp(-dt / (on ? 15 : 90))); }
    if (rpm > 400) run_s += dt; else run_s = 0;
    /* coil current limit reached: the flag that the dwell control reads */
    for (int k = 0; k < 2; k++) if (coil_lvl[k] && (t - coil_on_at[k]) * 1000 > coil_sat_ms * 13.5 / vbat) io[16] |= 2; }

static u64 edge_raw;                      /* exact moment of the edge, before edgegrid */
static void next_edge(void) {
    if (rpm < 1) { edge_at = edge_raw = ~0ull; return; }
    double best = 1e9, a = theta; for (int k = 0; k < n_edges; k++) { double d = edges[k] - a; if (d < 1e-7) d += 720; if (d < best) best = d; }
    edge_at = now + 1 + (u64)(best / (rpm * 6) * EHZ); edge_raw = edge_at;
    if (in_edgegrid > 0) { u64 g = (u64)(in_edgegrid * 1e-6 * EHZ + 0.5); edge_at = (edge_at + g - 1) / g * g; } }
static void sample_levels(void) {
    double a = fmod(theta + 1e-6, 720);           /* an edge that is reached within the rounding error counts as reached */
    int c = cam_level(a), k = crank_level(a);
    if (c != cam_lvl) { cam_lvl = c; in_edge(7, c); }
    if (k != crank_lvl) { crank_lvl = k; in_edge(2, k); in_edge(0, k); } }

static void resched(void) {
    u64 m = tof_at; for (int k = 0; k < 5; k++) if (oc_at[k] < m) m = oc_at[k];
    if (cop_at < m) m = cop_at; if (tx_busy && tx_done < m) m = tx_done; if (edge_at < m) m = edge_at; if (plant_at < m) m = plant_at; if (vss_at < m) m = vss_at;
    if (rxp < rxn && rx_next < m) m = rx_next;
    next_evt = m; }

static int cop_expired; static double mark_t;
static void events_due(void) {
    static u64 gate_t; pa_gate(gate_t, now); gate_t = now;
    for (int k = 0; k < 5; k++) if (now >= oc_at[k]) { REG(TFLG1) |= (u8)(1 << (7 - k)); oc_action(k + 1); oc_at[k] += 65536ull << 2; }
    if (now >= tof_at) { REG(TFLG2) |= 0x80; tof_at += 65536ull << 2; }
    if (tx_busy && now >= tx_done) { tx_busy = 0; if (in_iso > 0.5) { rx_byte = txlog[txn - 1]; rx_full = 1; if (iso_from >= 0 && ++iso_key == 3) { rxq[rxn++] = (u8)~rx_byte; rx_next = now + (u64)(0.032 * EHZ); } } }          /* one-wire line: the ECU hears itself */
    if (rxp < rxn && now >= rx_next) { rx_byte = rxq[rxp++]; rx_full = 1; rx_next = now + (u64)((char_time() + rx_gap) * EHZ); if (evt) fprintf(evt, "%.6f rx %02X\n", sec(), rx_byte); }
    if (now >= edge_at || now >= plant_at) { plant(); if (in_edgegrid <= 0 || now >= edge_at || now < edge_raw) { sample_levels(); next_edge(); } plant_at = now + 1000; }
    if (speed_kmh > 0.5) { if (vss_at == ~0ull) vss_at = now + 1000;                       /* square wave, in_vss pulses per km (default 8000 per mile) */
        if (now >= vss_at) { in_edge(1, !(pin_a >> 1 & 1)); vss_at = now + (u64)(EHZ / (speed_kmh / 3600 * in_vss) / 2); } } else vss_at = ~0ull;
    if (now >= cop_at) { cop_expired = 1; cop_at = ~0ull; }
    resched(); }

/* ---------------------------------------------------------------- interrupts */
typedef struct { u16 vec; int reg; u8 bit; int idx; } Src;
static const Src src[] = { {0xFFF0, TFLG2, 0x40, 0}, {0xFFEE, TFLG1, 4, 1}, {0xFFEC, TFLG1, 2, 2}, {0xFFEA, TFLG1, 1, 3}, {0xFFE8, TFLG1, 0x80, 4}, {0xFFE6, TFLG1, 0x40, 5},
    {0xFFE4, TFLG1, 0x20, 6}, {0xFFE2, TFLG1, 0x10, 7}, {0xFFE0, TFLG1, 8, 8}, {0xFFDE, TFLG2, 0x80, 9}, {0xFFDC, TFLG2, 0x20, 10}, {0xFFDA, TFLG2, 0x10, 11} };
static const int psel[16] = {9, 10, 11, -1, -1, -1, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8};
static u8 in_isr;
static u16 bp[16]; static int n_bp;          /* -b: trace points, registers to the event log before the instruction */
static unsigned (*prof)[65536];             /* -p: cycles per address, one table per interrupt source, 12 = main loop */
static int try_irq(void) {
    u8 f1 = REG(TFLG1) & REG(TMSK1), f2 = REG(TFLG2) & REG(TMSK2) & 0xF0; if (!(f1 | f2)) return 0;
    int hp = psel[REG(HPRIO) & 15], pick = -1;
    if (hp >= 0 && ((src[hp].reg == TFLG1 ? f1 : f2) & src[hp].bit)) pick = hp;
    else for (int k = 0; k < 12; k++) if ((src[k].reg == TFLG1 ? f1 : f2) & src[k].bit) { pick = k; break; }
    if (cpu.wait) cpu.wait = 0; else cpu_push_all(&cpu);
    cpu.cc |= CC_I; cpu.pc = rd16(src[pick].vec); isr_t0 = now; isr_k = pick; now += 14; n_irq[pick]++; return 1; }
static void isr_end(void) {           /* called after RTI */
    if (isr_k < 0) return;
    double d = (double)(now - isr_t0) / 2; if (d > isr_max[isr_k]) isr_max[isr_k] = d; isr_sum[isr_k] += d;
    if (evt && getenv("ISR")) fprintf(evt, "%.6f isr %d %.0f\n", isr_t0 / EHZ, isr_k, d);
    isr_k = -1; }

static void cpu_reset(u16 vec) {
    memset(mem + 0x1000, 0, 0x40); REG(OPTION) = 0x10; REG(BPROT) = 0x1F; for (int k = 0; k < 10; k++) REG(TOC1 + k) = 0xFF; REG(HPRIO) = 6; REG(PORTD) = 0;
    for (int k = 0; k < 5; k++) oc_at[k] = oc_next(k);
    cpu.cc = CC_S | CC_X | CC_I; cpu.pc = rd16(vec); cpu.wait = cpu.illegal = 0; cop_at = now + 32768ull; cop_last = now; cop_armed = 0; link_n = 0; loop_last = 0; n_reset++; resched();
    if (evt) fprintf(evt, "%.6f reset %04X\n", sec(), vec); }

/* call a routine of the ROM with A set, for the inverse sensor curves */
static u8 call(u16 pc, u8 a, u16 x) { Cpu s = cpu; cpu.a = a; cpu.x = x; cpu.sp = 0x4F0; cpu.cc = 0xD0; push16(&cpu, 0xFFFF); cpu.pc = pc; for (int k = 0; k < 4000 && cpu.pc != 0xFFFF; k++) cpu_step(&cpu); u8 r = cpu.a; cpu = s; return r; }
static void inverse(u16 fn, u16 x, u8 *inv) { u8 v[256]; for (int r = 0; r < 256; r++) v[r] = call(fn, (u8)r, x);
    for (int t = 0; t < 256; t++) { int best = 0, d = 999; for (int r = 0; r < 256; r++) { int e = abs(v[r] - t); if (e < d) d = e, best = r; } inv[t] = (u8)best; } }

/* ---------------------------------------------------------------- scenario */
typedef struct { double t; char k[24]; double v; char s[500]; } Step;
static Step *steps; static int n_steps;
typedef struct { const char *n; double *p; } Var;
static const Var vars[] = { {"key", &in_key}, {"starter", &in_starter}, {"tps", &in_tps}, {"gear", &in_gear}, {"clutch", &in_clutch}, {"ac", &in_ac}, {"ambient", &in_amb}, {"baro", &in_baro},
    {"knock", &in_knock}, {"knockadv", &in_knockadv}, {"brake", &in_brake}, {"heat", &in_heat}, {"grade", &in_grade}, {"speed", &in_speed}, {"o2", &in_o2mode}, {"battery", &in_bat}, {"rpm", &in_rpm}, {"nocam", &in_fault_cam}, {"iso", &in_iso}, {"rxgap", &rx_gap}, {"maphold", &in_maph}, {"cruisev", &in_cruisev}, {"vss", &in_vss}, {"crankinv", &in_crankinv}, {"caminv", &in_caminv}, {"edgegrid", &in_edgegrid}, {"noasd", &in_noasd}, {"linkwait", &in_linkwait}, {"tpsv", &in_tpsv}, {"mapv", &in_mapv}, {"ectv", &in_ectv}, {"iatv", &in_iatv}, {"ambv", &in_ambv}, {"fuel", &in_fuel}, {"egr", &in_egr}, {"purge", &in_purge}, {"catdead", &in_catdead}, {"o2lag", &in_o2lag}, {"wide0", &in_wide0}, {"wide5", &in_wide5}, {"widev", &in_widev}, {"widedelay", &in_widedelay}, {"widepin", &in_widepin}, {"widestep", &in_widestep}, {"heaterfault", &in_heaterfault}, {"fuelv", &in_fuelv}, {"driverfault", &in_drvfault}, {"linkfault", &in_linkfault},
    {"coolant", &ect}, {"coilms", &coil_sat_ms}, {"injgain", &inj_gain}, {"injrail", &inj_rail}, {"map", &map_kpa}, {0, 0} };

int main(int argc, char **argv) {
    const char *romf = 0, *scen = 0, *tr = 0, *cov = 0, *eventf = 0, *watch = 0, *dump = 0, *proff = 0; double step_ms = 20; u16 pmain = 0x9280, pmap = 0xE8DF, plut = 0xFA9D, xamb = 0xE1E4, xcold = 0xE1FF, xhot = 0xE21A;
    for (int k = 1; k < argc - 1; k += 2) { char o = argv[k][1]; const char *v = argv[k + 1];
        if (o == 'r') romf = v; else if (o == 's') scen = v; else if (o == 't') tr = v; else if (o == 'c') cov = v; else if (o == 'e') eventf = v; else if (o == 'w') watch = v; else if (o == 'i') step_ms = atof(v); else if (o == 'd') dump = v; else if (o == 'p') proff = v; else if (o == 'b') { char *q = (char *)v; while (n_bp < 16 && *q) { bp[n_bp++] = (u16)strtoul(q, &q, 16); if (*q == ',') q++; } } else if (o == 'm') sscanf(v, "%lf,%lf", &map_gain, &map_offs);
        else if (o == 'a') { unsigned q[6]; if (sscanf(v, "%x,%x,%x,%x,%x,%x", q, q + 1, q + 2, q + 3, q + 4, q + 5) == 6) { pmain = q[0]; pmap = q[1]; plut = q[2]; xamb = q[3]; xcold = q[4]; xhot = q[5]; } } }
    FILE *f = romf ? fopen(romf, "rb") : 0; if (!f || !scen) { fprintf(stderr, "usage: fcc_sim -r rom -s scenario [-t trace.csv -w name:addr:size,... -i ms] [-e events.txt] [-c coverage.bin] [-d ram.bin] [-p profile.bin] [-m gain,offset] [-b ADDR,...]\n"); return 2; }
    memset(mem, 0xFF, sizeof mem); if (fread(mem + 0x1200, 1, 0xEE00, f) != 0xEE00) return 3; fclose(f); memset(mem, 0, 0x1000);
    memset(ee, 0xFF, sizeof ee); for (int k = 0; k < 8; k++) ee[2 * k] = (u8)(1000 + k >> 8), ee[2 * k + 1] = (u8)(1000 + k);   /* mileage record of a unit with 8,250 miles, else code 62 */ srand(1); for (int k = 0; k < 0x1000; k++) mem[k] = (u8)(rand() >> 7);       /* power-up RAM: noise */
    f = fopen(scen, "r"); if (!f) return 4; char line[600]; steps = calloc(4096, sizeof *steps);
    while (fgets(line, sizeof line, f)) { Step s = {0}; char rest[500] = ""; if (line[0] == '#' || sscanf(line, "%lf %23s %499[^\n]", &s.t, s.k, rest) < 2) continue; s.v = atof(rest); snprintf(s.s, sizeof s.s, "%s", rest); steps[n_steps++] = s; }
    fclose(f);
    if (proff) prof = calloc(13, sizeof *prof);
    make_edges(); inverse(pmap, 0, inv_map); inverse(plut, xamb, inv_amb); inverse(plut, xcold, inv_cold); inverse(plut, xhot, inv_hot);
    memset(written, 0, sizeof written); n_bad = uninit_n = 0; min_sp = 0xFFFF;
    evt = eventf ? fopen(eventf, "w") : 0; FILE *tf = tr ? fopen(tr, "w") : 0; struct { char n[48]; unsigned a; int sz; } w[160]; int nw = 0;
    if (watch) { char *s = strdup(watch), *p = strtok(s, ","); while (p && nw < 160) { if (sscanf(p, "%47[^:]:%x:%d", w[nw].n, &w[nw].a, &w[nw].sz) == 3) nw++; p = strtok(0, ","); } }
    if (tf) { fprintf(tf, "t,rpm,map,ect,vbat,lambda,o2,speed,adv,dwellA,ais,tps,torque,key"); for (int k = 0; k < nw; k++) fprintf(tf, ",%s", w[k].n); fputc('\n', tf); }
    pin_a = 0x87 & 0x05; crank_lvl = 1; cam_lvl = cam_level(0); if (cam_lvl) pin_a |= 0x80; theta = 20; o2_pos = 0; for (int k = 0; k < 64; k++) o2_line[k] = 1;
    tof_at = 65536 * 4; edge_at = ~0ull; plant_at = 1000; cpu_reset(0xFFFE);
    int si = 0; double tend = n_steps ? steps[n_steps - 1].t : 1; u64 trace_at = 0; int delay = 0, sleeping = 0; double sleep_t = 0;
    while (1) {
        double t = sec();
        while (si < n_steps && steps[si].t <= t) { Step *s = &steps[si++]; int hit = 0;
            for (const Var *v = vars; v->n; v++) if (!strcmp(v->n, s->k)) { *v->p = s->v; hit = 1; }
            if (!strcmp(s->k, "baro") && rpm < 1) map_kpa = in_baro;          /* standing engine: the manifold follows at once */
            if (!strcmp(s->k, "send")) { char *p = s->s; unsigned b; int n; if (rxp == rxn) rx_next = now + 1; while (sscanf(p, "%x%n", &b, &n) == 1 && rxn < 4095) { rxq[rxn++] = (u8)b; p += n; } resched(); hit = 1; }
            if (!strcmp(s->k, "ccd") && ccd_in_n < 7) { unsigned a, b, c; if (sscanf(s->s, "%x %x %x", &a, &b, &c) == 3) { ccd_in[ccd_in_n][0] = (u8)a; ccd_in[ccd_in_n][1] = (u8)b; ccd_in[ccd_in_n++][2] = (u8)c; } hit = 1; }
            if (!strcmp(s->k, "switches")) { sw_inputs = (u8)strtol(s->s, 0, 16); hit = 1; }
            if (!strcmp(s->k, "x409")) { x409 = (u8)strtol(s->s, 0, 16); hit = 1; }
            if (!strcmp(s->k, "linkmute")) { link_mute = (int)s->v; hit = 1; }
            if (!strcmp(s->k, "poke")) { unsigned a, b; if (sscanf(s->s, "%x %x", &a, &b) == 2) mem[a & 0xFFF] = (u8)b; hit = 1; }
            if (!strcmp(s->k, "eeprom")) { unsigned a, b; if (sscanf(s->s, "%x %x", &a, &b) == 2) ee[a & 511] = (u8)b; hit = 1; }
            if (!strcmp(s->k, "iso5")) { iso_addr = (int)strtol(s->s, 0, 16); iso_from = t; iso_key = 0; hit = 1; }
            if (!strcmp(s->k, "mark")) { max_imask = loop_max = cop_gap_max = 0; n_loops = 0; min_sp = 0xFFFF; events = misfires = 0; fuel_g = dist_m = 0; txn = 0; mark_t = t; if (prof) memset(prof, 0, 13 * sizeof *prof); memset(overrun, 0, sizeof overrun); memset(isr_max, 0, sizeof isr_max); memset(isr_sum, 0, sizeof isr_sum); memset(n_irq, 0, sizeof n_irq); memset(inj_n, 0, sizeof inj_n); memset(inj_double, 0, sizeof inj_double); memset(spark_n, 0, sizeof spark_n); hit = 1; }
            if (!strcmp(s->k, "pattern")) { if (!load_pattern(s->s)) { fprintf(stderr, "no pattern in %s\n", s->s); return 5; } next_edge(); resched(); hit = 1; }
            if (!strcmp(s->k, "reset")) { cpu_reset(0xFFFE); hit = 1; }
            if (!strcmp(s->k, "power")) { if (s->v < 0.5) { for (int k = 0; k < 0x1000; k++) mem[k] = (u8)(rand() >> 7); } cpu_reset(0xFFFE); hit = 1; }
            if (!strcmp(s->k, "end")) { tend = s->t; hit = 1; }
            if (!hit) { fprintf(stderr, "unknown scenario key %s\n", s->k); return 5; } }
        if (t >= tend) break;
        if (now >= trace_at && tf) { trace_at = now + (u64)(step_ms / 1000 * EHZ);
            fprintf(tf, "%.3f,%.1f,%.1f,%.1f,%.2f,%.3f,%.3f,%.1f,%.1f,%.2f,%.0f,%.1f,%.1f,%d", t, rpm, map_kpa, ect, vbat, lambda_, o2v, speed_kmh, adv_meas, dwell_ms[0], ais_pos, in_tps, torque, in_key > 0.5);
            for (int k = 0; k < nw; k++) { unsigned v = w[k].a >= 0x400 && w[k].a < 0x438 ? io[w[k].a - 0x400] : mem[w[k].a]; if (w[k].sz == 2) v = v << 8 | mem[w[k].a + 1]; fprintf(tf, ",%u", v); } fputc('\n', tf); }
        if (now >= next_evt) events_due();
        if (cop_expired) { cop_expired = 0; n_cop++; fprintf(stderr, "%.4f COP reset, pc %04X\n", sec(), cpu.pc); cpu_reset(0xFFFA); continue; }
        if (!(cpu.cc & CC_I)) { if (i_masked) { double d = (double)(now - i_since) / 2; i_masked = 0; if (d > max_imask) { max_imask = d; max_imask_pc = imask_pc; } } if (!delay && try_irq()) { i_masked = 1; i_since = now; imask_pc = cpu.pc; continue; } }
        else if (!i_masked) { i_masked = 1; i_since = now; imask_pc = cpu.pc; }
        if (cpu.wait) { now += 2; continue; }
        delay = 0; covered[cpu.pc] = 1; u8 op = mem[cpu.pc];
        if (cpu.pc == pmain) { if (loop_last) { double d = (double)(now - loop_last) / 2000; if (d > loop_max) { loop_max = d; loop_pc = 0; } } loop_last = now; n_loops++; }
        if (n_bp && evt) for (int k = 0; k < n_bp; k++) if (cpu.pc == bp[k]) fprintf(evt, "%.6f at %04X a %02X b %02X x %04X y %04X sp %04X adctl %02X\n", now / EHZ, cpu.pc, cpu.a, cpu.b, cpu.x, cpu.y, cpu.sp, mem[0x1000 + ADCTL]);
        int cy = cpu_step(&cpu); now += (u64)cy; n_ins++; if (prof) prof[isr_k < 0 ? 12 : isr_k][cpu.op_pc] += (unsigned)cy;
        if (op == 0x0E || op == 0x06) delay = 1; else if (op == 0x3B) isr_end();
        if (cpu.sp < min_sp && cpu.sp >= 0x438) { min_sp = cpu.sp; min_sp_pc = cpu.op_pc; }
        if (cpu.illegal) { n_ill++; fprintf(stderr, "%.4f illegal instruction at %04X\n", sec(), cpu.op_pc); cpu.illegal = 0; cpu_push_all(&cpu); cpu.cc |= CC_I; cpu.pc = rd16(0xFFF8); now += 14; }
        (void)sleeping; (void)sleep_t; }
    if (tf) fclose(tf); if (evt) fclose(evt);
    if (proff) { f = fopen(proff, "wb"); fwrite(prof, sizeof *prof, 13, f); fclose(f); }
    if (cov) { f = fopen(cov, "wb"); fwrite(covered, 1, 65536, f); fclose(f); }
    if (dump) { f = fopen(dump, "wb"); fwrite(mem, 1, 0x1000, f); fwrite(ee, 1, 512, f); fwrite(io, 1, 64, f); fclose(f); }
    printf("{\"seconds\": %.3f, \"instructions\": %llu, \"loops\": %llu, \"loop_max_ms\": %.3f, \"irq_masked_max_us\": %.1f, \"irq_masked_pc\": \"%04X\", \"cop_gap_max_ms\": %.2f, \"cop_resets\": %llu, \"illegal\": %llu, \"resets\": %llu, \"sp_min\": \"%04X\", \"sp_min_pc\": \"%04X\",\n",
        sec(), (unsigned long long)n_ins, (unsigned long long)n_loops, loop_max, max_imask, max_imask_pc, cop_gap_max, (unsigned long long)n_cop, (unsigned long long)n_ill, (unsigned long long)n_reset, min_sp, min_sp_pc);
    printf("\"events\": %d, \"misfires\": %d, \"sparks\": [%d, %d], \"injections\": [%d, %d, %d, %d], \"double_injections\": [%d, %d, %d, %d], \"fuel_g\": %.2f, \"distance_m\": %.0f, \"ccd_messages\": %d,\n", events, misfires, spark_n[0], spark_n[1], inj_n[0], inj_n[1], inj_n[2], inj_n[3], inj_double[0], inj_double[1], inj_double[2], inj_double[3], fuel_g, dist_m, ccd_tx_n);
    printf("\"irq\": {"); static const char *nm[] = {"RTI", "TIC1", "TIC2", "TIC3", "TOC1", "TOC2", "TOC3", "TOC4", "TOC5", "TOF", "PAOV", "PAI"}; for (int k = 0; k < 12; k++) printf("%s\"%s\": %llu", k ? ", " : "", nm[k], (unsigned long long)n_irq[k]); printf("},\n");
    printf("\"isr_max_us\": {"); for (int k = 0; k < 12; k++) printf("%s\"%s\": %.0f", k ? ", " : "", nm[k], isr_max[k]); printf("}, \"isr_load\": {"); for (int k = 0; k < 12; k++) printf("%s\"%s\": %.4f", k ? ", " : "", nm[k], isr_sum[k] / 1e6 / (sec() - mark_t)); printf("}, \"capture_overruns\": [%d, %d, %d],\n", overrun[1], overrun[2], overrun[3]);
    printf("\"bad_writes\": ["); for (int k = 0; k < n_bad; k++) printf("%s[\"%04X\", \"%04X\", %llu]", k ? ", " : "", bad_addr[k], bad_pc[k], (unsigned long long)bad_write[k]); printf("],\n\"uninitialised_reads\": ["); for (int k = 0; k < uninit_n; k++) printf("%s[\"%04X\", \"%04X\"]", k ? ", " : "", uninit_addr[k], uninit_pc[k]); printf("],\n");
    printf("\"tx\": \""); for (int k = 0; k < txn && k < 4000; k++) printf("%02X", txlog[k]); printf("\", \"ais\": %.0f}\n", ais_pos);
    return 0; }
