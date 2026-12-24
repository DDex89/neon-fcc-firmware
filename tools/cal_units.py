"""Units of the calibration items (annotations/cal_items.json) and conversion of raw values.

The scales come from the code: OBD-II PIDs $05, $0B, $0C, $0D and $11 give coolant, MAP, rpm, speed
and throttle; the others follow from the comparison with those variables."""

UNITS = {   # code: (bytes, factor, offset, decimals, text en, text ru, note en, note ru)
    "n":    (1, None, 0, 0, "", "", "plain number", "число без единиц"),
    "n16":  (2, None, 0, 0, "", "", "16-bit number", "16-битное число"),
    "C":    (1, 1, -128, 0, "°C", "°C", "raw - 128", "код - 128"),
    "map":  (1, 105 / 256.0, 0, 1, "kPa", "кПа", "raw x 0.410", "код x 0,410"),
    "rpm":  (1, 32, 0, 0, "rpm", "об/мин", "raw x 32", "код x 32"),
    "rpm8": (1, 8, 0, 0, "rpm", "об/мин", "raw x 8", "код x 8"),
    "rpm16": (2, 0.125, 0, 0, "rpm", "об/мин", "raw / 8", "код / 8"),
    "mphS": (1, 0.8047, 0, 0, "km/h", "км/ч", "raw x 0.5 mph", "код x 0,5 мили/ч"),
    "mphS2": (1, 1.609, 0, 0, "km/h", "км/ч", "raw x 1 mph", "код x 1 миля/ч"),
    "mphH": (1, 6.437, 0, 0, "km/h", "км/ч", "raw x 4 mph", "код x 4 мили/ч"),
    "mphQ": (1, 1.609, 0, 0, "km/h", "км/ч", "raw x 1 mph", "код x 1 миля/ч"),
    "mph16": (2, 0.02515, 0, 0, "km/h", "км/ч", "raw / 64 mph", "код / 64 мили/ч"),
    "tps":  (1, 5 / 255.0, 0, 2, "V", "В", "raw x 5/255 V", "код x 5/255 В"),
    "o2":   (1, 5 / 255.0, 0, 2, "V", "В", "raw x 5/255 V", "код x 5/255 В"),
    "adc":  (1, 5 / 255.0, 0, 2, "V", "В", "raw x 5/255 V", "код x 5/255 В"),
    "V":    (1, 1 / 16.0, 0, 1, "V", "В", "raw / 16, approximate", "код / 16, приближённо"),
    "deg":  (1, 0.5, 0, 1, "°", "°", "signed raw / 2", "код со знаком / 2"),
    "pct":  (1, 100 / 256.0, 0, 0, "%", "%", "raw / 256", "код / 256"),
    "trim": (1, 100 / 512.0, 0, 1, "%", "%", "signed raw / 512", "код со знаком / 512"),
    "trimd": (1, 100 / 512.0, 0, 1, "%", "%", "raw / 512", "код / 512"),
    "pw16": (2, 0.004, 0, 2, "ms", "мс", "raw x 4 us", "код x 4 мкс"),
    "t275": (1, 2.752, 0, 0, "s", "с", "raw x 2.75 s", "код x 2,75 с"),
    "steps": (1, 1, 0, 0, "steps", "шагов", "idle valve steps", "шаги РХХ"),
    "stepsS": (1, 1, 0, 0, "steps", "шагов", "signed, idle valve steps", "со знаком, шаги РХХ"),
    "rpm4": (1, 4, 0, 0, "rpm", "об/мин", "raw x 4", "код x 4"),
    "us16": (1, 0.016, 0, 2, "ms", "мс", "raw x 16 us", "код x 16 мкс"),
    "ve":   (1, 100 / 256.0, 50, 1, "%", "%", "50 + raw / 256", "50 + код / 256"),
    "pct64": (1, 100 / 64.0, 0, 0, "%", "%", "raw / 64", "код / 64"),
    "pct128": (1, 100 / 128.0, 0, 0, "%", "%", "raw / 128", "код / 128"),
    "mask": (1, None, 0, 0, "", "", "bit mask", "битовая маска"),
    "list": (0, None, 0, 0, "", "", "list of bytes", "список байт"),
    "step": (0, None, 0, 0, "", "", "step table: count, then (limit, value)", "ступенчатая таблица: число строк, затем (граница, значение)"),
    "2d":   (0, None, 0, 0, "", "", "curve", "кривая"),
    "3d":   (0, None, 0, 0, "", "", "map", "карта"),
}


def convert(unit, raw, lang="en"):
    """Converted value as text, or '' when the unit has no scale."""
    _, k, off, dec, en, ru, _, _ = UNITS[unit]
    if k is None:
        return ""
    if unit in ("deg", "trim", "stepsS") and raw > 127:
        raw -= 256
    s = "%.*f" % (dec, raw * k + off)
    if lang == "ru":
        s = s.replace(".", ",")
    return s + ("" if en == "°" else " ") + (en if lang == "en" else ru)


def curve(b):
    """[(x, y), ...] of a Lookup4ByteTable curve starting at b[0], or None."""
    n = b[0] if b else 0
    if not 1 <= n <= 32 or len(b) < 4 * n - 1:
        return None
    p = [(b[1 + 4 * k], b[2 + 4 * k]) for k in range(n)]
    return p if all(p[k][0] <= p[k + 1][0] for k in range(n - 1)) else None
