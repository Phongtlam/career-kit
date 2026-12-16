#!/usr/bin/env node
import { createRequire as __createRequire } from "node:module";
const require = __createRequire(import.meta.url);
var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};

// ../node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/ucs2length.js
var require_ucs2length = __commonJS({
  "../node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/ucs2length.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function ucs2length(str) {
      const len = str.length;
      let length = 0;
      let pos = 0;
      let value;
      while (pos < len) {
        length++;
        value = str.charCodeAt(pos++);
        if (value >= 55296 && value <= 56319 && pos < len) {
          value = str.charCodeAt(pos);
          if ((value & 64512) === 56320)
            pos++;
        }
      }
      return length;
    }
    exports.default = ucs2length;
    ucs2length.code = 'require("ajv/dist/runtime/ucs2length").default';
  }
});

// ../node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/formats.js
var require_formats = __commonJS({
  "../node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/formats.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.formatNames = exports.fastFormats = exports.fullFormats = void 0;
    function fmtDef(validate, compare) {
      return { validate, compare };
    }
    exports.fullFormats = {
      // date: http://tools.ietf.org/html/rfc3339#section-5.6
      date: fmtDef(date, compareDate),
      // date-time: http://tools.ietf.org/html/rfc3339#section-5.6
      time: fmtDef(getTime(true), compareTime),
      "date-time": fmtDef(getDateTime(true), compareDateTime),
      "iso-time": fmtDef(getTime(), compareIsoTime),
      "iso-date-time": fmtDef(getDateTime(), compareIsoDateTime),
      // duration: https://tools.ietf.org/html/rfc3339#appendix-A
      duration: /^P(?!$)((\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+S)?)?|(\d+W)?)$/,
      uri,
      "uri-reference": /^(?:[a-z][a-z0-9+\-.]*:)?(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'"()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?(?:\?(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i,
      // uri-template: https://tools.ietf.org/html/rfc6570
      "uri-template": /^(?:(?:[^\x00-\x20"'<>%\\^`{|}]|%[0-9a-f]{2})|\{[+#./;?&=,!@|]?(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?(?:,(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?)*\})*$/i,
      // For the source: https://gist.github.com/dperini/729294
      // For test cases: https://mathiasbynens.be/demo/url-regex
      url: /^(?:https?|ftp):\/\/(?:\S+(?::\S*)?@)?(?:(?!(?:10|127)(?:\.\d{1,3}){3})(?!(?:169\.254|192\.168)(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)(?:\.(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)*(?:\.(?:[a-z\u{00a1}-\u{ffff}]{2,})))(?::\d{2,5})?(?:\/[^\s]*)?$/iu,
      email: /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i,
      hostname: /^(?=.{1,253}\.?$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[-0-9a-z]{0,61}[0-9a-z])?)*\.?$/i,
      // optimized https://www.safaribooksonline.com/library/view/regular-expressions-cookbook/9780596802837/ch07s16.html
      ipv4: /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/,
      ipv6: /^((([0-9a-f]{1,4}:){7}([0-9a-f]{1,4}|:))|(([0-9a-f]{1,4}:){6}(:[0-9a-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){5}(((:[0-9a-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){4}(((:[0-9a-f]{1,4}){1,3})|((:[0-9a-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){3}(((:[0-9a-f]{1,4}){1,4})|((:[0-9a-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){2}(((:[0-9a-f]{1,4}){1,5})|((:[0-9a-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){1}(((:[0-9a-f]{1,4}){1,6})|((:[0-9a-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9a-f]{1,4}){1,7})|((:[0-9a-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))$/i,
      regex,
      // uuid: http://tools.ietf.org/html/rfc4122
      uuid: /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i,
      // JSON-pointer: https://tools.ietf.org/html/rfc6901
      // uri fragment: https://tools.ietf.org/html/rfc3986#appendix-A
      "json-pointer": /^(?:\/(?:[^~/]|~0|~1)*)*$/,
      "json-pointer-uri-fragment": /^#(?:\/(?:[a-z0-9_\-.!$&'()*+,;:=@]|%[0-9a-f]{2}|~0|~1)*)*$/i,
      // relative JSON-pointer: http://tools.ietf.org/html/draft-luff-relative-json-pointer-00
      "relative-json-pointer": /^(?:0|[1-9][0-9]*)(?:#|(?:\/(?:[^~/]|~0|~1)*)*)$/,
      // the following formats are used by the openapi specification: https://spec.openapis.org/oas/v3.0.0#data-types
      // byte: https://github.com/miguelmota/is-base64
      byte,
      // signed 32 bit integer
      int32: { type: "number", validate: validateInt32 },
      // signed 64 bit integer
      int64: { type: "number", validate: validateInt64 },
      // C-type float
      float: { type: "number", validate: validateNumber },
      // C-type double
      double: { type: "number", validate: validateNumber },
      // hint to the UI to hide input strings
      password: true,
      // unchecked string payload
      binary: true
    };
    exports.fastFormats = {
      ...exports.fullFormats,
      date: fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d$/, compareDate),
      time: fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareTime),
      "date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\dt(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareDateTime),
      "iso-time": fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoTime),
      "iso-date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d[t\s](?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoDateTime),
      // uri: https://github.com/mafintosh/is-my-json-valid/blob/master/formats.js
      uri: /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/)?[^\s]*$/i,
      "uri-reference": /^(?:(?:[a-z][a-z0-9+\-.]*:)?\/?\/)?(?:[^\\\s#][^\s#]*)?(?:#[^\\\s]*)?$/i,
      // email (sources from jsen validator):
      // http://stackoverflow.com/questions/201323/using-a-regular-expression-to-validate-an-email-address#answer-8829363
      // http://www.w3.org/TR/html5/forms.html#valid-e-mail-address (search for 'wilful violation')
      email: /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i
    };
    exports.formatNames = Object.keys(exports.fullFormats);
    function isLeapYear(year) {
      return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    }
    var DATE = /^(\d\d\d\d)-(\d\d)-(\d\d)$/;
    var DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    function date(str) {
      const matches = DATE.exec(str);
      if (!matches)
        return false;
      const year = +matches[1];
      const month = +matches[2];
      const day = +matches[3];
      return month >= 1 && month <= 12 && day >= 1 && day <= (month === 2 && isLeapYear(year) ? 29 : DAYS[month]);
    }
    function compareDate(d1, d2) {
      if (!(d1 && d2))
        return void 0;
      if (d1 > d2)
        return 1;
      if (d1 < d2)
        return -1;
      return 0;
    }
    var TIME = /^(\d\d):(\d\d):(\d\d(?:\.\d+)?)(z|([+-])(\d\d)(?::?(\d\d))?)?$/i;
    function getTime(strictTimeZone) {
      return function time(str) {
        const matches = TIME.exec(str);
        if (!matches)
          return false;
        const hr = +matches[1];
        const min = +matches[2];
        const sec = +matches[3];
        const tz = matches[4];
        const tzSign = matches[5] === "-" ? -1 : 1;
        const tzH = +(matches[6] || 0);
        const tzM = +(matches[7] || 0);
        if (tzH > 23 || tzM > 59 || strictTimeZone && !tz)
          return false;
        if (hr <= 23 && min <= 59 && sec < 60)
          return true;
        const utcMin = min - tzM * tzSign;
        const utcHr = hr - tzH * tzSign - (utcMin < 0 ? 1 : 0);
        return (utcHr === 23 || utcHr === -1) && (utcMin === 59 || utcMin === -1) && sec < 61;
      };
    }
    function compareTime(s1, s2) {
      if (!(s1 && s2))
        return void 0;
      const t1 = (/* @__PURE__ */ new Date("2020-01-01T" + s1)).valueOf();
      const t2 = (/* @__PURE__ */ new Date("2020-01-01T" + s2)).valueOf();
      if (!(t1 && t2))
        return void 0;
      return t1 - t2;
    }
    function compareIsoTime(t1, t2) {
      if (!(t1 && t2))
        return void 0;
      const a1 = TIME.exec(t1);
      const a2 = TIME.exec(t2);
      if (!(a1 && a2))
        return void 0;
      t1 = a1[1] + a1[2] + a1[3];
      t2 = a2[1] + a2[2] + a2[3];
      if (t1 > t2)
        return 1;
      if (t1 < t2)
        return -1;
      return 0;
    }
    var DATE_TIME_SEPARATOR = /t|\s/i;
    function getDateTime(strictTimeZone) {
      const time = getTime(strictTimeZone);
      return function date_time(str) {
        const dateTime = str.split(DATE_TIME_SEPARATOR);
        return dateTime.length === 2 && date(dateTime[0]) && time(dateTime[1]);
      };
    }
    function compareDateTime(dt1, dt2) {
      if (!(dt1 && dt2))
        return void 0;
      const d1 = new Date(dt1).valueOf();
      const d2 = new Date(dt2).valueOf();
      if (!(d1 && d2))
        return void 0;
      return d1 - d2;
    }
    function compareIsoDateTime(dt1, dt2) {
      if (!(dt1 && dt2))
        return void 0;
      const [d1, t1] = dt1.split(DATE_TIME_SEPARATOR);
      const [d2, t2] = dt2.split(DATE_TIME_SEPARATOR);
      const res = compareDate(d1, d2);
      if (res === void 0)
        return void 0;
      return res || compareTime(t1, t2);
    }
    var NOT_URI_FRAGMENT = /\/|:/;
    var URI = /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)(?:\?(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i;
    function uri(str) {
      return NOT_URI_FRAGMENT.test(str) && URI.test(str);
    }
    var BYTE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/gm;
    function byte(str) {
      BYTE.lastIndex = 0;
      return BYTE.test(str);
    }
    var MIN_INT32 = -(2 ** 31);
    var MAX_INT32 = 2 ** 31 - 1;
    function validateInt32(value) {
      return Number.isInteger(value) && value <= MAX_INT32 && value >= MIN_INT32;
    }
    function validateInt64(value) {
      return Number.isInteger(value);
    }
    function validateNumber() {
      return true;
    }
    var Z_ANCHOR = /[^\\]\\Z/;
    function regex(str) {
      if (Z_ANCHOR.test(str))
        return false;
      try {
        new RegExp(str);
        return true;
      } catch (e) {
        return false;
      }
    }
  }
});

// src/scaffold-site.ts
import { existsSync as existsSync2, lstatSync, mkdirSync, readFileSync as readFileSync2, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join as join2, relative, resolve } from "node:path";
import { fileURLToPath as fileURLToPath2 } from "node:url";

// src/lib/cli.ts
import { realpathSync } from "node:fs";
import { parseArgs as nodeParseArgs } from "node:util";
import { fileURLToPath } from "node:url";
var EXIT = { ok: 0, rejected: 1, usage: 2, runtime: 3 };
function isMain(metaUrl) {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}
var UsageError = class extends Error {
};
var withUsage = (message, usage) => new UsageError(usage ? `${message}
${usage}` : message);
function parseArgs(argv, spec = {}) {
  const options = {};
  for (const name of spec.string ?? []) options[name] = { type: "string" };
  for (const name of spec.boolean ?? []) options[name] = { type: "boolean" };
  for (const name of spec.multiple ?? []) options[name] = { type: "string", multiple: true };
  let parsed;
  try {
    parsed = nodeParseArgs({ args: argv, options, allowPositionals: true, strict: true });
  } catch (err) {
    throw withUsage(err.message, spec.usage);
  }
  const { min = 0, max = Number.POSITIVE_INFINITY } = spec.positionals ?? {};
  if (parsed.positionals.length < min || parsed.positionals.length > max) throw withUsage("wrong number of arguments", spec.usage);
  const result = { strings: {}, flags: {}, lists: {}, positionals: parsed.positionals };
  for (const [name, value] of Object.entries(parsed.values)) {
    if (Array.isArray(value)) result.lists[name] = value;
    else if (typeof value === "string") result.strings[name] = value;
    else if (value === true) result.flags[name] = true;
  }
  return result;
}
async function execute(body) {
  try {
    return await body();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(err instanceof UsageError ? message : `\u2718 ${message}`);
    return err instanceof UsageError ? EXIT.usage : EXIT.runtime;
  }
}
async function runMain(main2) {
  process.exitCode = await execute(() => main2(process.argv.slice(2)));
}

// ../templates/site-core/modules/options.ts
var MODULE_NAMES = ["timeline", "map", "feedImport", "scheduling"];
var SCHEDULING_HOSTS = ["calendly.com", "cal.com"];
var SCHEDULING_PREFIXES = ["", "www.", "app."];
var SCHEDULING_ALLOWED = SCHEDULING_HOSTS.flatMap((host) => SCHEDULING_PREFIXES.map((prefix) => `${prefix}${host}`));
function parseSchedulingUrl(raw) {
  if (!raw) return void 0;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return void 0;
  }
  return url.protocol === "https:" && SCHEDULING_ALLOWED.includes(url.hostname) ? url : void 0;
}
function parseMapStyle(raw) {
  if (!raw) return void 0;
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  try {
    return new URL(raw).protocol === "https:" ? raw : void 0;
  } catch {
    return void 0;
  }
}
function parseHttpsOrigin(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && raw === url.origin ? url.origin : void 0;
  } catch {
    return void 0;
  }
}
function parseFeedUrl(raw) {
  if (!raw) return void 0;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url : void 0;
  } catch {
    return void 0;
  }
}

// src/lib/modules.ts
function checkScheduling(url) {
  if (!parseSchedulingUrl(url)) throw new UsageError(`modules.scheduling.url must be an https link on ${SCHEDULING_HOSTS.join(" or ")}, got "${url}"`);
}
function checkFeed(url) {
  if (!parseFeedUrl(url)) throw new UsageError(`modules.feedImport.url must be an http(s) feed URL, got "${url}"`);
}
function checkMapStyle(style) {
  if (!parseMapStyle(style)) throw new UsageError(`modules.map.style must be an https URL or a path on the site, got "${style}"`);
}
function checkMapHosts(hosts) {
  for (const host of hosts) {
    if (!parseHttpsOrigin(host)) throw new UsageError(`modules.map.hosts entries must be https origins like https://tiles.example.org, got "${host}"`);
  }
}
var isObject = (value) => typeof value === "object" && value !== null;
function moduleOptions(modules) {
  const options = {};
  const map = modules?.map;
  if (isObject(map)) {
    if (map.style !== void 0) checkMapStyle(map.style);
    if (map.hosts !== void 0) checkMapHosts(map.hosts);
    options.map = { ...map.places ? { places: map.places } : {}, ...map.style ? { style: map.style } : {}, ...map.hosts?.length ? { hosts: map.hosts } : {} };
  }
  const feed = modules?.feedImport;
  if (isObject(feed) && feed.url) {
    checkFeed(feed.url);
    options.feedImport = { url: feed.url };
  }
  const scheduling = modules?.scheduling;
  if (isObject(scheduling) && scheduling.url) {
    checkScheduling(scheduling.url);
    options.scheduling = { url: scheduling.url };
  }
  return Object.keys(options).length ? options : void 0;
}

// src/lib/profile-load.ts
import { readFileSync } from "node:fs";
function loadProfile(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    throw new Error(`cannot read profile ${path}: ${err.message}`);
  }
}

// src/lib/generated/profile-validator.js
var profile_validator_default = validate20;
var schema31 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://career-kit.invalid/schema/career-profile.schema.json", "title": "career-kit career profile", "description": "JSON Resume v1 plus the x-careerkit extension. Dates are YYYY, YYYY-MM or YYYY-MM-DD; an absent endDate means present.", "type": "object", "required": ["basics"], "properties": { "basics": { "type": "object", "required": ["name"], "properties": { "name": { "type": "string", "minLength": 1 }, "label": { "type": "string" }, "image": { "type": "string" }, "email": { "type": "string", "format": "email" }, "phone": { "type": "string" }, "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" }, "summary": { "type": "string" }, "location": { "type": "object", "properties": { "address": { "type": "string" }, "postalCode": { "type": "string" }, "city": { "type": "string" }, "countryCode": { "type": "string" }, "region": { "type": "string" } } }, "profiles": { "type": "array", "items": { "type": "object", "required": ["network", "url"], "properties": { "network": { "type": "string" }, "username": { "type": "string" }, "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" } } } } } }, "work": { "type": "array", "items": { "type": "object", "required": ["name", "position", "startDate"], "properties": { "name": { "type": "string", "minLength": 1 }, "position": { "type": "string", "minLength": 1 }, "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" }, "startDate": { "$ref": "#/$defs/date" }, "endDate": { "$ref": "#/$defs/date" }, "summary": { "type": "string" }, "highlights": { "type": "array", "items": { "type": "string", "minLength": 1 } } } } }, "education": { "type": "array", "items": { "type": "object", "required": ["institution"], "properties": { "institution": { "type": "string", "minLength": 1 }, "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" }, "area": { "type": "string" }, "studyType": { "type": "string" }, "startDate": { "$ref": "#/$defs/date" }, "endDate": { "$ref": "#/$defs/date" }, "score": { "type": "string" } } } }, "skills": { "type": "array", "items": { "type": "object", "required": ["name"], "properties": { "name": { "type": "string", "minLength": 1 }, "level": { "type": "string" }, "keywords": { "type": "array", "items": { "type": "string", "minLength": 1 } } } } }, "projects": { "type": "array", "items": { "type": "object", "required": ["name"], "properties": { "name": { "type": "string", "minLength": 1 }, "description": { "type": "string" }, "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" }, "startDate": { "$ref": "#/$defs/date" }, "endDate": { "$ref": "#/$defs/date" }, "highlights": { "type": "array", "items": { "type": "string", "minLength": 1 } } } } }, "certificates": { "type": "array", "items": { "type": "object", "required": ["name"], "properties": { "name": { "type": "string" }, "date": { "$ref": "#/$defs/date" }, "issuer": { "type": "string" }, "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" } } } }, "publications": { "type": "array", "items": { "type": "object", "required": ["name"], "properties": { "name": { "type": "string" }, "publisher": { "type": "string" }, "releaseDate": { "$ref": "#/$defs/date" }, "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" }, "summary": { "type": "string" } } } }, "awards": { "type": "array", "items": { "type": "object", "required": ["title"], "properties": { "title": { "type": "string" }, "date": { "$ref": "#/$defs/date" }, "awarder": { "type": "string" }, "summary": { "type": "string" } } } }, "languages": { "type": "array", "items": { "type": "object", "required": ["language"], "properties": { "language": { "type": "string" }, "fluency": { "type": "string" } } } }, "interests": { "type": "array", "items": { "type": "object", "required": ["name"], "properties": { "name": { "type": "string" }, "keywords": { "type": "array", "items": { "type": "string" } } } } }, "references": { "type": "array", "items": { "type": "object", "required": ["name"], "properties": { "name": { "type": "string" }, "reference": { "type": "string" } } } }, "x-careerkit": { "$ref": "#/$defs/careerkit" } }, "$defs": { "date": { "description": "YYYY, YYYY-MM or YYYY-MM-DD", "type": "string", "pattern": "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$" }, "careerkit": { "type": "object", "required": ["version"], "additionalProperties": false, "properties": { "version": { "const": "1" }, "sources": { "description": "Map of fact path (JSON pointer such as /work/0/highlights/2) to where the fact came from. A pointer also covers every fact beneath it.", "type": "object", "propertyNames": { "pattern": "^(/[^/]*)*$" }, "additionalProperties": { "type": "object", "required": ["source", "ref"], "additionalProperties": false, "properties": { "source": { "enum": ["resume", "repo", "site", "interview"] }, "ref": { "type": "string", "minLength": 1 } } } }, "work": { "description": "Parallel to work[]: extra labels per role.", "type": "array", "items": { "type": "object", "additionalProperties": false, "properties": { "domain": { "type": "string" }, "highlightsPair": { "type": "array", "items": { "type": "string" }, "minItems": 2, "maxItems": 2 } } } }, "privacy": { "description": "Where each contact field may appear. Missing flags use defaults: phone and address are resume-only; email and location show everywhere.", "type": "object", "additionalProperties": false, "properties": { "phone": { "$ref": "#/$defs/privacyFlags" }, "email": { "$ref": "#/$defs/privacyFlags" }, "address": { "$ref": "#/$defs/privacyFlags" }, "location": { "$ref": "#/$defs/privacyFlags" } } }, "targetRoles": { "type": "array", "items": { "type": "string" } }, "resume": { "description": 'Resume defaults: optional sections (only "projects" is optional; it renders after Experience) and the preset to use when --preset is not given.', "type": "object", "additionalProperties": false, "properties": { "sections": { "type": "array", "items": { "enum": ["projects"] } }, "preset": { "type": "string" } } }, "site": { "type": "object", "additionalProperties": false, "properties": { "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" }, "audience": { "type": "string" }, "updated": { "type": "string", "pattern": "^\\d{4}-\\d{2}-\\d{2}$", "description": "YYYY-MM-DD the site content last changed; drives sitemap lastmod. Defaults to the latest date in the profile." }, "theme": { "enum": ["professional", "playful", "product", "fallback"] }, "sections": { "type": "array", "items": { "type": "string" }, "description": "Reserved: recorded from the profile interview but not read by any theme or script yet." }, "modules": { "type": "object", "additionalProperties": false, "properties": { "timeline": { "type": "boolean" }, "map": { "oneOf": [{ "type": "boolean" }, { "type": "object", "additionalProperties": false, "properties": { "places": { "type": "array", "items": { "type": "object", "required": ["name", "lat", "lng"], "additionalProperties": false, "properties": { "name": { "type": "string" }, "lat": { "type": "number", "minimum": -90, "maximum": 90 }, "lng": { "type": "number", "minimum": -180, "maximum": 180 } } } }, "style": { "type": "string", "pattern": "^(https://|/[^/])", "description": "MapLibre style URL (https, or a path on the site). When set, the interactive map loads once the section scrolls into view; omit it to keep the static SVG map and make no third-party request." }, "hosts": { "type": "array", "items": { "type": "string", "pattern": "^https://[^/\\s;*]+$" }, "description": "Extra https origins (tiles, glyphs, sprites) the interactive map may contact; added to the site's Content-Security-Policy." } } }] }, "feedImport": { "oneOf": [{ "type": "boolean" }, { "type": "object", "additionalProperties": false, "properties": { "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" } } }] }, "scheduling": { "oneOf": [{ "type": "boolean" }, { "type": "object", "additionalProperties": false, "properties": { "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" } } }] } } }, "aiCrawlers": { "enum": ["allow", "block-training"], "default": "allow" }, "twitter": { "type": "string" } } }, "writing": { "type": "array", "items": { "type": "object", "required": ["title", "url"], "additionalProperties": false, "properties": { "title": { "type": "string" }, "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" }, "date": { "$ref": "#/$defs/date" }, "description": { "type": "string" } } } } } }, "privacyFlags": { "type": "object", "additionalProperties": false, "properties": { "resume": { "type": "boolean" }, "site": { "type": "boolean" }, "resumeJson": { "type": "boolean" }, "pdf": { "type": "boolean" } } } } };
var schema32 = { "description": "YYYY, YYYY-MM or YYYY-MM-DD", "type": "string", "pattern": "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$" };
var func1 = require_ucs2length().default;
var formats0 = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;
var formats2 = require_formats().fullFormats.uri;
var pattern4 = new RegExp("^(https?://|mailto:)", "u");
var pattern7 = new RegExp("^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$", "u");
var schema41 = { "type": "object", "required": ["version"], "additionalProperties": false, "properties": { "version": { "const": "1" }, "sources": { "description": "Map of fact path (JSON pointer such as /work/0/highlights/2) to where the fact came from. A pointer also covers every fact beneath it.", "type": "object", "propertyNames": { "pattern": "^(/[^/]*)*$" }, "additionalProperties": { "type": "object", "required": ["source", "ref"], "additionalProperties": false, "properties": { "source": { "enum": ["resume", "repo", "site", "interview"] }, "ref": { "type": "string", "minLength": 1 } } } }, "work": { "description": "Parallel to work[]: extra labels per role.", "type": "array", "items": { "type": "object", "additionalProperties": false, "properties": { "domain": { "type": "string" }, "highlightsPair": { "type": "array", "items": { "type": "string" }, "minItems": 2, "maxItems": 2 } } } }, "privacy": { "description": "Where each contact field may appear. Missing flags use defaults: phone and address are resume-only; email and location show everywhere.", "type": "object", "additionalProperties": false, "properties": { "phone": { "$ref": "#/$defs/privacyFlags" }, "email": { "$ref": "#/$defs/privacyFlags" }, "address": { "$ref": "#/$defs/privacyFlags" }, "location": { "$ref": "#/$defs/privacyFlags" } } }, "targetRoles": { "type": "array", "items": { "type": "string" } }, "resume": { "description": 'Resume defaults: optional sections (only "projects" is optional; it renders after Experience) and the preset to use when --preset is not given.', "type": "object", "additionalProperties": false, "properties": { "sections": { "type": "array", "items": { "enum": ["projects"] } }, "preset": { "type": "string" } } }, "site": { "type": "object", "additionalProperties": false, "properties": { "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" }, "audience": { "type": "string" }, "updated": { "type": "string", "pattern": "^\\d{4}-\\d{2}-\\d{2}$", "description": "YYYY-MM-DD the site content last changed; drives sitemap lastmod. Defaults to the latest date in the profile." }, "theme": { "enum": ["professional", "playful", "product", "fallback"] }, "sections": { "type": "array", "items": { "type": "string" }, "description": "Reserved: recorded from the profile interview but not read by any theme or script yet." }, "modules": { "type": "object", "additionalProperties": false, "properties": { "timeline": { "type": "boolean" }, "map": { "oneOf": [{ "type": "boolean" }, { "type": "object", "additionalProperties": false, "properties": { "places": { "type": "array", "items": { "type": "object", "required": ["name", "lat", "lng"], "additionalProperties": false, "properties": { "name": { "type": "string" }, "lat": { "type": "number", "minimum": -90, "maximum": 90 }, "lng": { "type": "number", "minimum": -180, "maximum": 180 } } } }, "style": { "type": "string", "pattern": "^(https://|/[^/])", "description": "MapLibre style URL (https, or a path on the site). When set, the interactive map loads once the section scrolls into view; omit it to keep the static SVG map and make no third-party request." }, "hosts": { "type": "array", "items": { "type": "string", "pattern": "^https://[^/\\s;*]+$" }, "description": "Extra https origins (tiles, glyphs, sprites) the interactive map may contact; added to the site's Content-Security-Policy." } } }] }, "feedImport": { "oneOf": [{ "type": "boolean" }, { "type": "object", "additionalProperties": false, "properties": { "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" } } }] }, "scheduling": { "oneOf": [{ "type": "boolean" }, { "type": "object", "additionalProperties": false, "properties": { "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" } } }] } } }, "aiCrawlers": { "enum": ["allow", "block-training"], "default": "allow" }, "twitter": { "type": "string" } } }, "writing": { "type": "array", "items": { "type": "object", "required": ["title", "url"], "additionalProperties": false, "properties": { "title": { "type": "string" }, "url": { "type": "string", "format": "uri", "pattern": "^(https?://|mailto:)" }, "date": { "$ref": "#/$defs/date" }, "description": { "type": "string" } } } } } };
var schema42 = { "type": "object", "additionalProperties": false, "properties": { "resume": { "type": "boolean" }, "site": { "type": "boolean" }, "resumeJson": { "type": "boolean" }, "pdf": { "type": "boolean" } } };
var pattern20 = new RegExp("^(/[^/]*)*$", "u");
var pattern22 = new RegExp("^\\d{4}-\\d{2}-\\d{2}$", "u");
var pattern23 = new RegExp("^(https://|/[^/])", "u");
var pattern24 = new RegExp("^https://[^/\\s;*]+$", "u");
function validate21(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate21.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.version === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "version" }, message: "must have required property 'version'", schema: schema41.required, parentSchema: schema41, data };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "version" || key0 === "sources" || key0 === "work" || key0 === "privacy" || key0 === "targetRoles" || key0 === "resume" || key0 === "site" || key0 === "writing")) {
        const err1 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties", schema: false, parentSchema: schema41, data };
        if (vErrors === null) {
          vErrors = [err1];
        } else {
          vErrors.push(err1);
        }
        errors++;
      }
    }
    if (data.version !== void 0) {
      let data0 = data.version;
      if ("1" !== data0) {
        const err2 = { instancePath: instancePath + "/version", schemaPath: "#/properties/version/const", keyword: "const", params: { allowedValue: "1" }, message: "must be equal to constant", schema: "1", parentSchema: schema41.properties.version, data: data0 };
        if (vErrors === null) {
          vErrors = [err2];
        } else {
          vErrors.push(err2);
        }
        errors++;
      }
    }
    if (data.sources !== void 0) {
      let data1 = data.sources;
      if (data1 && typeof data1 == "object" && !Array.isArray(data1)) {
        for (const key1 in data1) {
          const _errs5 = errors;
          if (typeof key1 === "string") {
            if (!pattern20.test(key1)) {
              const err3 = { instancePath: instancePath + "/sources", schemaPath: "#/properties/sources/propertyNames/pattern", keyword: "pattern", params: { pattern: "^(/[^/]*)*$" }, message: 'must match pattern "^(/[^/]*)*$"', schema: "^(/[^/]*)*$", parentSchema: schema41.properties.sources.propertyNames, data: key1, propertyName: key1 };
              if (vErrors === null) {
                vErrors = [err3];
              } else {
                vErrors.push(err3);
              }
              errors++;
            }
          }
          var valid1 = _errs5 === errors;
          if (!valid1) {
            const err4 = { instancePath: instancePath + "/sources", schemaPath: "#/properties/sources/propertyNames", keyword: "propertyNames", params: { propertyName: key1 }, message: "property name must be valid", schema: schema41.properties.sources.propertyNames, parentSchema: schema41.properties.sources, data: data1 };
            if (vErrors === null) {
              vErrors = [err4];
            } else {
              vErrors.push(err4);
            }
            errors++;
          }
        }
        for (const key2 in data1) {
          let data2 = data1[key2];
          if (data2 && typeof data2 == "object" && !Array.isArray(data2)) {
            if (data2.source === void 0) {
              const err5 = { instancePath: instancePath + "/sources/" + key2.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/sources/additionalProperties/required", keyword: "required", params: { missingProperty: "source" }, message: "must have required property 'source'", schema: schema41.properties.sources.additionalProperties.required, parentSchema: schema41.properties.sources.additionalProperties, data: data2 };
              if (vErrors === null) {
                vErrors = [err5];
              } else {
                vErrors.push(err5);
              }
              errors++;
            }
            if (data2.ref === void 0) {
              const err6 = { instancePath: instancePath + "/sources/" + key2.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/sources/additionalProperties/required", keyword: "required", params: { missingProperty: "ref" }, message: "must have required property 'ref'", schema: schema41.properties.sources.additionalProperties.required, parentSchema: schema41.properties.sources.additionalProperties, data: data2 };
              if (vErrors === null) {
                vErrors = [err6];
              } else {
                vErrors.push(err6);
              }
              errors++;
            }
            for (const key3 in data2) {
              if (!(key3 === "source" || key3 === "ref")) {
                const err7 = { instancePath: instancePath + "/sources/" + key2.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/sources/additionalProperties/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key3 }, message: "must NOT have additional properties", schema: false, parentSchema: schema41.properties.sources.additionalProperties, data: data2 };
                if (vErrors === null) {
                  vErrors = [err7];
                } else {
                  vErrors.push(err7);
                }
                errors++;
              }
            }
            if (data2.source !== void 0) {
              let data3 = data2.source;
              if (!(data3 === "resume" || data3 === "repo" || data3 === "site" || data3 === "interview")) {
                const err8 = { instancePath: instancePath + "/sources/" + key2.replace(/~/g, "~0").replace(/\//g, "~1") + "/source", schemaPath: "#/properties/sources/additionalProperties/properties/source/enum", keyword: "enum", params: { allowedValues: schema41.properties.sources.additionalProperties.properties.source.enum }, message: "must be equal to one of the allowed values", schema: schema41.properties.sources.additionalProperties.properties.source.enum, parentSchema: schema41.properties.sources.additionalProperties.properties.source, data: data3 };
                if (vErrors === null) {
                  vErrors = [err8];
                } else {
                  vErrors.push(err8);
                }
                errors++;
              }
            }
            if (data2.ref !== void 0) {
              let data4 = data2.ref;
              if (typeof data4 === "string") {
                if (func1(data4) < 1) {
                  const err9 = { instancePath: instancePath + "/sources/" + key2.replace(/~/g, "~0").replace(/\//g, "~1") + "/ref", schemaPath: "#/properties/sources/additionalProperties/properties/ref/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", schema: 1, parentSchema: schema41.properties.sources.additionalProperties.properties.ref, data: data4 };
                  if (vErrors === null) {
                    vErrors = [err9];
                  } else {
                    vErrors.push(err9);
                  }
                  errors++;
                }
              } else {
                const err10 = { instancePath: instancePath + "/sources/" + key2.replace(/~/g, "~0").replace(/\//g, "~1") + "/ref", schemaPath: "#/properties/sources/additionalProperties/properties/ref/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.sources.additionalProperties.properties.ref.type, parentSchema: schema41.properties.sources.additionalProperties.properties.ref, data: data4 };
                if (vErrors === null) {
                  vErrors = [err10];
                } else {
                  vErrors.push(err10);
                }
                errors++;
              }
            }
          } else {
            const err11 = { instancePath: instancePath + "/sources/" + key2.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/sources/additionalProperties/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema41.properties.sources.additionalProperties.type, parentSchema: schema41.properties.sources.additionalProperties, data: data2 };
            if (vErrors === null) {
              vErrors = [err11];
            } else {
              vErrors.push(err11);
            }
            errors++;
          }
        }
      } else {
        const err12 = { instancePath: instancePath + "/sources", schemaPath: "#/properties/sources/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema41.properties.sources.type, parentSchema: schema41.properties.sources, data: data1 };
        if (vErrors === null) {
          vErrors = [err12];
        } else {
          vErrors.push(err12);
        }
        errors++;
      }
    }
    if (data.work !== void 0) {
      let data5 = data.work;
      if (Array.isArray(data5)) {
        const len0 = data5.length;
        for (let i0 = 0; i0 < len0; i0++) {
          let data6 = data5[i0];
          if (data6 && typeof data6 == "object" && !Array.isArray(data6)) {
            for (const key4 in data6) {
              if (!(key4 === "domain" || key4 === "highlightsPair")) {
                const err13 = { instancePath: instancePath + "/work/" + i0, schemaPath: "#/properties/work/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key4 }, message: "must NOT have additional properties", schema: false, parentSchema: schema41.properties.work.items, data: data6 };
                if (vErrors === null) {
                  vErrors = [err13];
                } else {
                  vErrors.push(err13);
                }
                errors++;
              }
            }
            if (data6.domain !== void 0) {
              let data7 = data6.domain;
              if (typeof data7 !== "string") {
                const err14 = { instancePath: instancePath + "/work/" + i0 + "/domain", schemaPath: "#/properties/work/items/properties/domain/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.work.items.properties.domain.type, parentSchema: schema41.properties.work.items.properties.domain, data: data7 };
                if (vErrors === null) {
                  vErrors = [err14];
                } else {
                  vErrors.push(err14);
                }
                errors++;
              }
            }
            if (data6.highlightsPair !== void 0) {
              let data8 = data6.highlightsPair;
              if (Array.isArray(data8)) {
                if (data8.length > 2) {
                  const err15 = { instancePath: instancePath + "/work/" + i0 + "/highlightsPair", schemaPath: "#/properties/work/items/properties/highlightsPair/maxItems", keyword: "maxItems", params: { limit: 2 }, message: "must NOT have more than 2 items", schema: 2, parentSchema: schema41.properties.work.items.properties.highlightsPair, data: data8 };
                  if (vErrors === null) {
                    vErrors = [err15];
                  } else {
                    vErrors.push(err15);
                  }
                  errors++;
                }
                if (data8.length < 2) {
                  const err16 = { instancePath: instancePath + "/work/" + i0 + "/highlightsPair", schemaPath: "#/properties/work/items/properties/highlightsPair/minItems", keyword: "minItems", params: { limit: 2 }, message: "must NOT have fewer than 2 items", schema: 2, parentSchema: schema41.properties.work.items.properties.highlightsPair, data: data8 };
                  if (vErrors === null) {
                    vErrors = [err16];
                  } else {
                    vErrors.push(err16);
                  }
                  errors++;
                }
                const len1 = data8.length;
                for (let i1 = 0; i1 < len1; i1++) {
                  let data9 = data8[i1];
                  if (typeof data9 !== "string") {
                    const err17 = { instancePath: instancePath + "/work/" + i0 + "/highlightsPair/" + i1, schemaPath: "#/properties/work/items/properties/highlightsPair/items/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.work.items.properties.highlightsPair.items.type, parentSchema: schema41.properties.work.items.properties.highlightsPair.items, data: data9 };
                    if (vErrors === null) {
                      vErrors = [err17];
                    } else {
                      vErrors.push(err17);
                    }
                    errors++;
                  }
                }
              } else {
                const err18 = { instancePath: instancePath + "/work/" + i0 + "/highlightsPair", schemaPath: "#/properties/work/items/properties/highlightsPair/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema41.properties.work.items.properties.highlightsPair.type, parentSchema: schema41.properties.work.items.properties.highlightsPair, data: data8 };
                if (vErrors === null) {
                  vErrors = [err18];
                } else {
                  vErrors.push(err18);
                }
                errors++;
              }
            }
          } else {
            const err19 = { instancePath: instancePath + "/work/" + i0, schemaPath: "#/properties/work/items/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema41.properties.work.items.type, parentSchema: schema41.properties.work.items, data: data6 };
            if (vErrors === null) {
              vErrors = [err19];
            } else {
              vErrors.push(err19);
            }
            errors++;
          }
        }
      } else {
        const err20 = { instancePath: instancePath + "/work", schemaPath: "#/properties/work/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema41.properties.work.type, parentSchema: schema41.properties.work, data: data5 };
        if (vErrors === null) {
          vErrors = [err20];
        } else {
          vErrors.push(err20);
        }
        errors++;
      }
    }
    if (data.privacy !== void 0) {
      let data10 = data.privacy;
      if (data10 && typeof data10 == "object" && !Array.isArray(data10)) {
        for (const key5 in data10) {
          if (!(key5 === "phone" || key5 === "email" || key5 === "address" || key5 === "location")) {
            const err21 = { instancePath: instancePath + "/privacy", schemaPath: "#/properties/privacy/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key5 }, message: "must NOT have additional properties", schema: false, parentSchema: schema41.properties.privacy, data: data10 };
            if (vErrors === null) {
              vErrors = [err21];
            } else {
              vErrors.push(err21);
            }
            errors++;
          }
        }
        if (data10.phone !== void 0) {
          let data11 = data10.phone;
          if (data11 && typeof data11 == "object" && !Array.isArray(data11)) {
            for (const key6 in data11) {
              if (!(key6 === "resume" || key6 === "site" || key6 === "resumeJson" || key6 === "pdf")) {
                const err22 = { instancePath: instancePath + "/privacy/phone", schemaPath: "#/$defs/privacyFlags/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key6 }, message: "must NOT have additional properties", schema: false, parentSchema: schema42, data: data11 };
                if (vErrors === null) {
                  vErrors = [err22];
                } else {
                  vErrors.push(err22);
                }
                errors++;
              }
            }
            if (data11.resume !== void 0) {
              let data12 = data11.resume;
              if (typeof data12 !== "boolean") {
                const err23 = { instancePath: instancePath + "/privacy/phone/resume", schemaPath: "#/$defs/privacyFlags/properties/resume/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.resume.type, parentSchema: schema42.properties.resume, data: data12 };
                if (vErrors === null) {
                  vErrors = [err23];
                } else {
                  vErrors.push(err23);
                }
                errors++;
              }
            }
            if (data11.site !== void 0) {
              let data13 = data11.site;
              if (typeof data13 !== "boolean") {
                const err24 = { instancePath: instancePath + "/privacy/phone/site", schemaPath: "#/$defs/privacyFlags/properties/site/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.site.type, parentSchema: schema42.properties.site, data: data13 };
                if (vErrors === null) {
                  vErrors = [err24];
                } else {
                  vErrors.push(err24);
                }
                errors++;
              }
            }
            if (data11.resumeJson !== void 0) {
              let data14 = data11.resumeJson;
              if (typeof data14 !== "boolean") {
                const err25 = { instancePath: instancePath + "/privacy/phone/resumeJson", schemaPath: "#/$defs/privacyFlags/properties/resumeJson/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.resumeJson.type, parentSchema: schema42.properties.resumeJson, data: data14 };
                if (vErrors === null) {
                  vErrors = [err25];
                } else {
                  vErrors.push(err25);
                }
                errors++;
              }
            }
            if (data11.pdf !== void 0) {
              let data15 = data11.pdf;
              if (typeof data15 !== "boolean") {
                const err26 = { instancePath: instancePath + "/privacy/phone/pdf", schemaPath: "#/$defs/privacyFlags/properties/pdf/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.pdf.type, parentSchema: schema42.properties.pdf, data: data15 };
                if (vErrors === null) {
                  vErrors = [err26];
                } else {
                  vErrors.push(err26);
                }
                errors++;
              }
            }
          } else {
            const err27 = { instancePath: instancePath + "/privacy/phone", schemaPath: "#/$defs/privacyFlags/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema42.type, parentSchema: schema42, data: data11 };
            if (vErrors === null) {
              vErrors = [err27];
            } else {
              vErrors.push(err27);
            }
            errors++;
          }
        }
        if (data10.email !== void 0) {
          let data16 = data10.email;
          if (data16 && typeof data16 == "object" && !Array.isArray(data16)) {
            for (const key7 in data16) {
              if (!(key7 === "resume" || key7 === "site" || key7 === "resumeJson" || key7 === "pdf")) {
                const err28 = { instancePath: instancePath + "/privacy/email", schemaPath: "#/$defs/privacyFlags/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key7 }, message: "must NOT have additional properties", schema: false, parentSchema: schema42, data: data16 };
                if (vErrors === null) {
                  vErrors = [err28];
                } else {
                  vErrors.push(err28);
                }
                errors++;
              }
            }
            if (data16.resume !== void 0) {
              let data17 = data16.resume;
              if (typeof data17 !== "boolean") {
                const err29 = { instancePath: instancePath + "/privacy/email/resume", schemaPath: "#/$defs/privacyFlags/properties/resume/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.resume.type, parentSchema: schema42.properties.resume, data: data17 };
                if (vErrors === null) {
                  vErrors = [err29];
                } else {
                  vErrors.push(err29);
                }
                errors++;
              }
            }
            if (data16.site !== void 0) {
              let data18 = data16.site;
              if (typeof data18 !== "boolean") {
                const err30 = { instancePath: instancePath + "/privacy/email/site", schemaPath: "#/$defs/privacyFlags/properties/site/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.site.type, parentSchema: schema42.properties.site, data: data18 };
                if (vErrors === null) {
                  vErrors = [err30];
                } else {
                  vErrors.push(err30);
                }
                errors++;
              }
            }
            if (data16.resumeJson !== void 0) {
              let data19 = data16.resumeJson;
              if (typeof data19 !== "boolean") {
                const err31 = { instancePath: instancePath + "/privacy/email/resumeJson", schemaPath: "#/$defs/privacyFlags/properties/resumeJson/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.resumeJson.type, parentSchema: schema42.properties.resumeJson, data: data19 };
                if (vErrors === null) {
                  vErrors = [err31];
                } else {
                  vErrors.push(err31);
                }
                errors++;
              }
            }
            if (data16.pdf !== void 0) {
              let data20 = data16.pdf;
              if (typeof data20 !== "boolean") {
                const err32 = { instancePath: instancePath + "/privacy/email/pdf", schemaPath: "#/$defs/privacyFlags/properties/pdf/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.pdf.type, parentSchema: schema42.properties.pdf, data: data20 };
                if (vErrors === null) {
                  vErrors = [err32];
                } else {
                  vErrors.push(err32);
                }
                errors++;
              }
            }
          } else {
            const err33 = { instancePath: instancePath + "/privacy/email", schemaPath: "#/$defs/privacyFlags/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema42.type, parentSchema: schema42, data: data16 };
            if (vErrors === null) {
              vErrors = [err33];
            } else {
              vErrors.push(err33);
            }
            errors++;
          }
        }
        if (data10.address !== void 0) {
          let data21 = data10.address;
          if (data21 && typeof data21 == "object" && !Array.isArray(data21)) {
            for (const key8 in data21) {
              if (!(key8 === "resume" || key8 === "site" || key8 === "resumeJson" || key8 === "pdf")) {
                const err34 = { instancePath: instancePath + "/privacy/address", schemaPath: "#/$defs/privacyFlags/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key8 }, message: "must NOT have additional properties", schema: false, parentSchema: schema42, data: data21 };
                if (vErrors === null) {
                  vErrors = [err34];
                } else {
                  vErrors.push(err34);
                }
                errors++;
              }
            }
            if (data21.resume !== void 0) {
              let data22 = data21.resume;
              if (typeof data22 !== "boolean") {
                const err35 = { instancePath: instancePath + "/privacy/address/resume", schemaPath: "#/$defs/privacyFlags/properties/resume/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.resume.type, parentSchema: schema42.properties.resume, data: data22 };
                if (vErrors === null) {
                  vErrors = [err35];
                } else {
                  vErrors.push(err35);
                }
                errors++;
              }
            }
            if (data21.site !== void 0) {
              let data23 = data21.site;
              if (typeof data23 !== "boolean") {
                const err36 = { instancePath: instancePath + "/privacy/address/site", schemaPath: "#/$defs/privacyFlags/properties/site/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.site.type, parentSchema: schema42.properties.site, data: data23 };
                if (vErrors === null) {
                  vErrors = [err36];
                } else {
                  vErrors.push(err36);
                }
                errors++;
              }
            }
            if (data21.resumeJson !== void 0) {
              let data24 = data21.resumeJson;
              if (typeof data24 !== "boolean") {
                const err37 = { instancePath: instancePath + "/privacy/address/resumeJson", schemaPath: "#/$defs/privacyFlags/properties/resumeJson/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.resumeJson.type, parentSchema: schema42.properties.resumeJson, data: data24 };
                if (vErrors === null) {
                  vErrors = [err37];
                } else {
                  vErrors.push(err37);
                }
                errors++;
              }
            }
            if (data21.pdf !== void 0) {
              let data25 = data21.pdf;
              if (typeof data25 !== "boolean") {
                const err38 = { instancePath: instancePath + "/privacy/address/pdf", schemaPath: "#/$defs/privacyFlags/properties/pdf/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.pdf.type, parentSchema: schema42.properties.pdf, data: data25 };
                if (vErrors === null) {
                  vErrors = [err38];
                } else {
                  vErrors.push(err38);
                }
                errors++;
              }
            }
          } else {
            const err39 = { instancePath: instancePath + "/privacy/address", schemaPath: "#/$defs/privacyFlags/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema42.type, parentSchema: schema42, data: data21 };
            if (vErrors === null) {
              vErrors = [err39];
            } else {
              vErrors.push(err39);
            }
            errors++;
          }
        }
        if (data10.location !== void 0) {
          let data26 = data10.location;
          if (data26 && typeof data26 == "object" && !Array.isArray(data26)) {
            for (const key9 in data26) {
              if (!(key9 === "resume" || key9 === "site" || key9 === "resumeJson" || key9 === "pdf")) {
                const err40 = { instancePath: instancePath + "/privacy/location", schemaPath: "#/$defs/privacyFlags/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key9 }, message: "must NOT have additional properties", schema: false, parentSchema: schema42, data: data26 };
                if (vErrors === null) {
                  vErrors = [err40];
                } else {
                  vErrors.push(err40);
                }
                errors++;
              }
            }
            if (data26.resume !== void 0) {
              let data27 = data26.resume;
              if (typeof data27 !== "boolean") {
                const err41 = { instancePath: instancePath + "/privacy/location/resume", schemaPath: "#/$defs/privacyFlags/properties/resume/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.resume.type, parentSchema: schema42.properties.resume, data: data27 };
                if (vErrors === null) {
                  vErrors = [err41];
                } else {
                  vErrors.push(err41);
                }
                errors++;
              }
            }
            if (data26.site !== void 0) {
              let data28 = data26.site;
              if (typeof data28 !== "boolean") {
                const err42 = { instancePath: instancePath + "/privacy/location/site", schemaPath: "#/$defs/privacyFlags/properties/site/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.site.type, parentSchema: schema42.properties.site, data: data28 };
                if (vErrors === null) {
                  vErrors = [err42];
                } else {
                  vErrors.push(err42);
                }
                errors++;
              }
            }
            if (data26.resumeJson !== void 0) {
              let data29 = data26.resumeJson;
              if (typeof data29 !== "boolean") {
                const err43 = { instancePath: instancePath + "/privacy/location/resumeJson", schemaPath: "#/$defs/privacyFlags/properties/resumeJson/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.resumeJson.type, parentSchema: schema42.properties.resumeJson, data: data29 };
                if (vErrors === null) {
                  vErrors = [err43];
                } else {
                  vErrors.push(err43);
                }
                errors++;
              }
            }
            if (data26.pdf !== void 0) {
              let data30 = data26.pdf;
              if (typeof data30 !== "boolean") {
                const err44 = { instancePath: instancePath + "/privacy/location/pdf", schemaPath: "#/$defs/privacyFlags/properties/pdf/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema42.properties.pdf.type, parentSchema: schema42.properties.pdf, data: data30 };
                if (vErrors === null) {
                  vErrors = [err44];
                } else {
                  vErrors.push(err44);
                }
                errors++;
              }
            }
          } else {
            const err45 = { instancePath: instancePath + "/privacy/location", schemaPath: "#/$defs/privacyFlags/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema42.type, parentSchema: schema42, data: data26 };
            if (vErrors === null) {
              vErrors = [err45];
            } else {
              vErrors.push(err45);
            }
            errors++;
          }
        }
      } else {
        const err46 = { instancePath: instancePath + "/privacy", schemaPath: "#/properties/privacy/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema41.properties.privacy.type, parentSchema: schema41.properties.privacy, data: data10 };
        if (vErrors === null) {
          vErrors = [err46];
        } else {
          vErrors.push(err46);
        }
        errors++;
      }
    }
    if (data.targetRoles !== void 0) {
      let data31 = data.targetRoles;
      if (Array.isArray(data31)) {
        const len2 = data31.length;
        for (let i2 = 0; i2 < len2; i2++) {
          let data32 = data31[i2];
          if (typeof data32 !== "string") {
            const err47 = { instancePath: instancePath + "/targetRoles/" + i2, schemaPath: "#/properties/targetRoles/items/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.targetRoles.items.type, parentSchema: schema41.properties.targetRoles.items, data: data32 };
            if (vErrors === null) {
              vErrors = [err47];
            } else {
              vErrors.push(err47);
            }
            errors++;
          }
        }
      } else {
        const err48 = { instancePath: instancePath + "/targetRoles", schemaPath: "#/properties/targetRoles/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema41.properties.targetRoles.type, parentSchema: schema41.properties.targetRoles, data: data31 };
        if (vErrors === null) {
          vErrors = [err48];
        } else {
          vErrors.push(err48);
        }
        errors++;
      }
    }
    if (data.resume !== void 0) {
      let data33 = data.resume;
      if (data33 && typeof data33 == "object" && !Array.isArray(data33)) {
        for (const key10 in data33) {
          if (!(key10 === "sections" || key10 === "preset")) {
            const err49 = { instancePath: instancePath + "/resume", schemaPath: "#/properties/resume/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key10 }, message: "must NOT have additional properties", schema: false, parentSchema: schema41.properties.resume, data: data33 };
            if (vErrors === null) {
              vErrors = [err49];
            } else {
              vErrors.push(err49);
            }
            errors++;
          }
        }
        if (data33.sections !== void 0) {
          let data34 = data33.sections;
          if (Array.isArray(data34)) {
            const len3 = data34.length;
            for (let i3 = 0; i3 < len3; i3++) {
              let data35 = data34[i3];
              if (!(data35 === "projects")) {
                const err50 = { instancePath: instancePath + "/resume/sections/" + i3, schemaPath: "#/properties/resume/properties/sections/items/enum", keyword: "enum", params: { allowedValues: schema41.properties.resume.properties.sections.items.enum }, message: "must be equal to one of the allowed values", schema: schema41.properties.resume.properties.sections.items.enum, parentSchema: schema41.properties.resume.properties.sections.items, data: data35 };
                if (vErrors === null) {
                  vErrors = [err50];
                } else {
                  vErrors.push(err50);
                }
                errors++;
              }
            }
          } else {
            const err51 = { instancePath: instancePath + "/resume/sections", schemaPath: "#/properties/resume/properties/sections/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema41.properties.resume.properties.sections.type, parentSchema: schema41.properties.resume.properties.sections, data: data34 };
            if (vErrors === null) {
              vErrors = [err51];
            } else {
              vErrors.push(err51);
            }
            errors++;
          }
        }
        if (data33.preset !== void 0) {
          let data36 = data33.preset;
          if (typeof data36 !== "string") {
            const err52 = { instancePath: instancePath + "/resume/preset", schemaPath: "#/properties/resume/properties/preset/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.resume.properties.preset.type, parentSchema: schema41.properties.resume.properties.preset, data: data36 };
            if (vErrors === null) {
              vErrors = [err52];
            } else {
              vErrors.push(err52);
            }
            errors++;
          }
        }
      } else {
        const err53 = { instancePath: instancePath + "/resume", schemaPath: "#/properties/resume/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema41.properties.resume.type, parentSchema: schema41.properties.resume, data: data33 };
        if (vErrors === null) {
          vErrors = [err53];
        } else {
          vErrors.push(err53);
        }
        errors++;
      }
    }
    if (data.site !== void 0) {
      let data37 = data.site;
      if (data37 && typeof data37 == "object" && !Array.isArray(data37)) {
        for (const key11 in data37) {
          if (!(key11 === "url" || key11 === "audience" || key11 === "updated" || key11 === "theme" || key11 === "sections" || key11 === "modules" || key11 === "aiCrawlers" || key11 === "twitter")) {
            const err54 = { instancePath: instancePath + "/site", schemaPath: "#/properties/site/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key11 }, message: "must NOT have additional properties", schema: false, parentSchema: schema41.properties.site, data: data37 };
            if (vErrors === null) {
              vErrors = [err54];
            } else {
              vErrors.push(err54);
            }
            errors++;
          }
        }
        if (data37.url !== void 0) {
          let data38 = data37.url;
          if (typeof data38 === "string") {
            if (!pattern4.test(data38)) {
              const err55 = { instancePath: instancePath + "/site/url", schemaPath: "#/properties/site/properties/url/pattern", keyword: "pattern", params: { pattern: "^(https?://|mailto:)" }, message: 'must match pattern "^(https?://|mailto:)"', schema: "^(https?://|mailto:)", parentSchema: schema41.properties.site.properties.url, data: data38 };
              if (vErrors === null) {
                vErrors = [err55];
              } else {
                vErrors.push(err55);
              }
              errors++;
            }
            if (!formats2(data38)) {
              const err56 = { instancePath: instancePath + "/site/url", schemaPath: "#/properties/site/properties/url/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"', schema: "uri", parentSchema: schema41.properties.site.properties.url, data: data38 };
              if (vErrors === null) {
                vErrors = [err56];
              } else {
                vErrors.push(err56);
              }
              errors++;
            }
          } else {
            const err57 = { instancePath: instancePath + "/site/url", schemaPath: "#/properties/site/properties/url/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.site.properties.url.type, parentSchema: schema41.properties.site.properties.url, data: data38 };
            if (vErrors === null) {
              vErrors = [err57];
            } else {
              vErrors.push(err57);
            }
            errors++;
          }
        }
        if (data37.audience !== void 0) {
          let data39 = data37.audience;
          if (typeof data39 !== "string") {
            const err58 = { instancePath: instancePath + "/site/audience", schemaPath: "#/properties/site/properties/audience/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.site.properties.audience.type, parentSchema: schema41.properties.site.properties.audience, data: data39 };
            if (vErrors === null) {
              vErrors = [err58];
            } else {
              vErrors.push(err58);
            }
            errors++;
          }
        }
        if (data37.updated !== void 0) {
          let data40 = data37.updated;
          if (typeof data40 === "string") {
            if (!pattern22.test(data40)) {
              const err59 = { instancePath: instancePath + "/site/updated", schemaPath: "#/properties/site/properties/updated/pattern", keyword: "pattern", params: { pattern: "^\\d{4}-\\d{2}-\\d{2}$" }, message: 'must match pattern "^\\d{4}-\\d{2}-\\d{2}$"', schema: "^\\d{4}-\\d{2}-\\d{2}$", parentSchema: schema41.properties.site.properties.updated, data: data40 };
              if (vErrors === null) {
                vErrors = [err59];
              } else {
                vErrors.push(err59);
              }
              errors++;
            }
          } else {
            const err60 = { instancePath: instancePath + "/site/updated", schemaPath: "#/properties/site/properties/updated/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.site.properties.updated.type, parentSchema: schema41.properties.site.properties.updated, data: data40 };
            if (vErrors === null) {
              vErrors = [err60];
            } else {
              vErrors.push(err60);
            }
            errors++;
          }
        }
        if (data37.theme !== void 0) {
          let data41 = data37.theme;
          if (!(data41 === "professional" || data41 === "playful" || data41 === "product" || data41 === "fallback")) {
            const err61 = { instancePath: instancePath + "/site/theme", schemaPath: "#/properties/site/properties/theme/enum", keyword: "enum", params: { allowedValues: schema41.properties.site.properties.theme.enum }, message: "must be equal to one of the allowed values", schema: schema41.properties.site.properties.theme.enum, parentSchema: schema41.properties.site.properties.theme, data: data41 };
            if (vErrors === null) {
              vErrors = [err61];
            } else {
              vErrors.push(err61);
            }
            errors++;
          }
        }
        if (data37.sections !== void 0) {
          let data42 = data37.sections;
          if (Array.isArray(data42)) {
            const len4 = data42.length;
            for (let i4 = 0; i4 < len4; i4++) {
              let data43 = data42[i4];
              if (typeof data43 !== "string") {
                const err62 = { instancePath: instancePath + "/site/sections/" + i4, schemaPath: "#/properties/site/properties/sections/items/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.site.properties.sections.items.type, parentSchema: schema41.properties.site.properties.sections.items, data: data43 };
                if (vErrors === null) {
                  vErrors = [err62];
                } else {
                  vErrors.push(err62);
                }
                errors++;
              }
            }
          } else {
            const err63 = { instancePath: instancePath + "/site/sections", schemaPath: "#/properties/site/properties/sections/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema41.properties.site.properties.sections.type, parentSchema: schema41.properties.site.properties.sections, data: data42 };
            if (vErrors === null) {
              vErrors = [err63];
            } else {
              vErrors.push(err63);
            }
            errors++;
          }
        }
        if (data37.modules !== void 0) {
          let data44 = data37.modules;
          if (data44 && typeof data44 == "object" && !Array.isArray(data44)) {
            for (const key12 in data44) {
              if (!(key12 === "timeline" || key12 === "map" || key12 === "feedImport" || key12 === "scheduling")) {
                const err64 = { instancePath: instancePath + "/site/modules", schemaPath: "#/properties/site/properties/modules/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key12 }, message: "must NOT have additional properties", schema: false, parentSchema: schema41.properties.site.properties.modules, data: data44 };
                if (vErrors === null) {
                  vErrors = [err64];
                } else {
                  vErrors.push(err64);
                }
                errors++;
              }
            }
            if (data44.timeline !== void 0) {
              let data45 = data44.timeline;
              if (typeof data45 !== "boolean") {
                const err65 = { instancePath: instancePath + "/site/modules/timeline", schemaPath: "#/properties/site/properties/modules/properties/timeline/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema41.properties.site.properties.modules.properties.timeline.type, parentSchema: schema41.properties.site.properties.modules.properties.timeline, data: data45 };
                if (vErrors === null) {
                  vErrors = [err65];
                } else {
                  vErrors.push(err65);
                }
                errors++;
              }
            }
            if (data44.map !== void 0) {
              let data46 = data44.map;
              const _errs107 = errors;
              let valid27 = false;
              let passing0 = null;
              const _errs108 = errors;
              if (typeof data46 !== "boolean") {
                const err66 = { instancePath: instancePath + "/site/modules/map", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/0/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema41.properties.site.properties.modules.properties.map.oneOf[0].type, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[0], data: data46 };
                if (vErrors === null) {
                  vErrors = [err66];
                } else {
                  vErrors.push(err66);
                }
                errors++;
              }
              var _valid0 = _errs108 === errors;
              if (_valid0) {
                valid27 = true;
                passing0 = 0;
              }
              const _errs110 = errors;
              if (data46 && typeof data46 == "object" && !Array.isArray(data46)) {
                for (const key13 in data46) {
                  if (!(key13 === "places" || key13 === "style" || key13 === "hosts")) {
                    const err67 = { instancePath: instancePath + "/site/modules/map", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key13 }, message: "must NOT have additional properties", schema: false, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1], data: data46 };
                    if (vErrors === null) {
                      vErrors = [err67];
                    } else {
                      vErrors.push(err67);
                    }
                    errors++;
                  }
                }
                if (data46.places !== void 0) {
                  let data47 = data46.places;
                  if (Array.isArray(data47)) {
                    const len5 = data47.length;
                    for (let i5 = 0; i5 < len5; i5++) {
                      let data48 = data47[i5];
                      if (data48 && typeof data48 == "object" && !Array.isArray(data48)) {
                        if (data48.name === void 0) {
                          const err68 = { instancePath: instancePath + "/site/modules/map/places/" + i5, schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/places/items/required", keyword: "required", params: { missingProperty: "name" }, message: "must have required property 'name'", schema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items.required, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items, data: data48 };
                          if (vErrors === null) {
                            vErrors = [err68];
                          } else {
                            vErrors.push(err68);
                          }
                          errors++;
                        }
                        if (data48.lat === void 0) {
                          const err69 = { instancePath: instancePath + "/site/modules/map/places/" + i5, schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/places/items/required", keyword: "required", params: { missingProperty: "lat" }, message: "must have required property 'lat'", schema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items.required, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items, data: data48 };
                          if (vErrors === null) {
                            vErrors = [err69];
                          } else {
                            vErrors.push(err69);
                          }
                          errors++;
                        }
                        if (data48.lng === void 0) {
                          const err70 = { instancePath: instancePath + "/site/modules/map/places/" + i5, schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/places/items/required", keyword: "required", params: { missingProperty: "lng" }, message: "must have required property 'lng'", schema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items.required, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items, data: data48 };
                          if (vErrors === null) {
                            vErrors = [err70];
                          } else {
                            vErrors.push(err70);
                          }
                          errors++;
                        }
                        for (const key14 in data48) {
                          if (!(key14 === "name" || key14 === "lat" || key14 === "lng")) {
                            const err71 = { instancePath: instancePath + "/site/modules/map/places/" + i5, schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/places/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key14 }, message: "must NOT have additional properties", schema: false, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items, data: data48 };
                            if (vErrors === null) {
                              vErrors = [err71];
                            } else {
                              vErrors.push(err71);
                            }
                            errors++;
                          }
                        }
                        if (data48.name !== void 0) {
                          let data49 = data48.name;
                          if (typeof data49 !== "string") {
                            const err72 = { instancePath: instancePath + "/site/modules/map/places/" + i5 + "/name", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/places/items/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items.properties.name.type, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items.properties.name, data: data49 };
                            if (vErrors === null) {
                              vErrors = [err72];
                            } else {
                              vErrors.push(err72);
                            }
                            errors++;
                          }
                        }
                        if (data48.lat !== void 0) {
                          let data50 = data48.lat;
                          if (typeof data50 == "number") {
                            if (data50 > 90 || isNaN(data50)) {
                              const err73 = { instancePath: instancePath + "/site/modules/map/places/" + i5 + "/lat", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/places/items/properties/lat/maximum", keyword: "maximum", params: { comparison: "<=", limit: 90 }, message: "must be <= 90", schema: 90, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items.properties.lat, data: data50 };
                              if (vErrors === null) {
                                vErrors = [err73];
                              } else {
                                vErrors.push(err73);
                              }
                              errors++;
                            }
                            if (data50 < -90 || isNaN(data50)) {
                              const err74 = { instancePath: instancePath + "/site/modules/map/places/" + i5 + "/lat", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/places/items/properties/lat/minimum", keyword: "minimum", params: { comparison: ">=", limit: -90 }, message: "must be >= -90", schema: -90, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items.properties.lat, data: data50 };
                              if (vErrors === null) {
                                vErrors = [err74];
                              } else {
                                vErrors.push(err74);
                              }
                              errors++;
                            }
                          } else {
                            const err75 = { instancePath: instancePath + "/site/modules/map/places/" + i5 + "/lat", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/places/items/properties/lat/type", keyword: "type", params: { type: "number" }, message: "must be number", schema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items.properties.lat.type, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items.properties.lat, data: data50 };
                            if (vErrors === null) {
                              vErrors = [err75];
                            } else {
                              vErrors.push(err75);
                            }
                            errors++;
                          }
                        }
                        if (data48.lng !== void 0) {
                          let data51 = data48.lng;
                          if (typeof data51 == "number") {
                            if (data51 > 180 || isNaN(data51)) {
                              const err76 = { instancePath: instancePath + "/site/modules/map/places/" + i5 + "/lng", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/places/items/properties/lng/maximum", keyword: "maximum", params: { comparison: "<=", limit: 180 }, message: "must be <= 180", schema: 180, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items.properties.lng, data: data51 };
                              if (vErrors === null) {
                                vErrors = [err76];
                              } else {
                                vErrors.push(err76);
                              }
                              errors++;
                            }
                            if (data51 < -180 || isNaN(data51)) {
                              const err77 = { instancePath: instancePath + "/site/modules/map/places/" + i5 + "/lng", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/places/items/properties/lng/minimum", keyword: "minimum", params: { comparison: ">=", limit: -180 }, message: "must be >= -180", schema: -180, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items.properties.lng, data: data51 };
                              if (vErrors === null) {
                                vErrors = [err77];
                              } else {
                                vErrors.push(err77);
                              }
                              errors++;
                            }
                          } else {
                            const err78 = { instancePath: instancePath + "/site/modules/map/places/" + i5 + "/lng", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/places/items/properties/lng/type", keyword: "type", params: { type: "number" }, message: "must be number", schema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items.properties.lng.type, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items.properties.lng, data: data51 };
                            if (vErrors === null) {
                              vErrors = [err78];
                            } else {
                              vErrors.push(err78);
                            }
                            errors++;
                          }
                        }
                      } else {
                        const err79 = { instancePath: instancePath + "/site/modules/map/places/" + i5, schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/places/items/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items.type, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.items, data: data48 };
                        if (vErrors === null) {
                          vErrors = [err79];
                        } else {
                          vErrors.push(err79);
                        }
                        errors++;
                      }
                    }
                  } else {
                    const err80 = { instancePath: instancePath + "/site/modules/map/places", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/places/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places.type, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.places, data: data47 };
                    if (vErrors === null) {
                      vErrors = [err80];
                    } else {
                      vErrors.push(err80);
                    }
                    errors++;
                  }
                }
                if (data46.style !== void 0) {
                  let data52 = data46.style;
                  if (typeof data52 === "string") {
                    if (!pattern23.test(data52)) {
                      const err81 = { instancePath: instancePath + "/site/modules/map/style", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/style/pattern", keyword: "pattern", params: { pattern: "^(https://|/[^/])" }, message: 'must match pattern "^(https://|/[^/])"', schema: "^(https://|/[^/])", parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.style, data: data52 };
                      if (vErrors === null) {
                        vErrors = [err81];
                      } else {
                        vErrors.push(err81);
                      }
                      errors++;
                    }
                  } else {
                    const err82 = { instancePath: instancePath + "/site/modules/map/style", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/style/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.style.type, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.style, data: data52 };
                    if (vErrors === null) {
                      vErrors = [err82];
                    } else {
                      vErrors.push(err82);
                    }
                    errors++;
                  }
                }
                if (data46.hosts !== void 0) {
                  let data53 = data46.hosts;
                  if (Array.isArray(data53)) {
                    const len6 = data53.length;
                    for (let i6 = 0; i6 < len6; i6++) {
                      let data54 = data53[i6];
                      if (typeof data54 === "string") {
                        if (!pattern24.test(data54)) {
                          const err83 = { instancePath: instancePath + "/site/modules/map/hosts/" + i6, schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/hosts/items/pattern", keyword: "pattern", params: { pattern: "^https://[^/\\s;*]+$" }, message: 'must match pattern "^https://[^/\\s;*]+$"', schema: "^https://[^/\\s;*]+$", parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.hosts.items, data: data54 };
                          if (vErrors === null) {
                            vErrors = [err83];
                          } else {
                            vErrors.push(err83);
                          }
                          errors++;
                        }
                      } else {
                        const err84 = { instancePath: instancePath + "/site/modules/map/hosts/" + i6, schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/hosts/items/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.hosts.items.type, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.hosts.items, data: data54 };
                        if (vErrors === null) {
                          vErrors = [err84];
                        } else {
                          vErrors.push(err84);
                        }
                        errors++;
                      }
                    }
                  } else {
                    const err85 = { instancePath: instancePath + "/site/modules/map/hosts", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/properties/hosts/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.hosts.type, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1].properties.hosts, data: data53 };
                    if (vErrors === null) {
                      vErrors = [err85];
                    } else {
                      vErrors.push(err85);
                    }
                    errors++;
                  }
                }
              } else {
                const err86 = { instancePath: instancePath + "/site/modules/map", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf/1/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema41.properties.site.properties.modules.properties.map.oneOf[1].type, parentSchema: schema41.properties.site.properties.modules.properties.map.oneOf[1], data: data46 };
                if (vErrors === null) {
                  vErrors = [err86];
                } else {
                  vErrors.push(err86);
                }
                errors++;
              }
              var _valid0 = _errs110 === errors;
              if (_valid0 && valid27) {
                valid27 = false;
                passing0 = [passing0, 1];
              } else {
                if (_valid0) {
                  valid27 = true;
                  passing0 = 1;
                }
              }
              if (!valid27) {
                const err87 = { instancePath: instancePath + "/site/modules/map", schemaPath: "#/properties/site/properties/modules/properties/map/oneOf", keyword: "oneOf", params: { passingSchemas: passing0 }, message: "must match exactly one schema in oneOf", schema: schema41.properties.site.properties.modules.properties.map.oneOf, parentSchema: schema41.properties.site.properties.modules.properties.map, data: data46 };
                if (vErrors === null) {
                  vErrors = [err87];
                } else {
                  vErrors.push(err87);
                }
                errors++;
              } else {
                errors = _errs107;
                if (vErrors !== null) {
                  if (_errs107) {
                    vErrors.length = _errs107;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data44.feedImport !== void 0) {
              let data55 = data44.feedImport;
              const _errs131 = errors;
              let valid34 = false;
              let passing1 = null;
              const _errs132 = errors;
              if (typeof data55 !== "boolean") {
                const err88 = { instancePath: instancePath + "/site/modules/feedImport", schemaPath: "#/properties/site/properties/modules/properties/feedImport/oneOf/0/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema41.properties.site.properties.modules.properties.feedImport.oneOf[0].type, parentSchema: schema41.properties.site.properties.modules.properties.feedImport.oneOf[0], data: data55 };
                if (vErrors === null) {
                  vErrors = [err88];
                } else {
                  vErrors.push(err88);
                }
                errors++;
              }
              var _valid1 = _errs132 === errors;
              if (_valid1) {
                valid34 = true;
                passing1 = 0;
              }
              const _errs134 = errors;
              if (data55 && typeof data55 == "object" && !Array.isArray(data55)) {
                for (const key15 in data55) {
                  if (!(key15 === "url")) {
                    const err89 = { instancePath: instancePath + "/site/modules/feedImport", schemaPath: "#/properties/site/properties/modules/properties/feedImport/oneOf/1/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key15 }, message: "must NOT have additional properties", schema: false, parentSchema: schema41.properties.site.properties.modules.properties.feedImport.oneOf[1], data: data55 };
                    if (vErrors === null) {
                      vErrors = [err89];
                    } else {
                      vErrors.push(err89);
                    }
                    errors++;
                  }
                }
                if (data55.url !== void 0) {
                  let data56 = data55.url;
                  if (typeof data56 === "string") {
                    if (!pattern4.test(data56)) {
                      const err90 = { instancePath: instancePath + "/site/modules/feedImport/url", schemaPath: "#/properties/site/properties/modules/properties/feedImport/oneOf/1/properties/url/pattern", keyword: "pattern", params: { pattern: "^(https?://|mailto:)" }, message: 'must match pattern "^(https?://|mailto:)"', schema: "^(https?://|mailto:)", parentSchema: schema41.properties.site.properties.modules.properties.feedImport.oneOf[1].properties.url, data: data56 };
                      if (vErrors === null) {
                        vErrors = [err90];
                      } else {
                        vErrors.push(err90);
                      }
                      errors++;
                    }
                    if (!formats2(data56)) {
                      const err91 = { instancePath: instancePath + "/site/modules/feedImport/url", schemaPath: "#/properties/site/properties/modules/properties/feedImport/oneOf/1/properties/url/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"', schema: "uri", parentSchema: schema41.properties.site.properties.modules.properties.feedImport.oneOf[1].properties.url, data: data56 };
                      if (vErrors === null) {
                        vErrors = [err91];
                      } else {
                        vErrors.push(err91);
                      }
                      errors++;
                    }
                  } else {
                    const err92 = { instancePath: instancePath + "/site/modules/feedImport/url", schemaPath: "#/properties/site/properties/modules/properties/feedImport/oneOf/1/properties/url/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.site.properties.modules.properties.feedImport.oneOf[1].properties.url.type, parentSchema: schema41.properties.site.properties.modules.properties.feedImport.oneOf[1].properties.url, data: data56 };
                    if (vErrors === null) {
                      vErrors = [err92];
                    } else {
                      vErrors.push(err92);
                    }
                    errors++;
                  }
                }
              } else {
                const err93 = { instancePath: instancePath + "/site/modules/feedImport", schemaPath: "#/properties/site/properties/modules/properties/feedImport/oneOf/1/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema41.properties.site.properties.modules.properties.feedImport.oneOf[1].type, parentSchema: schema41.properties.site.properties.modules.properties.feedImport.oneOf[1], data: data55 };
                if (vErrors === null) {
                  vErrors = [err93];
                } else {
                  vErrors.push(err93);
                }
                errors++;
              }
              var _valid1 = _errs134 === errors;
              if (_valid1 && valid34) {
                valid34 = false;
                passing1 = [passing1, 1];
              } else {
                if (_valid1) {
                  valid34 = true;
                  passing1 = 1;
                }
              }
              if (!valid34) {
                const err94 = { instancePath: instancePath + "/site/modules/feedImport", schemaPath: "#/properties/site/properties/modules/properties/feedImport/oneOf", keyword: "oneOf", params: { passingSchemas: passing1 }, message: "must match exactly one schema in oneOf", schema: schema41.properties.site.properties.modules.properties.feedImport.oneOf, parentSchema: schema41.properties.site.properties.modules.properties.feedImport, data: data55 };
                if (vErrors === null) {
                  vErrors = [err94];
                } else {
                  vErrors.push(err94);
                }
                errors++;
              } else {
                errors = _errs131;
                if (vErrors !== null) {
                  if (_errs131) {
                    vErrors.length = _errs131;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
            if (data44.scheduling !== void 0) {
              let data57 = data44.scheduling;
              const _errs140 = errors;
              let valid36 = false;
              let passing2 = null;
              const _errs141 = errors;
              if (typeof data57 !== "boolean") {
                const err95 = { instancePath: instancePath + "/site/modules/scheduling", schemaPath: "#/properties/site/properties/modules/properties/scheduling/oneOf/0/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean", schema: schema41.properties.site.properties.modules.properties.scheduling.oneOf[0].type, parentSchema: schema41.properties.site.properties.modules.properties.scheduling.oneOf[0], data: data57 };
                if (vErrors === null) {
                  vErrors = [err95];
                } else {
                  vErrors.push(err95);
                }
                errors++;
              }
              var _valid2 = _errs141 === errors;
              if (_valid2) {
                valid36 = true;
                passing2 = 0;
              }
              const _errs143 = errors;
              if (data57 && typeof data57 == "object" && !Array.isArray(data57)) {
                for (const key16 in data57) {
                  if (!(key16 === "url")) {
                    const err96 = { instancePath: instancePath + "/site/modules/scheduling", schemaPath: "#/properties/site/properties/modules/properties/scheduling/oneOf/1/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key16 }, message: "must NOT have additional properties", schema: false, parentSchema: schema41.properties.site.properties.modules.properties.scheduling.oneOf[1], data: data57 };
                    if (vErrors === null) {
                      vErrors = [err96];
                    } else {
                      vErrors.push(err96);
                    }
                    errors++;
                  }
                }
                if (data57.url !== void 0) {
                  let data58 = data57.url;
                  if (typeof data58 === "string") {
                    if (!pattern4.test(data58)) {
                      const err97 = { instancePath: instancePath + "/site/modules/scheduling/url", schemaPath: "#/properties/site/properties/modules/properties/scheduling/oneOf/1/properties/url/pattern", keyword: "pattern", params: { pattern: "^(https?://|mailto:)" }, message: 'must match pattern "^(https?://|mailto:)"', schema: "^(https?://|mailto:)", parentSchema: schema41.properties.site.properties.modules.properties.scheduling.oneOf[1].properties.url, data: data58 };
                      if (vErrors === null) {
                        vErrors = [err97];
                      } else {
                        vErrors.push(err97);
                      }
                      errors++;
                    }
                    if (!formats2(data58)) {
                      const err98 = { instancePath: instancePath + "/site/modules/scheduling/url", schemaPath: "#/properties/site/properties/modules/properties/scheduling/oneOf/1/properties/url/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"', schema: "uri", parentSchema: schema41.properties.site.properties.modules.properties.scheduling.oneOf[1].properties.url, data: data58 };
                      if (vErrors === null) {
                        vErrors = [err98];
                      } else {
                        vErrors.push(err98);
                      }
                      errors++;
                    }
                  } else {
                    const err99 = { instancePath: instancePath + "/site/modules/scheduling/url", schemaPath: "#/properties/site/properties/modules/properties/scheduling/oneOf/1/properties/url/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.site.properties.modules.properties.scheduling.oneOf[1].properties.url.type, parentSchema: schema41.properties.site.properties.modules.properties.scheduling.oneOf[1].properties.url, data: data58 };
                    if (vErrors === null) {
                      vErrors = [err99];
                    } else {
                      vErrors.push(err99);
                    }
                    errors++;
                  }
                }
              } else {
                const err100 = { instancePath: instancePath + "/site/modules/scheduling", schemaPath: "#/properties/site/properties/modules/properties/scheduling/oneOf/1/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema41.properties.site.properties.modules.properties.scheduling.oneOf[1].type, parentSchema: schema41.properties.site.properties.modules.properties.scheduling.oneOf[1], data: data57 };
                if (vErrors === null) {
                  vErrors = [err100];
                } else {
                  vErrors.push(err100);
                }
                errors++;
              }
              var _valid2 = _errs143 === errors;
              if (_valid2 && valid36) {
                valid36 = false;
                passing2 = [passing2, 1];
              } else {
                if (_valid2) {
                  valid36 = true;
                  passing2 = 1;
                }
              }
              if (!valid36) {
                const err101 = { instancePath: instancePath + "/site/modules/scheduling", schemaPath: "#/properties/site/properties/modules/properties/scheduling/oneOf", keyword: "oneOf", params: { passingSchemas: passing2 }, message: "must match exactly one schema in oneOf", schema: schema41.properties.site.properties.modules.properties.scheduling.oneOf, parentSchema: schema41.properties.site.properties.modules.properties.scheduling, data: data57 };
                if (vErrors === null) {
                  vErrors = [err101];
                } else {
                  vErrors.push(err101);
                }
                errors++;
              } else {
                errors = _errs140;
                if (vErrors !== null) {
                  if (_errs140) {
                    vErrors.length = _errs140;
                  } else {
                    vErrors = null;
                  }
                }
              }
            }
          } else {
            const err102 = { instancePath: instancePath + "/site/modules", schemaPath: "#/properties/site/properties/modules/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema41.properties.site.properties.modules.type, parentSchema: schema41.properties.site.properties.modules, data: data44 };
            if (vErrors === null) {
              vErrors = [err102];
            } else {
              vErrors.push(err102);
            }
            errors++;
          }
        }
        if (data37.aiCrawlers !== void 0) {
          let data59 = data37.aiCrawlers;
          if (!(data59 === "allow" || data59 === "block-training")) {
            const err103 = { instancePath: instancePath + "/site/aiCrawlers", schemaPath: "#/properties/site/properties/aiCrawlers/enum", keyword: "enum", params: { allowedValues: schema41.properties.site.properties.aiCrawlers.enum }, message: "must be equal to one of the allowed values", schema: schema41.properties.site.properties.aiCrawlers.enum, parentSchema: schema41.properties.site.properties.aiCrawlers, data: data59 };
            if (vErrors === null) {
              vErrors = [err103];
            } else {
              vErrors.push(err103);
            }
            errors++;
          }
        }
        if (data37.twitter !== void 0) {
          let data60 = data37.twitter;
          if (typeof data60 !== "string") {
            const err104 = { instancePath: instancePath + "/site/twitter", schemaPath: "#/properties/site/properties/twitter/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.site.properties.twitter.type, parentSchema: schema41.properties.site.properties.twitter, data: data60 };
            if (vErrors === null) {
              vErrors = [err104];
            } else {
              vErrors.push(err104);
            }
            errors++;
          }
        }
      } else {
        const err105 = { instancePath: instancePath + "/site", schemaPath: "#/properties/site/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema41.properties.site.type, parentSchema: schema41.properties.site, data: data37 };
        if (vErrors === null) {
          vErrors = [err105];
        } else {
          vErrors.push(err105);
        }
        errors++;
      }
    }
    if (data.writing !== void 0) {
      let data61 = data.writing;
      if (Array.isArray(data61)) {
        const len7 = data61.length;
        for (let i7 = 0; i7 < len7; i7++) {
          let data62 = data61[i7];
          if (data62 && typeof data62 == "object" && !Array.isArray(data62)) {
            if (data62.title === void 0) {
              const err106 = { instancePath: instancePath + "/writing/" + i7, schemaPath: "#/properties/writing/items/required", keyword: "required", params: { missingProperty: "title" }, message: "must have required property 'title'", schema: schema41.properties.writing.items.required, parentSchema: schema41.properties.writing.items, data: data62 };
              if (vErrors === null) {
                vErrors = [err106];
              } else {
                vErrors.push(err106);
              }
              errors++;
            }
            if (data62.url === void 0) {
              const err107 = { instancePath: instancePath + "/writing/" + i7, schemaPath: "#/properties/writing/items/required", keyword: "required", params: { missingProperty: "url" }, message: "must have required property 'url'", schema: schema41.properties.writing.items.required, parentSchema: schema41.properties.writing.items, data: data62 };
              if (vErrors === null) {
                vErrors = [err107];
              } else {
                vErrors.push(err107);
              }
              errors++;
            }
            for (const key17 in data62) {
              if (!(key17 === "title" || key17 === "url" || key17 === "date" || key17 === "description")) {
                const err108 = { instancePath: instancePath + "/writing/" + i7, schemaPath: "#/properties/writing/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key17 }, message: "must NOT have additional properties", schema: false, parentSchema: schema41.properties.writing.items, data: data62 };
                if (vErrors === null) {
                  vErrors = [err108];
                } else {
                  vErrors.push(err108);
                }
                errors++;
              }
            }
            if (data62.title !== void 0) {
              let data63 = data62.title;
              if (typeof data63 !== "string") {
                const err109 = { instancePath: instancePath + "/writing/" + i7 + "/title", schemaPath: "#/properties/writing/items/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.writing.items.properties.title.type, parentSchema: schema41.properties.writing.items.properties.title, data: data63 };
                if (vErrors === null) {
                  vErrors = [err109];
                } else {
                  vErrors.push(err109);
                }
                errors++;
              }
            }
            if (data62.url !== void 0) {
              let data64 = data62.url;
              if (typeof data64 === "string") {
                if (!pattern4.test(data64)) {
                  const err110 = { instancePath: instancePath + "/writing/" + i7 + "/url", schemaPath: "#/properties/writing/items/properties/url/pattern", keyword: "pattern", params: { pattern: "^(https?://|mailto:)" }, message: 'must match pattern "^(https?://|mailto:)"', schema: "^(https?://|mailto:)", parentSchema: schema41.properties.writing.items.properties.url, data: data64 };
                  if (vErrors === null) {
                    vErrors = [err110];
                  } else {
                    vErrors.push(err110);
                  }
                  errors++;
                }
                if (!formats2(data64)) {
                  const err111 = { instancePath: instancePath + "/writing/" + i7 + "/url", schemaPath: "#/properties/writing/items/properties/url/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"', schema: "uri", parentSchema: schema41.properties.writing.items.properties.url, data: data64 };
                  if (vErrors === null) {
                    vErrors = [err111];
                  } else {
                    vErrors.push(err111);
                  }
                  errors++;
                }
              } else {
                const err112 = { instancePath: instancePath + "/writing/" + i7 + "/url", schemaPath: "#/properties/writing/items/properties/url/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.writing.items.properties.url.type, parentSchema: schema41.properties.writing.items.properties.url, data: data64 };
                if (vErrors === null) {
                  vErrors = [err112];
                } else {
                  vErrors.push(err112);
                }
                errors++;
              }
            }
            if (data62.date !== void 0) {
              let data65 = data62.date;
              if (typeof data65 === "string") {
                if (!pattern7.test(data65)) {
                  const err113 = { instancePath: instancePath + "/writing/" + i7 + "/date", schemaPath: "#/$defs/date/pattern", keyword: "pattern", params: { pattern: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$" }, message: 'must match pattern "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$"', schema: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$", parentSchema: schema32, data: data65 };
                  if (vErrors === null) {
                    vErrors = [err113];
                  } else {
                    vErrors.push(err113);
                  }
                  errors++;
                }
              } else {
                const err114 = { instancePath: instancePath + "/writing/" + i7 + "/date", schemaPath: "#/$defs/date/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema32.type, parentSchema: schema32, data: data65 };
                if (vErrors === null) {
                  vErrors = [err114];
                } else {
                  vErrors.push(err114);
                }
                errors++;
              }
            }
            if (data62.description !== void 0) {
              let data66 = data62.description;
              if (typeof data66 !== "string") {
                const err115 = { instancePath: instancePath + "/writing/" + i7 + "/description", schemaPath: "#/properties/writing/items/properties/description/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema41.properties.writing.items.properties.description.type, parentSchema: schema41.properties.writing.items.properties.description, data: data66 };
                if (vErrors === null) {
                  vErrors = [err115];
                } else {
                  vErrors.push(err115);
                }
                errors++;
              }
            }
          } else {
            const err116 = { instancePath: instancePath + "/writing/" + i7, schemaPath: "#/properties/writing/items/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema41.properties.writing.items.type, parentSchema: schema41.properties.writing.items, data: data62 };
            if (vErrors === null) {
              vErrors = [err116];
            } else {
              vErrors.push(err116);
            }
            errors++;
          }
        }
      } else {
        const err117 = { instancePath: instancePath + "/writing", schemaPath: "#/properties/writing/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema41.properties.writing.type, parentSchema: schema41.properties.writing, data: data61 };
        if (vErrors === null) {
          vErrors = [err117];
        } else {
          vErrors.push(err117);
        }
        errors++;
      }
    }
  } else {
    const err118 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema41.type, parentSchema: schema41, data };
    if (vErrors === null) {
      vErrors = [err118];
    } else {
      vErrors.push(err118);
    }
    errors++;
  }
  validate21.errors = vErrors;
  return errors === 0;
}
validate21.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
function validate20(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate20.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.basics === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "basics" }, message: "must have required property 'basics'", schema: schema31.required, parentSchema: schema31, data };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    if (data.basics !== void 0) {
      let data0 = data.basics;
      if (data0 && typeof data0 == "object" && !Array.isArray(data0)) {
        if (data0.name === void 0) {
          const err1 = { instancePath: instancePath + "/basics", schemaPath: "#/properties/basics/required", keyword: "required", params: { missingProperty: "name" }, message: "must have required property 'name'", schema: schema31.properties.basics.required, parentSchema: schema31.properties.basics, data: data0 };
          if (vErrors === null) {
            vErrors = [err1];
          } else {
            vErrors.push(err1);
          }
          errors++;
        }
        if (data0.name !== void 0) {
          let data1 = data0.name;
          if (typeof data1 === "string") {
            if (func1(data1) < 1) {
              const err2 = { instancePath: instancePath + "/basics/name", schemaPath: "#/properties/basics/properties/name/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", schema: 1, parentSchema: schema31.properties.basics.properties.name, data: data1 };
              if (vErrors === null) {
                vErrors = [err2];
              } else {
                vErrors.push(err2);
              }
              errors++;
            }
          } else {
            const err3 = { instancePath: instancePath + "/basics/name", schemaPath: "#/properties/basics/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.name.type, parentSchema: schema31.properties.basics.properties.name, data: data1 };
            if (vErrors === null) {
              vErrors = [err3];
            } else {
              vErrors.push(err3);
            }
            errors++;
          }
        }
        if (data0.label !== void 0) {
          let data2 = data0.label;
          if (typeof data2 !== "string") {
            const err4 = { instancePath: instancePath + "/basics/label", schemaPath: "#/properties/basics/properties/label/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.label.type, parentSchema: schema31.properties.basics.properties.label, data: data2 };
            if (vErrors === null) {
              vErrors = [err4];
            } else {
              vErrors.push(err4);
            }
            errors++;
          }
        }
        if (data0.image !== void 0) {
          let data3 = data0.image;
          if (typeof data3 !== "string") {
            const err5 = { instancePath: instancePath + "/basics/image", schemaPath: "#/properties/basics/properties/image/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.image.type, parentSchema: schema31.properties.basics.properties.image, data: data3 };
            if (vErrors === null) {
              vErrors = [err5];
            } else {
              vErrors.push(err5);
            }
            errors++;
          }
        }
        if (data0.email !== void 0) {
          let data4 = data0.email;
          if (typeof data4 === "string") {
            if (!formats0.test(data4)) {
              const err6 = { instancePath: instancePath + "/basics/email", schemaPath: "#/properties/basics/properties/email/format", keyword: "format", params: { format: "email" }, message: 'must match format "email"', schema: "email", parentSchema: schema31.properties.basics.properties.email, data: data4 };
              if (vErrors === null) {
                vErrors = [err6];
              } else {
                vErrors.push(err6);
              }
              errors++;
            }
          } else {
            const err7 = { instancePath: instancePath + "/basics/email", schemaPath: "#/properties/basics/properties/email/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.email.type, parentSchema: schema31.properties.basics.properties.email, data: data4 };
            if (vErrors === null) {
              vErrors = [err7];
            } else {
              vErrors.push(err7);
            }
            errors++;
          }
        }
        if (data0.phone !== void 0) {
          let data5 = data0.phone;
          if (typeof data5 !== "string") {
            const err8 = { instancePath: instancePath + "/basics/phone", schemaPath: "#/properties/basics/properties/phone/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.phone.type, parentSchema: schema31.properties.basics.properties.phone, data: data5 };
            if (vErrors === null) {
              vErrors = [err8];
            } else {
              vErrors.push(err8);
            }
            errors++;
          }
        }
        if (data0.url !== void 0) {
          let data6 = data0.url;
          if (typeof data6 === "string") {
            if (!pattern4.test(data6)) {
              const err9 = { instancePath: instancePath + "/basics/url", schemaPath: "#/properties/basics/properties/url/pattern", keyword: "pattern", params: { pattern: "^(https?://|mailto:)" }, message: 'must match pattern "^(https?://|mailto:)"', schema: "^(https?://|mailto:)", parentSchema: schema31.properties.basics.properties.url, data: data6 };
              if (vErrors === null) {
                vErrors = [err9];
              } else {
                vErrors.push(err9);
              }
              errors++;
            }
            if (!formats2(data6)) {
              const err10 = { instancePath: instancePath + "/basics/url", schemaPath: "#/properties/basics/properties/url/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"', schema: "uri", parentSchema: schema31.properties.basics.properties.url, data: data6 };
              if (vErrors === null) {
                vErrors = [err10];
              } else {
                vErrors.push(err10);
              }
              errors++;
            }
          } else {
            const err11 = { instancePath: instancePath + "/basics/url", schemaPath: "#/properties/basics/properties/url/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.url.type, parentSchema: schema31.properties.basics.properties.url, data: data6 };
            if (vErrors === null) {
              vErrors = [err11];
            } else {
              vErrors.push(err11);
            }
            errors++;
          }
        }
        if (data0.summary !== void 0) {
          let data7 = data0.summary;
          if (typeof data7 !== "string") {
            const err12 = { instancePath: instancePath + "/basics/summary", schemaPath: "#/properties/basics/properties/summary/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.summary.type, parentSchema: schema31.properties.basics.properties.summary, data: data7 };
            if (vErrors === null) {
              vErrors = [err12];
            } else {
              vErrors.push(err12);
            }
            errors++;
          }
        }
        if (data0.location !== void 0) {
          let data8 = data0.location;
          if (data8 && typeof data8 == "object" && !Array.isArray(data8)) {
            if (data8.address !== void 0) {
              let data9 = data8.address;
              if (typeof data9 !== "string") {
                const err13 = { instancePath: instancePath + "/basics/location/address", schemaPath: "#/properties/basics/properties/location/properties/address/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.location.properties.address.type, parentSchema: schema31.properties.basics.properties.location.properties.address, data: data9 };
                if (vErrors === null) {
                  vErrors = [err13];
                } else {
                  vErrors.push(err13);
                }
                errors++;
              }
            }
            if (data8.postalCode !== void 0) {
              let data10 = data8.postalCode;
              if (typeof data10 !== "string") {
                const err14 = { instancePath: instancePath + "/basics/location/postalCode", schemaPath: "#/properties/basics/properties/location/properties/postalCode/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.location.properties.postalCode.type, parentSchema: schema31.properties.basics.properties.location.properties.postalCode, data: data10 };
                if (vErrors === null) {
                  vErrors = [err14];
                } else {
                  vErrors.push(err14);
                }
                errors++;
              }
            }
            if (data8.city !== void 0) {
              let data11 = data8.city;
              if (typeof data11 !== "string") {
                const err15 = { instancePath: instancePath + "/basics/location/city", schemaPath: "#/properties/basics/properties/location/properties/city/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.location.properties.city.type, parentSchema: schema31.properties.basics.properties.location.properties.city, data: data11 };
                if (vErrors === null) {
                  vErrors = [err15];
                } else {
                  vErrors.push(err15);
                }
                errors++;
              }
            }
            if (data8.countryCode !== void 0) {
              let data12 = data8.countryCode;
              if (typeof data12 !== "string") {
                const err16 = { instancePath: instancePath + "/basics/location/countryCode", schemaPath: "#/properties/basics/properties/location/properties/countryCode/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.location.properties.countryCode.type, parentSchema: schema31.properties.basics.properties.location.properties.countryCode, data: data12 };
                if (vErrors === null) {
                  vErrors = [err16];
                } else {
                  vErrors.push(err16);
                }
                errors++;
              }
            }
            if (data8.region !== void 0) {
              let data13 = data8.region;
              if (typeof data13 !== "string") {
                const err17 = { instancePath: instancePath + "/basics/location/region", schemaPath: "#/properties/basics/properties/location/properties/region/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.location.properties.region.type, parentSchema: schema31.properties.basics.properties.location.properties.region, data: data13 };
                if (vErrors === null) {
                  vErrors = [err17];
                } else {
                  vErrors.push(err17);
                }
                errors++;
              }
            }
          } else {
            const err18 = { instancePath: instancePath + "/basics/location", schemaPath: "#/properties/basics/properties/location/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema31.properties.basics.properties.location.type, parentSchema: schema31.properties.basics.properties.location, data: data8 };
            if (vErrors === null) {
              vErrors = [err18];
            } else {
              vErrors.push(err18);
            }
            errors++;
          }
        }
        if (data0.profiles !== void 0) {
          let data14 = data0.profiles;
          if (Array.isArray(data14)) {
            const len0 = data14.length;
            for (let i0 = 0; i0 < len0; i0++) {
              let data15 = data14[i0];
              if (data15 && typeof data15 == "object" && !Array.isArray(data15)) {
                if (data15.network === void 0) {
                  const err19 = { instancePath: instancePath + "/basics/profiles/" + i0, schemaPath: "#/properties/basics/properties/profiles/items/required", keyword: "required", params: { missingProperty: "network" }, message: "must have required property 'network'", schema: schema31.properties.basics.properties.profiles.items.required, parentSchema: schema31.properties.basics.properties.profiles.items, data: data15 };
                  if (vErrors === null) {
                    vErrors = [err19];
                  } else {
                    vErrors.push(err19);
                  }
                  errors++;
                }
                if (data15.url === void 0) {
                  const err20 = { instancePath: instancePath + "/basics/profiles/" + i0, schemaPath: "#/properties/basics/properties/profiles/items/required", keyword: "required", params: { missingProperty: "url" }, message: "must have required property 'url'", schema: schema31.properties.basics.properties.profiles.items.required, parentSchema: schema31.properties.basics.properties.profiles.items, data: data15 };
                  if (vErrors === null) {
                    vErrors = [err20];
                  } else {
                    vErrors.push(err20);
                  }
                  errors++;
                }
                if (data15.network !== void 0) {
                  let data16 = data15.network;
                  if (typeof data16 !== "string") {
                    const err21 = { instancePath: instancePath + "/basics/profiles/" + i0 + "/network", schemaPath: "#/properties/basics/properties/profiles/items/properties/network/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.profiles.items.properties.network.type, parentSchema: schema31.properties.basics.properties.profiles.items.properties.network, data: data16 };
                    if (vErrors === null) {
                      vErrors = [err21];
                    } else {
                      vErrors.push(err21);
                    }
                    errors++;
                  }
                }
                if (data15.username !== void 0) {
                  let data17 = data15.username;
                  if (typeof data17 !== "string") {
                    const err22 = { instancePath: instancePath + "/basics/profiles/" + i0 + "/username", schemaPath: "#/properties/basics/properties/profiles/items/properties/username/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.profiles.items.properties.username.type, parentSchema: schema31.properties.basics.properties.profiles.items.properties.username, data: data17 };
                    if (vErrors === null) {
                      vErrors = [err22];
                    } else {
                      vErrors.push(err22);
                    }
                    errors++;
                  }
                }
                if (data15.url !== void 0) {
                  let data18 = data15.url;
                  if (typeof data18 === "string") {
                    if (!pattern4.test(data18)) {
                      const err23 = { instancePath: instancePath + "/basics/profiles/" + i0 + "/url", schemaPath: "#/properties/basics/properties/profiles/items/properties/url/pattern", keyword: "pattern", params: { pattern: "^(https?://|mailto:)" }, message: 'must match pattern "^(https?://|mailto:)"', schema: "^(https?://|mailto:)", parentSchema: schema31.properties.basics.properties.profiles.items.properties.url, data: data18 };
                      if (vErrors === null) {
                        vErrors = [err23];
                      } else {
                        vErrors.push(err23);
                      }
                      errors++;
                    }
                    if (!formats2(data18)) {
                      const err24 = { instancePath: instancePath + "/basics/profiles/" + i0 + "/url", schemaPath: "#/properties/basics/properties/profiles/items/properties/url/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"', schema: "uri", parentSchema: schema31.properties.basics.properties.profiles.items.properties.url, data: data18 };
                      if (vErrors === null) {
                        vErrors = [err24];
                      } else {
                        vErrors.push(err24);
                      }
                      errors++;
                    }
                  } else {
                    const err25 = { instancePath: instancePath + "/basics/profiles/" + i0 + "/url", schemaPath: "#/properties/basics/properties/profiles/items/properties/url/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.basics.properties.profiles.items.properties.url.type, parentSchema: schema31.properties.basics.properties.profiles.items.properties.url, data: data18 };
                    if (vErrors === null) {
                      vErrors = [err25];
                    } else {
                      vErrors.push(err25);
                    }
                    errors++;
                  }
                }
              } else {
                const err26 = { instancePath: instancePath + "/basics/profiles/" + i0, schemaPath: "#/properties/basics/properties/profiles/items/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema31.properties.basics.properties.profiles.items.type, parentSchema: schema31.properties.basics.properties.profiles.items, data: data15 };
                if (vErrors === null) {
                  vErrors = [err26];
                } else {
                  vErrors.push(err26);
                }
                errors++;
              }
            }
          } else {
            const err27 = { instancePath: instancePath + "/basics/profiles", schemaPath: "#/properties/basics/properties/profiles/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.basics.properties.profiles.type, parentSchema: schema31.properties.basics.properties.profiles, data: data14 };
            if (vErrors === null) {
              vErrors = [err27];
            } else {
              vErrors.push(err27);
            }
            errors++;
          }
        }
      } else {
        const err28 = { instancePath: instancePath + "/basics", schemaPath: "#/properties/basics/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema31.properties.basics.type, parentSchema: schema31.properties.basics, data: data0 };
        if (vErrors === null) {
          vErrors = [err28];
        } else {
          vErrors.push(err28);
        }
        errors++;
      }
    }
    if (data.work !== void 0) {
      let data19 = data.work;
      if (Array.isArray(data19)) {
        const len1 = data19.length;
        for (let i1 = 0; i1 < len1; i1++) {
          let data20 = data19[i1];
          if (data20 && typeof data20 == "object" && !Array.isArray(data20)) {
            if (data20.name === void 0) {
              const err29 = { instancePath: instancePath + "/work/" + i1, schemaPath: "#/properties/work/items/required", keyword: "required", params: { missingProperty: "name" }, message: "must have required property 'name'", schema: schema31.properties.work.items.required, parentSchema: schema31.properties.work.items, data: data20 };
              if (vErrors === null) {
                vErrors = [err29];
              } else {
                vErrors.push(err29);
              }
              errors++;
            }
            if (data20.position === void 0) {
              const err30 = { instancePath: instancePath + "/work/" + i1, schemaPath: "#/properties/work/items/required", keyword: "required", params: { missingProperty: "position" }, message: "must have required property 'position'", schema: schema31.properties.work.items.required, parentSchema: schema31.properties.work.items, data: data20 };
              if (vErrors === null) {
                vErrors = [err30];
              } else {
                vErrors.push(err30);
              }
              errors++;
            }
            if (data20.startDate === void 0) {
              const err31 = { instancePath: instancePath + "/work/" + i1, schemaPath: "#/properties/work/items/required", keyword: "required", params: { missingProperty: "startDate" }, message: "must have required property 'startDate'", schema: schema31.properties.work.items.required, parentSchema: schema31.properties.work.items, data: data20 };
              if (vErrors === null) {
                vErrors = [err31];
              } else {
                vErrors.push(err31);
              }
              errors++;
            }
            if (data20.name !== void 0) {
              let data21 = data20.name;
              if (typeof data21 === "string") {
                if (func1(data21) < 1) {
                  const err32 = { instancePath: instancePath + "/work/" + i1 + "/name", schemaPath: "#/properties/work/items/properties/name/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", schema: 1, parentSchema: schema31.properties.work.items.properties.name, data: data21 };
                  if (vErrors === null) {
                    vErrors = [err32];
                  } else {
                    vErrors.push(err32);
                  }
                  errors++;
                }
              } else {
                const err33 = { instancePath: instancePath + "/work/" + i1 + "/name", schemaPath: "#/properties/work/items/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.work.items.properties.name.type, parentSchema: schema31.properties.work.items.properties.name, data: data21 };
                if (vErrors === null) {
                  vErrors = [err33];
                } else {
                  vErrors.push(err33);
                }
                errors++;
              }
            }
            if (data20.position !== void 0) {
              let data22 = data20.position;
              if (typeof data22 === "string") {
                if (func1(data22) < 1) {
                  const err34 = { instancePath: instancePath + "/work/" + i1 + "/position", schemaPath: "#/properties/work/items/properties/position/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", schema: 1, parentSchema: schema31.properties.work.items.properties.position, data: data22 };
                  if (vErrors === null) {
                    vErrors = [err34];
                  } else {
                    vErrors.push(err34);
                  }
                  errors++;
                }
              } else {
                const err35 = { instancePath: instancePath + "/work/" + i1 + "/position", schemaPath: "#/properties/work/items/properties/position/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.work.items.properties.position.type, parentSchema: schema31.properties.work.items.properties.position, data: data22 };
                if (vErrors === null) {
                  vErrors = [err35];
                } else {
                  vErrors.push(err35);
                }
                errors++;
              }
            }
            if (data20.url !== void 0) {
              let data23 = data20.url;
              if (typeof data23 === "string") {
                if (!pattern4.test(data23)) {
                  const err36 = { instancePath: instancePath + "/work/" + i1 + "/url", schemaPath: "#/properties/work/items/properties/url/pattern", keyword: "pattern", params: { pattern: "^(https?://|mailto:)" }, message: 'must match pattern "^(https?://|mailto:)"', schema: "^(https?://|mailto:)", parentSchema: schema31.properties.work.items.properties.url, data: data23 };
                  if (vErrors === null) {
                    vErrors = [err36];
                  } else {
                    vErrors.push(err36);
                  }
                  errors++;
                }
                if (!formats2(data23)) {
                  const err37 = { instancePath: instancePath + "/work/" + i1 + "/url", schemaPath: "#/properties/work/items/properties/url/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"', schema: "uri", parentSchema: schema31.properties.work.items.properties.url, data: data23 };
                  if (vErrors === null) {
                    vErrors = [err37];
                  } else {
                    vErrors.push(err37);
                  }
                  errors++;
                }
              } else {
                const err38 = { instancePath: instancePath + "/work/" + i1 + "/url", schemaPath: "#/properties/work/items/properties/url/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.work.items.properties.url.type, parentSchema: schema31.properties.work.items.properties.url, data: data23 };
                if (vErrors === null) {
                  vErrors = [err38];
                } else {
                  vErrors.push(err38);
                }
                errors++;
              }
            }
            if (data20.startDate !== void 0) {
              let data24 = data20.startDate;
              if (typeof data24 === "string") {
                if (!pattern7.test(data24)) {
                  const err39 = { instancePath: instancePath + "/work/" + i1 + "/startDate", schemaPath: "#/$defs/date/pattern", keyword: "pattern", params: { pattern: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$" }, message: 'must match pattern "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$"', schema: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$", parentSchema: schema32, data: data24 };
                  if (vErrors === null) {
                    vErrors = [err39];
                  } else {
                    vErrors.push(err39);
                  }
                  errors++;
                }
              } else {
                const err40 = { instancePath: instancePath + "/work/" + i1 + "/startDate", schemaPath: "#/$defs/date/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema32.type, parentSchema: schema32, data: data24 };
                if (vErrors === null) {
                  vErrors = [err40];
                } else {
                  vErrors.push(err40);
                }
                errors++;
              }
            }
            if (data20.endDate !== void 0) {
              let data25 = data20.endDate;
              if (typeof data25 === "string") {
                if (!pattern7.test(data25)) {
                  const err41 = { instancePath: instancePath + "/work/" + i1 + "/endDate", schemaPath: "#/$defs/date/pattern", keyword: "pattern", params: { pattern: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$" }, message: 'must match pattern "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$"', schema: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$", parentSchema: schema32, data: data25 };
                  if (vErrors === null) {
                    vErrors = [err41];
                  } else {
                    vErrors.push(err41);
                  }
                  errors++;
                }
              } else {
                const err42 = { instancePath: instancePath + "/work/" + i1 + "/endDate", schemaPath: "#/$defs/date/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema32.type, parentSchema: schema32, data: data25 };
                if (vErrors === null) {
                  vErrors = [err42];
                } else {
                  vErrors.push(err42);
                }
                errors++;
              }
            }
            if (data20.summary !== void 0) {
              let data26 = data20.summary;
              if (typeof data26 !== "string") {
                const err43 = { instancePath: instancePath + "/work/" + i1 + "/summary", schemaPath: "#/properties/work/items/properties/summary/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.work.items.properties.summary.type, parentSchema: schema31.properties.work.items.properties.summary, data: data26 };
                if (vErrors === null) {
                  vErrors = [err43];
                } else {
                  vErrors.push(err43);
                }
                errors++;
              }
            }
            if (data20.highlights !== void 0) {
              let data27 = data20.highlights;
              if (Array.isArray(data27)) {
                const len2 = data27.length;
                for (let i2 = 0; i2 < len2; i2++) {
                  let data28 = data27[i2];
                  if (typeof data28 === "string") {
                    if (func1(data28) < 1) {
                      const err44 = { instancePath: instancePath + "/work/" + i1 + "/highlights/" + i2, schemaPath: "#/properties/work/items/properties/highlights/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", schema: 1, parentSchema: schema31.properties.work.items.properties.highlights.items, data: data28 };
                      if (vErrors === null) {
                        vErrors = [err44];
                      } else {
                        vErrors.push(err44);
                      }
                      errors++;
                    }
                  } else {
                    const err45 = { instancePath: instancePath + "/work/" + i1 + "/highlights/" + i2, schemaPath: "#/properties/work/items/properties/highlights/items/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.work.items.properties.highlights.items.type, parentSchema: schema31.properties.work.items.properties.highlights.items, data: data28 };
                    if (vErrors === null) {
                      vErrors = [err45];
                    } else {
                      vErrors.push(err45);
                    }
                    errors++;
                  }
                }
              } else {
                const err46 = { instancePath: instancePath + "/work/" + i1 + "/highlights", schemaPath: "#/properties/work/items/properties/highlights/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.work.items.properties.highlights.type, parentSchema: schema31.properties.work.items.properties.highlights, data: data27 };
                if (vErrors === null) {
                  vErrors = [err46];
                } else {
                  vErrors.push(err46);
                }
                errors++;
              }
            }
          } else {
            const err47 = { instancePath: instancePath + "/work/" + i1, schemaPath: "#/properties/work/items/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema31.properties.work.items.type, parentSchema: schema31.properties.work.items, data: data20 };
            if (vErrors === null) {
              vErrors = [err47];
            } else {
              vErrors.push(err47);
            }
            errors++;
          }
        }
      } else {
        const err48 = { instancePath: instancePath + "/work", schemaPath: "#/properties/work/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.work.type, parentSchema: schema31.properties.work, data: data19 };
        if (vErrors === null) {
          vErrors = [err48];
        } else {
          vErrors.push(err48);
        }
        errors++;
      }
    }
    if (data.education !== void 0) {
      let data29 = data.education;
      if (Array.isArray(data29)) {
        const len3 = data29.length;
        for (let i3 = 0; i3 < len3; i3++) {
          let data30 = data29[i3];
          if (data30 && typeof data30 == "object" && !Array.isArray(data30)) {
            if (data30.institution === void 0) {
              const err49 = { instancePath: instancePath + "/education/" + i3, schemaPath: "#/properties/education/items/required", keyword: "required", params: { missingProperty: "institution" }, message: "must have required property 'institution'", schema: schema31.properties.education.items.required, parentSchema: schema31.properties.education.items, data: data30 };
              if (vErrors === null) {
                vErrors = [err49];
              } else {
                vErrors.push(err49);
              }
              errors++;
            }
            if (data30.institution !== void 0) {
              let data31 = data30.institution;
              if (typeof data31 === "string") {
                if (func1(data31) < 1) {
                  const err50 = { instancePath: instancePath + "/education/" + i3 + "/institution", schemaPath: "#/properties/education/items/properties/institution/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", schema: 1, parentSchema: schema31.properties.education.items.properties.institution, data: data31 };
                  if (vErrors === null) {
                    vErrors = [err50];
                  } else {
                    vErrors.push(err50);
                  }
                  errors++;
                }
              } else {
                const err51 = { instancePath: instancePath + "/education/" + i3 + "/institution", schemaPath: "#/properties/education/items/properties/institution/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.education.items.properties.institution.type, parentSchema: schema31.properties.education.items.properties.institution, data: data31 };
                if (vErrors === null) {
                  vErrors = [err51];
                } else {
                  vErrors.push(err51);
                }
                errors++;
              }
            }
            if (data30.url !== void 0) {
              let data32 = data30.url;
              if (typeof data32 === "string") {
                if (!pattern4.test(data32)) {
                  const err52 = { instancePath: instancePath + "/education/" + i3 + "/url", schemaPath: "#/properties/education/items/properties/url/pattern", keyword: "pattern", params: { pattern: "^(https?://|mailto:)" }, message: 'must match pattern "^(https?://|mailto:)"', schema: "^(https?://|mailto:)", parentSchema: schema31.properties.education.items.properties.url, data: data32 };
                  if (vErrors === null) {
                    vErrors = [err52];
                  } else {
                    vErrors.push(err52);
                  }
                  errors++;
                }
                if (!formats2(data32)) {
                  const err53 = { instancePath: instancePath + "/education/" + i3 + "/url", schemaPath: "#/properties/education/items/properties/url/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"', schema: "uri", parentSchema: schema31.properties.education.items.properties.url, data: data32 };
                  if (vErrors === null) {
                    vErrors = [err53];
                  } else {
                    vErrors.push(err53);
                  }
                  errors++;
                }
              } else {
                const err54 = { instancePath: instancePath + "/education/" + i3 + "/url", schemaPath: "#/properties/education/items/properties/url/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.education.items.properties.url.type, parentSchema: schema31.properties.education.items.properties.url, data: data32 };
                if (vErrors === null) {
                  vErrors = [err54];
                } else {
                  vErrors.push(err54);
                }
                errors++;
              }
            }
            if (data30.area !== void 0) {
              let data33 = data30.area;
              if (typeof data33 !== "string") {
                const err55 = { instancePath: instancePath + "/education/" + i3 + "/area", schemaPath: "#/properties/education/items/properties/area/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.education.items.properties.area.type, parentSchema: schema31.properties.education.items.properties.area, data: data33 };
                if (vErrors === null) {
                  vErrors = [err55];
                } else {
                  vErrors.push(err55);
                }
                errors++;
              }
            }
            if (data30.studyType !== void 0) {
              let data34 = data30.studyType;
              if (typeof data34 !== "string") {
                const err56 = { instancePath: instancePath + "/education/" + i3 + "/studyType", schemaPath: "#/properties/education/items/properties/studyType/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.education.items.properties.studyType.type, parentSchema: schema31.properties.education.items.properties.studyType, data: data34 };
                if (vErrors === null) {
                  vErrors = [err56];
                } else {
                  vErrors.push(err56);
                }
                errors++;
              }
            }
            if (data30.startDate !== void 0) {
              let data35 = data30.startDate;
              if (typeof data35 === "string") {
                if (!pattern7.test(data35)) {
                  const err57 = { instancePath: instancePath + "/education/" + i3 + "/startDate", schemaPath: "#/$defs/date/pattern", keyword: "pattern", params: { pattern: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$" }, message: 'must match pattern "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$"', schema: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$", parentSchema: schema32, data: data35 };
                  if (vErrors === null) {
                    vErrors = [err57];
                  } else {
                    vErrors.push(err57);
                  }
                  errors++;
                }
              } else {
                const err58 = { instancePath: instancePath + "/education/" + i3 + "/startDate", schemaPath: "#/$defs/date/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema32.type, parentSchema: schema32, data: data35 };
                if (vErrors === null) {
                  vErrors = [err58];
                } else {
                  vErrors.push(err58);
                }
                errors++;
              }
            }
            if (data30.endDate !== void 0) {
              let data36 = data30.endDate;
              if (typeof data36 === "string") {
                if (!pattern7.test(data36)) {
                  const err59 = { instancePath: instancePath + "/education/" + i3 + "/endDate", schemaPath: "#/$defs/date/pattern", keyword: "pattern", params: { pattern: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$" }, message: 'must match pattern "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$"', schema: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$", parentSchema: schema32, data: data36 };
                  if (vErrors === null) {
                    vErrors = [err59];
                  } else {
                    vErrors.push(err59);
                  }
                  errors++;
                }
              } else {
                const err60 = { instancePath: instancePath + "/education/" + i3 + "/endDate", schemaPath: "#/$defs/date/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema32.type, parentSchema: schema32, data: data36 };
                if (vErrors === null) {
                  vErrors = [err60];
                } else {
                  vErrors.push(err60);
                }
                errors++;
              }
            }
            if (data30.score !== void 0) {
              let data37 = data30.score;
              if (typeof data37 !== "string") {
                const err61 = { instancePath: instancePath + "/education/" + i3 + "/score", schemaPath: "#/properties/education/items/properties/score/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.education.items.properties.score.type, parentSchema: schema31.properties.education.items.properties.score, data: data37 };
                if (vErrors === null) {
                  vErrors = [err61];
                } else {
                  vErrors.push(err61);
                }
                errors++;
              }
            }
          } else {
            const err62 = { instancePath: instancePath + "/education/" + i3, schemaPath: "#/properties/education/items/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema31.properties.education.items.type, parentSchema: schema31.properties.education.items, data: data30 };
            if (vErrors === null) {
              vErrors = [err62];
            } else {
              vErrors.push(err62);
            }
            errors++;
          }
        }
      } else {
        const err63 = { instancePath: instancePath + "/education", schemaPath: "#/properties/education/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.education.type, parentSchema: schema31.properties.education, data: data29 };
        if (vErrors === null) {
          vErrors = [err63];
        } else {
          vErrors.push(err63);
        }
        errors++;
      }
    }
    if (data.skills !== void 0) {
      let data38 = data.skills;
      if (Array.isArray(data38)) {
        const len4 = data38.length;
        for (let i4 = 0; i4 < len4; i4++) {
          let data39 = data38[i4];
          if (data39 && typeof data39 == "object" && !Array.isArray(data39)) {
            if (data39.name === void 0) {
              const err64 = { instancePath: instancePath + "/skills/" + i4, schemaPath: "#/properties/skills/items/required", keyword: "required", params: { missingProperty: "name" }, message: "must have required property 'name'", schema: schema31.properties.skills.items.required, parentSchema: schema31.properties.skills.items, data: data39 };
              if (vErrors === null) {
                vErrors = [err64];
              } else {
                vErrors.push(err64);
              }
              errors++;
            }
            if (data39.name !== void 0) {
              let data40 = data39.name;
              if (typeof data40 === "string") {
                if (func1(data40) < 1) {
                  const err65 = { instancePath: instancePath + "/skills/" + i4 + "/name", schemaPath: "#/properties/skills/items/properties/name/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", schema: 1, parentSchema: schema31.properties.skills.items.properties.name, data: data40 };
                  if (vErrors === null) {
                    vErrors = [err65];
                  } else {
                    vErrors.push(err65);
                  }
                  errors++;
                }
              } else {
                const err66 = { instancePath: instancePath + "/skills/" + i4 + "/name", schemaPath: "#/properties/skills/items/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.skills.items.properties.name.type, parentSchema: schema31.properties.skills.items.properties.name, data: data40 };
                if (vErrors === null) {
                  vErrors = [err66];
                } else {
                  vErrors.push(err66);
                }
                errors++;
              }
            }
            if (data39.level !== void 0) {
              let data41 = data39.level;
              if (typeof data41 !== "string") {
                const err67 = { instancePath: instancePath + "/skills/" + i4 + "/level", schemaPath: "#/properties/skills/items/properties/level/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.skills.items.properties.level.type, parentSchema: schema31.properties.skills.items.properties.level, data: data41 };
                if (vErrors === null) {
                  vErrors = [err67];
                } else {
                  vErrors.push(err67);
                }
                errors++;
              }
            }
            if (data39.keywords !== void 0) {
              let data42 = data39.keywords;
              if (Array.isArray(data42)) {
                const len5 = data42.length;
                for (let i5 = 0; i5 < len5; i5++) {
                  let data43 = data42[i5];
                  if (typeof data43 === "string") {
                    if (func1(data43) < 1) {
                      const err68 = { instancePath: instancePath + "/skills/" + i4 + "/keywords/" + i5, schemaPath: "#/properties/skills/items/properties/keywords/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", schema: 1, parentSchema: schema31.properties.skills.items.properties.keywords.items, data: data43 };
                      if (vErrors === null) {
                        vErrors = [err68];
                      } else {
                        vErrors.push(err68);
                      }
                      errors++;
                    }
                  } else {
                    const err69 = { instancePath: instancePath + "/skills/" + i4 + "/keywords/" + i5, schemaPath: "#/properties/skills/items/properties/keywords/items/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.skills.items.properties.keywords.items.type, parentSchema: schema31.properties.skills.items.properties.keywords.items, data: data43 };
                    if (vErrors === null) {
                      vErrors = [err69];
                    } else {
                      vErrors.push(err69);
                    }
                    errors++;
                  }
                }
              } else {
                const err70 = { instancePath: instancePath + "/skills/" + i4 + "/keywords", schemaPath: "#/properties/skills/items/properties/keywords/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.skills.items.properties.keywords.type, parentSchema: schema31.properties.skills.items.properties.keywords, data: data42 };
                if (vErrors === null) {
                  vErrors = [err70];
                } else {
                  vErrors.push(err70);
                }
                errors++;
              }
            }
          } else {
            const err71 = { instancePath: instancePath + "/skills/" + i4, schemaPath: "#/properties/skills/items/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema31.properties.skills.items.type, parentSchema: schema31.properties.skills.items, data: data39 };
            if (vErrors === null) {
              vErrors = [err71];
            } else {
              vErrors.push(err71);
            }
            errors++;
          }
        }
      } else {
        const err72 = { instancePath: instancePath + "/skills", schemaPath: "#/properties/skills/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.skills.type, parentSchema: schema31.properties.skills, data: data38 };
        if (vErrors === null) {
          vErrors = [err72];
        } else {
          vErrors.push(err72);
        }
        errors++;
      }
    }
    if (data.projects !== void 0) {
      let data44 = data.projects;
      if (Array.isArray(data44)) {
        const len6 = data44.length;
        for (let i6 = 0; i6 < len6; i6++) {
          let data45 = data44[i6];
          if (data45 && typeof data45 == "object" && !Array.isArray(data45)) {
            if (data45.name === void 0) {
              const err73 = { instancePath: instancePath + "/projects/" + i6, schemaPath: "#/properties/projects/items/required", keyword: "required", params: { missingProperty: "name" }, message: "must have required property 'name'", schema: schema31.properties.projects.items.required, parentSchema: schema31.properties.projects.items, data: data45 };
              if (vErrors === null) {
                vErrors = [err73];
              } else {
                vErrors.push(err73);
              }
              errors++;
            }
            if (data45.name !== void 0) {
              let data46 = data45.name;
              if (typeof data46 === "string") {
                if (func1(data46) < 1) {
                  const err74 = { instancePath: instancePath + "/projects/" + i6 + "/name", schemaPath: "#/properties/projects/items/properties/name/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", schema: 1, parentSchema: schema31.properties.projects.items.properties.name, data: data46 };
                  if (vErrors === null) {
                    vErrors = [err74];
                  } else {
                    vErrors.push(err74);
                  }
                  errors++;
                }
              } else {
                const err75 = { instancePath: instancePath + "/projects/" + i6 + "/name", schemaPath: "#/properties/projects/items/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.projects.items.properties.name.type, parentSchema: schema31.properties.projects.items.properties.name, data: data46 };
                if (vErrors === null) {
                  vErrors = [err75];
                } else {
                  vErrors.push(err75);
                }
                errors++;
              }
            }
            if (data45.description !== void 0) {
              let data47 = data45.description;
              if (typeof data47 !== "string") {
                const err76 = { instancePath: instancePath + "/projects/" + i6 + "/description", schemaPath: "#/properties/projects/items/properties/description/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.projects.items.properties.description.type, parentSchema: schema31.properties.projects.items.properties.description, data: data47 };
                if (vErrors === null) {
                  vErrors = [err76];
                } else {
                  vErrors.push(err76);
                }
                errors++;
              }
            }
            if (data45.url !== void 0) {
              let data48 = data45.url;
              if (typeof data48 === "string") {
                if (!pattern4.test(data48)) {
                  const err77 = { instancePath: instancePath + "/projects/" + i6 + "/url", schemaPath: "#/properties/projects/items/properties/url/pattern", keyword: "pattern", params: { pattern: "^(https?://|mailto:)" }, message: 'must match pattern "^(https?://|mailto:)"', schema: "^(https?://|mailto:)", parentSchema: schema31.properties.projects.items.properties.url, data: data48 };
                  if (vErrors === null) {
                    vErrors = [err77];
                  } else {
                    vErrors.push(err77);
                  }
                  errors++;
                }
                if (!formats2(data48)) {
                  const err78 = { instancePath: instancePath + "/projects/" + i6 + "/url", schemaPath: "#/properties/projects/items/properties/url/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"', schema: "uri", parentSchema: schema31.properties.projects.items.properties.url, data: data48 };
                  if (vErrors === null) {
                    vErrors = [err78];
                  } else {
                    vErrors.push(err78);
                  }
                  errors++;
                }
              } else {
                const err79 = { instancePath: instancePath + "/projects/" + i6 + "/url", schemaPath: "#/properties/projects/items/properties/url/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.projects.items.properties.url.type, parentSchema: schema31.properties.projects.items.properties.url, data: data48 };
                if (vErrors === null) {
                  vErrors = [err79];
                } else {
                  vErrors.push(err79);
                }
                errors++;
              }
            }
            if (data45.startDate !== void 0) {
              let data49 = data45.startDate;
              if (typeof data49 === "string") {
                if (!pattern7.test(data49)) {
                  const err80 = { instancePath: instancePath + "/projects/" + i6 + "/startDate", schemaPath: "#/$defs/date/pattern", keyword: "pattern", params: { pattern: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$" }, message: 'must match pattern "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$"', schema: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$", parentSchema: schema32, data: data49 };
                  if (vErrors === null) {
                    vErrors = [err80];
                  } else {
                    vErrors.push(err80);
                  }
                  errors++;
                }
              } else {
                const err81 = { instancePath: instancePath + "/projects/" + i6 + "/startDate", schemaPath: "#/$defs/date/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema32.type, parentSchema: schema32, data: data49 };
                if (vErrors === null) {
                  vErrors = [err81];
                } else {
                  vErrors.push(err81);
                }
                errors++;
              }
            }
            if (data45.endDate !== void 0) {
              let data50 = data45.endDate;
              if (typeof data50 === "string") {
                if (!pattern7.test(data50)) {
                  const err82 = { instancePath: instancePath + "/projects/" + i6 + "/endDate", schemaPath: "#/$defs/date/pattern", keyword: "pattern", params: { pattern: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$" }, message: 'must match pattern "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$"', schema: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$", parentSchema: schema32, data: data50 };
                  if (vErrors === null) {
                    vErrors = [err82];
                  } else {
                    vErrors.push(err82);
                  }
                  errors++;
                }
              } else {
                const err83 = { instancePath: instancePath + "/projects/" + i6 + "/endDate", schemaPath: "#/$defs/date/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema32.type, parentSchema: schema32, data: data50 };
                if (vErrors === null) {
                  vErrors = [err83];
                } else {
                  vErrors.push(err83);
                }
                errors++;
              }
            }
            if (data45.highlights !== void 0) {
              let data51 = data45.highlights;
              if (Array.isArray(data51)) {
                const len7 = data51.length;
                for (let i7 = 0; i7 < len7; i7++) {
                  let data52 = data51[i7];
                  if (typeof data52 === "string") {
                    if (func1(data52) < 1) {
                      const err84 = { instancePath: instancePath + "/projects/" + i6 + "/highlights/" + i7, schemaPath: "#/properties/projects/items/properties/highlights/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters", schema: 1, parentSchema: schema31.properties.projects.items.properties.highlights.items, data: data52 };
                      if (vErrors === null) {
                        vErrors = [err84];
                      } else {
                        vErrors.push(err84);
                      }
                      errors++;
                    }
                  } else {
                    const err85 = { instancePath: instancePath + "/projects/" + i6 + "/highlights/" + i7, schemaPath: "#/properties/projects/items/properties/highlights/items/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.projects.items.properties.highlights.items.type, parentSchema: schema31.properties.projects.items.properties.highlights.items, data: data52 };
                    if (vErrors === null) {
                      vErrors = [err85];
                    } else {
                      vErrors.push(err85);
                    }
                    errors++;
                  }
                }
              } else {
                const err86 = { instancePath: instancePath + "/projects/" + i6 + "/highlights", schemaPath: "#/properties/projects/items/properties/highlights/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.projects.items.properties.highlights.type, parentSchema: schema31.properties.projects.items.properties.highlights, data: data51 };
                if (vErrors === null) {
                  vErrors = [err86];
                } else {
                  vErrors.push(err86);
                }
                errors++;
              }
            }
          } else {
            const err87 = { instancePath: instancePath + "/projects/" + i6, schemaPath: "#/properties/projects/items/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema31.properties.projects.items.type, parentSchema: schema31.properties.projects.items, data: data45 };
            if (vErrors === null) {
              vErrors = [err87];
            } else {
              vErrors.push(err87);
            }
            errors++;
          }
        }
      } else {
        const err88 = { instancePath: instancePath + "/projects", schemaPath: "#/properties/projects/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.projects.type, parentSchema: schema31.properties.projects, data: data44 };
        if (vErrors === null) {
          vErrors = [err88];
        } else {
          vErrors.push(err88);
        }
        errors++;
      }
    }
    if (data.certificates !== void 0) {
      let data53 = data.certificates;
      if (Array.isArray(data53)) {
        const len8 = data53.length;
        for (let i8 = 0; i8 < len8; i8++) {
          let data54 = data53[i8];
          if (data54 && typeof data54 == "object" && !Array.isArray(data54)) {
            if (data54.name === void 0) {
              const err89 = { instancePath: instancePath + "/certificates/" + i8, schemaPath: "#/properties/certificates/items/required", keyword: "required", params: { missingProperty: "name" }, message: "must have required property 'name'", schema: schema31.properties.certificates.items.required, parentSchema: schema31.properties.certificates.items, data: data54 };
              if (vErrors === null) {
                vErrors = [err89];
              } else {
                vErrors.push(err89);
              }
              errors++;
            }
            if (data54.name !== void 0) {
              let data55 = data54.name;
              if (typeof data55 !== "string") {
                const err90 = { instancePath: instancePath + "/certificates/" + i8 + "/name", schemaPath: "#/properties/certificates/items/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.certificates.items.properties.name.type, parentSchema: schema31.properties.certificates.items.properties.name, data: data55 };
                if (vErrors === null) {
                  vErrors = [err90];
                } else {
                  vErrors.push(err90);
                }
                errors++;
              }
            }
            if (data54.date !== void 0) {
              let data56 = data54.date;
              if (typeof data56 === "string") {
                if (!pattern7.test(data56)) {
                  const err91 = { instancePath: instancePath + "/certificates/" + i8 + "/date", schemaPath: "#/$defs/date/pattern", keyword: "pattern", params: { pattern: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$" }, message: 'must match pattern "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$"', schema: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$", parentSchema: schema32, data: data56 };
                  if (vErrors === null) {
                    vErrors = [err91];
                  } else {
                    vErrors.push(err91);
                  }
                  errors++;
                }
              } else {
                const err92 = { instancePath: instancePath + "/certificates/" + i8 + "/date", schemaPath: "#/$defs/date/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema32.type, parentSchema: schema32, data: data56 };
                if (vErrors === null) {
                  vErrors = [err92];
                } else {
                  vErrors.push(err92);
                }
                errors++;
              }
            }
            if (data54.issuer !== void 0) {
              let data57 = data54.issuer;
              if (typeof data57 !== "string") {
                const err93 = { instancePath: instancePath + "/certificates/" + i8 + "/issuer", schemaPath: "#/properties/certificates/items/properties/issuer/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.certificates.items.properties.issuer.type, parentSchema: schema31.properties.certificates.items.properties.issuer, data: data57 };
                if (vErrors === null) {
                  vErrors = [err93];
                } else {
                  vErrors.push(err93);
                }
                errors++;
              }
            }
            if (data54.url !== void 0) {
              let data58 = data54.url;
              if (typeof data58 === "string") {
                if (!pattern4.test(data58)) {
                  const err94 = { instancePath: instancePath + "/certificates/" + i8 + "/url", schemaPath: "#/properties/certificates/items/properties/url/pattern", keyword: "pattern", params: { pattern: "^(https?://|mailto:)" }, message: 'must match pattern "^(https?://|mailto:)"', schema: "^(https?://|mailto:)", parentSchema: schema31.properties.certificates.items.properties.url, data: data58 };
                  if (vErrors === null) {
                    vErrors = [err94];
                  } else {
                    vErrors.push(err94);
                  }
                  errors++;
                }
                if (!formats2(data58)) {
                  const err95 = { instancePath: instancePath + "/certificates/" + i8 + "/url", schemaPath: "#/properties/certificates/items/properties/url/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"', schema: "uri", parentSchema: schema31.properties.certificates.items.properties.url, data: data58 };
                  if (vErrors === null) {
                    vErrors = [err95];
                  } else {
                    vErrors.push(err95);
                  }
                  errors++;
                }
              } else {
                const err96 = { instancePath: instancePath + "/certificates/" + i8 + "/url", schemaPath: "#/properties/certificates/items/properties/url/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.certificates.items.properties.url.type, parentSchema: schema31.properties.certificates.items.properties.url, data: data58 };
                if (vErrors === null) {
                  vErrors = [err96];
                } else {
                  vErrors.push(err96);
                }
                errors++;
              }
            }
          } else {
            const err97 = { instancePath: instancePath + "/certificates/" + i8, schemaPath: "#/properties/certificates/items/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema31.properties.certificates.items.type, parentSchema: schema31.properties.certificates.items, data: data54 };
            if (vErrors === null) {
              vErrors = [err97];
            } else {
              vErrors.push(err97);
            }
            errors++;
          }
        }
      } else {
        const err98 = { instancePath: instancePath + "/certificates", schemaPath: "#/properties/certificates/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.certificates.type, parentSchema: schema31.properties.certificates, data: data53 };
        if (vErrors === null) {
          vErrors = [err98];
        } else {
          vErrors.push(err98);
        }
        errors++;
      }
    }
    if (data.publications !== void 0) {
      let data59 = data.publications;
      if (Array.isArray(data59)) {
        const len9 = data59.length;
        for (let i9 = 0; i9 < len9; i9++) {
          let data60 = data59[i9];
          if (data60 && typeof data60 == "object" && !Array.isArray(data60)) {
            if (data60.name === void 0) {
              const err99 = { instancePath: instancePath + "/publications/" + i9, schemaPath: "#/properties/publications/items/required", keyword: "required", params: { missingProperty: "name" }, message: "must have required property 'name'", schema: schema31.properties.publications.items.required, parentSchema: schema31.properties.publications.items, data: data60 };
              if (vErrors === null) {
                vErrors = [err99];
              } else {
                vErrors.push(err99);
              }
              errors++;
            }
            if (data60.name !== void 0) {
              let data61 = data60.name;
              if (typeof data61 !== "string") {
                const err100 = { instancePath: instancePath + "/publications/" + i9 + "/name", schemaPath: "#/properties/publications/items/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.publications.items.properties.name.type, parentSchema: schema31.properties.publications.items.properties.name, data: data61 };
                if (vErrors === null) {
                  vErrors = [err100];
                } else {
                  vErrors.push(err100);
                }
                errors++;
              }
            }
            if (data60.publisher !== void 0) {
              let data62 = data60.publisher;
              if (typeof data62 !== "string") {
                const err101 = { instancePath: instancePath + "/publications/" + i9 + "/publisher", schemaPath: "#/properties/publications/items/properties/publisher/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.publications.items.properties.publisher.type, parentSchema: schema31.properties.publications.items.properties.publisher, data: data62 };
                if (vErrors === null) {
                  vErrors = [err101];
                } else {
                  vErrors.push(err101);
                }
                errors++;
              }
            }
            if (data60.releaseDate !== void 0) {
              let data63 = data60.releaseDate;
              if (typeof data63 === "string") {
                if (!pattern7.test(data63)) {
                  const err102 = { instancePath: instancePath + "/publications/" + i9 + "/releaseDate", schemaPath: "#/$defs/date/pattern", keyword: "pattern", params: { pattern: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$" }, message: 'must match pattern "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$"', schema: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$", parentSchema: schema32, data: data63 };
                  if (vErrors === null) {
                    vErrors = [err102];
                  } else {
                    vErrors.push(err102);
                  }
                  errors++;
                }
              } else {
                const err103 = { instancePath: instancePath + "/publications/" + i9 + "/releaseDate", schemaPath: "#/$defs/date/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema32.type, parentSchema: schema32, data: data63 };
                if (vErrors === null) {
                  vErrors = [err103];
                } else {
                  vErrors.push(err103);
                }
                errors++;
              }
            }
            if (data60.url !== void 0) {
              let data64 = data60.url;
              if (typeof data64 === "string") {
                if (!pattern4.test(data64)) {
                  const err104 = { instancePath: instancePath + "/publications/" + i9 + "/url", schemaPath: "#/properties/publications/items/properties/url/pattern", keyword: "pattern", params: { pattern: "^(https?://|mailto:)" }, message: 'must match pattern "^(https?://|mailto:)"', schema: "^(https?://|mailto:)", parentSchema: schema31.properties.publications.items.properties.url, data: data64 };
                  if (vErrors === null) {
                    vErrors = [err104];
                  } else {
                    vErrors.push(err104);
                  }
                  errors++;
                }
                if (!formats2(data64)) {
                  const err105 = { instancePath: instancePath + "/publications/" + i9 + "/url", schemaPath: "#/properties/publications/items/properties/url/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"', schema: "uri", parentSchema: schema31.properties.publications.items.properties.url, data: data64 };
                  if (vErrors === null) {
                    vErrors = [err105];
                  } else {
                    vErrors.push(err105);
                  }
                  errors++;
                }
              } else {
                const err106 = { instancePath: instancePath + "/publications/" + i9 + "/url", schemaPath: "#/properties/publications/items/properties/url/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.publications.items.properties.url.type, parentSchema: schema31.properties.publications.items.properties.url, data: data64 };
                if (vErrors === null) {
                  vErrors = [err106];
                } else {
                  vErrors.push(err106);
                }
                errors++;
              }
            }
            if (data60.summary !== void 0) {
              let data65 = data60.summary;
              if (typeof data65 !== "string") {
                const err107 = { instancePath: instancePath + "/publications/" + i9 + "/summary", schemaPath: "#/properties/publications/items/properties/summary/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.publications.items.properties.summary.type, parentSchema: schema31.properties.publications.items.properties.summary, data: data65 };
                if (vErrors === null) {
                  vErrors = [err107];
                } else {
                  vErrors.push(err107);
                }
                errors++;
              }
            }
          } else {
            const err108 = { instancePath: instancePath + "/publications/" + i9, schemaPath: "#/properties/publications/items/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema31.properties.publications.items.type, parentSchema: schema31.properties.publications.items, data: data60 };
            if (vErrors === null) {
              vErrors = [err108];
            } else {
              vErrors.push(err108);
            }
            errors++;
          }
        }
      } else {
        const err109 = { instancePath: instancePath + "/publications", schemaPath: "#/properties/publications/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.publications.type, parentSchema: schema31.properties.publications, data: data59 };
        if (vErrors === null) {
          vErrors = [err109];
        } else {
          vErrors.push(err109);
        }
        errors++;
      }
    }
    if (data.awards !== void 0) {
      let data66 = data.awards;
      if (Array.isArray(data66)) {
        const len10 = data66.length;
        for (let i10 = 0; i10 < len10; i10++) {
          let data67 = data66[i10];
          if (data67 && typeof data67 == "object" && !Array.isArray(data67)) {
            if (data67.title === void 0) {
              const err110 = { instancePath: instancePath + "/awards/" + i10, schemaPath: "#/properties/awards/items/required", keyword: "required", params: { missingProperty: "title" }, message: "must have required property 'title'", schema: schema31.properties.awards.items.required, parentSchema: schema31.properties.awards.items, data: data67 };
              if (vErrors === null) {
                vErrors = [err110];
              } else {
                vErrors.push(err110);
              }
              errors++;
            }
            if (data67.title !== void 0) {
              let data68 = data67.title;
              if (typeof data68 !== "string") {
                const err111 = { instancePath: instancePath + "/awards/" + i10 + "/title", schemaPath: "#/properties/awards/items/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.awards.items.properties.title.type, parentSchema: schema31.properties.awards.items.properties.title, data: data68 };
                if (vErrors === null) {
                  vErrors = [err111];
                } else {
                  vErrors.push(err111);
                }
                errors++;
              }
            }
            if (data67.date !== void 0) {
              let data69 = data67.date;
              if (typeof data69 === "string") {
                if (!pattern7.test(data69)) {
                  const err112 = { instancePath: instancePath + "/awards/" + i10 + "/date", schemaPath: "#/$defs/date/pattern", keyword: "pattern", params: { pattern: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$" }, message: 'must match pattern "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$"', schema: "^\\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01]))?)?$", parentSchema: schema32, data: data69 };
                  if (vErrors === null) {
                    vErrors = [err112];
                  } else {
                    vErrors.push(err112);
                  }
                  errors++;
                }
              } else {
                const err113 = { instancePath: instancePath + "/awards/" + i10 + "/date", schemaPath: "#/$defs/date/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema32.type, parentSchema: schema32, data: data69 };
                if (vErrors === null) {
                  vErrors = [err113];
                } else {
                  vErrors.push(err113);
                }
                errors++;
              }
            }
            if (data67.awarder !== void 0) {
              let data70 = data67.awarder;
              if (typeof data70 !== "string") {
                const err114 = { instancePath: instancePath + "/awards/" + i10 + "/awarder", schemaPath: "#/properties/awards/items/properties/awarder/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.awards.items.properties.awarder.type, parentSchema: schema31.properties.awards.items.properties.awarder, data: data70 };
                if (vErrors === null) {
                  vErrors = [err114];
                } else {
                  vErrors.push(err114);
                }
                errors++;
              }
            }
            if (data67.summary !== void 0) {
              let data71 = data67.summary;
              if (typeof data71 !== "string") {
                const err115 = { instancePath: instancePath + "/awards/" + i10 + "/summary", schemaPath: "#/properties/awards/items/properties/summary/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.awards.items.properties.summary.type, parentSchema: schema31.properties.awards.items.properties.summary, data: data71 };
                if (vErrors === null) {
                  vErrors = [err115];
                } else {
                  vErrors.push(err115);
                }
                errors++;
              }
            }
          } else {
            const err116 = { instancePath: instancePath + "/awards/" + i10, schemaPath: "#/properties/awards/items/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema31.properties.awards.items.type, parentSchema: schema31.properties.awards.items, data: data67 };
            if (vErrors === null) {
              vErrors = [err116];
            } else {
              vErrors.push(err116);
            }
            errors++;
          }
        }
      } else {
        const err117 = { instancePath: instancePath + "/awards", schemaPath: "#/properties/awards/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.awards.type, parentSchema: schema31.properties.awards, data: data66 };
        if (vErrors === null) {
          vErrors = [err117];
        } else {
          vErrors.push(err117);
        }
        errors++;
      }
    }
    if (data.languages !== void 0) {
      let data72 = data.languages;
      if (Array.isArray(data72)) {
        const len11 = data72.length;
        for (let i11 = 0; i11 < len11; i11++) {
          let data73 = data72[i11];
          if (data73 && typeof data73 == "object" && !Array.isArray(data73)) {
            if (data73.language === void 0) {
              const err118 = { instancePath: instancePath + "/languages/" + i11, schemaPath: "#/properties/languages/items/required", keyword: "required", params: { missingProperty: "language" }, message: "must have required property 'language'", schema: schema31.properties.languages.items.required, parentSchema: schema31.properties.languages.items, data: data73 };
              if (vErrors === null) {
                vErrors = [err118];
              } else {
                vErrors.push(err118);
              }
              errors++;
            }
            if (data73.language !== void 0) {
              let data74 = data73.language;
              if (typeof data74 !== "string") {
                const err119 = { instancePath: instancePath + "/languages/" + i11 + "/language", schemaPath: "#/properties/languages/items/properties/language/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.languages.items.properties.language.type, parentSchema: schema31.properties.languages.items.properties.language, data: data74 };
                if (vErrors === null) {
                  vErrors = [err119];
                } else {
                  vErrors.push(err119);
                }
                errors++;
              }
            }
            if (data73.fluency !== void 0) {
              let data75 = data73.fluency;
              if (typeof data75 !== "string") {
                const err120 = { instancePath: instancePath + "/languages/" + i11 + "/fluency", schemaPath: "#/properties/languages/items/properties/fluency/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.languages.items.properties.fluency.type, parentSchema: schema31.properties.languages.items.properties.fluency, data: data75 };
                if (vErrors === null) {
                  vErrors = [err120];
                } else {
                  vErrors.push(err120);
                }
                errors++;
              }
            }
          } else {
            const err121 = { instancePath: instancePath + "/languages/" + i11, schemaPath: "#/properties/languages/items/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema31.properties.languages.items.type, parentSchema: schema31.properties.languages.items, data: data73 };
            if (vErrors === null) {
              vErrors = [err121];
            } else {
              vErrors.push(err121);
            }
            errors++;
          }
        }
      } else {
        const err122 = { instancePath: instancePath + "/languages", schemaPath: "#/properties/languages/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.languages.type, parentSchema: schema31.properties.languages, data: data72 };
        if (vErrors === null) {
          vErrors = [err122];
        } else {
          vErrors.push(err122);
        }
        errors++;
      }
    }
    if (data.interests !== void 0) {
      let data76 = data.interests;
      if (Array.isArray(data76)) {
        const len12 = data76.length;
        for (let i12 = 0; i12 < len12; i12++) {
          let data77 = data76[i12];
          if (data77 && typeof data77 == "object" && !Array.isArray(data77)) {
            if (data77.name === void 0) {
              const err123 = { instancePath: instancePath + "/interests/" + i12, schemaPath: "#/properties/interests/items/required", keyword: "required", params: { missingProperty: "name" }, message: "must have required property 'name'", schema: schema31.properties.interests.items.required, parentSchema: schema31.properties.interests.items, data: data77 };
              if (vErrors === null) {
                vErrors = [err123];
              } else {
                vErrors.push(err123);
              }
              errors++;
            }
            if (data77.name !== void 0) {
              let data78 = data77.name;
              if (typeof data78 !== "string") {
                const err124 = { instancePath: instancePath + "/interests/" + i12 + "/name", schemaPath: "#/properties/interests/items/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.interests.items.properties.name.type, parentSchema: schema31.properties.interests.items.properties.name, data: data78 };
                if (vErrors === null) {
                  vErrors = [err124];
                } else {
                  vErrors.push(err124);
                }
                errors++;
              }
            }
            if (data77.keywords !== void 0) {
              let data79 = data77.keywords;
              if (Array.isArray(data79)) {
                const len13 = data79.length;
                for (let i13 = 0; i13 < len13; i13++) {
                  let data80 = data79[i13];
                  if (typeof data80 !== "string") {
                    const err125 = { instancePath: instancePath + "/interests/" + i12 + "/keywords/" + i13, schemaPath: "#/properties/interests/items/properties/keywords/items/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.interests.items.properties.keywords.items.type, parentSchema: schema31.properties.interests.items.properties.keywords.items, data: data80 };
                    if (vErrors === null) {
                      vErrors = [err125];
                    } else {
                      vErrors.push(err125);
                    }
                    errors++;
                  }
                }
              } else {
                const err126 = { instancePath: instancePath + "/interests/" + i12 + "/keywords", schemaPath: "#/properties/interests/items/properties/keywords/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.interests.items.properties.keywords.type, parentSchema: schema31.properties.interests.items.properties.keywords, data: data79 };
                if (vErrors === null) {
                  vErrors = [err126];
                } else {
                  vErrors.push(err126);
                }
                errors++;
              }
            }
          } else {
            const err127 = { instancePath: instancePath + "/interests/" + i12, schemaPath: "#/properties/interests/items/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema31.properties.interests.items.type, parentSchema: schema31.properties.interests.items, data: data77 };
            if (vErrors === null) {
              vErrors = [err127];
            } else {
              vErrors.push(err127);
            }
            errors++;
          }
        }
      } else {
        const err128 = { instancePath: instancePath + "/interests", schemaPath: "#/properties/interests/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.interests.type, parentSchema: schema31.properties.interests, data: data76 };
        if (vErrors === null) {
          vErrors = [err128];
        } else {
          vErrors.push(err128);
        }
        errors++;
      }
    }
    if (data.references !== void 0) {
      let data81 = data.references;
      if (Array.isArray(data81)) {
        const len14 = data81.length;
        for (let i14 = 0; i14 < len14; i14++) {
          let data82 = data81[i14];
          if (data82 && typeof data82 == "object" && !Array.isArray(data82)) {
            if (data82.name === void 0) {
              const err129 = { instancePath: instancePath + "/references/" + i14, schemaPath: "#/properties/references/items/required", keyword: "required", params: { missingProperty: "name" }, message: "must have required property 'name'", schema: schema31.properties.references.items.required, parentSchema: schema31.properties.references.items, data: data82 };
              if (vErrors === null) {
                vErrors = [err129];
              } else {
                vErrors.push(err129);
              }
              errors++;
            }
            if (data82.name !== void 0) {
              let data83 = data82.name;
              if (typeof data83 !== "string") {
                const err130 = { instancePath: instancePath + "/references/" + i14 + "/name", schemaPath: "#/properties/references/items/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.references.items.properties.name.type, parentSchema: schema31.properties.references.items.properties.name, data: data83 };
                if (vErrors === null) {
                  vErrors = [err130];
                } else {
                  vErrors.push(err130);
                }
                errors++;
              }
            }
            if (data82.reference !== void 0) {
              let data84 = data82.reference;
              if (typeof data84 !== "string") {
                const err131 = { instancePath: instancePath + "/references/" + i14 + "/reference", schemaPath: "#/properties/references/items/properties/reference/type", keyword: "type", params: { type: "string" }, message: "must be string", schema: schema31.properties.references.items.properties.reference.type, parentSchema: schema31.properties.references.items.properties.reference, data: data84 };
                if (vErrors === null) {
                  vErrors = [err131];
                } else {
                  vErrors.push(err131);
                }
                errors++;
              }
            }
          } else {
            const err132 = { instancePath: instancePath + "/references/" + i14, schemaPath: "#/properties/references/items/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema31.properties.references.items.type, parentSchema: schema31.properties.references.items, data: data82 };
            if (vErrors === null) {
              vErrors = [err132];
            } else {
              vErrors.push(err132);
            }
            errors++;
          }
        }
      } else {
        const err133 = { instancePath: instancePath + "/references", schemaPath: "#/properties/references/type", keyword: "type", params: { type: "array" }, message: "must be array", schema: schema31.properties.references.type, parentSchema: schema31.properties.references, data: data81 };
        if (vErrors === null) {
          vErrors = [err133];
        } else {
          vErrors.push(err133);
        }
        errors++;
      }
    }
    if (data["x-careerkit"] !== void 0) {
      if (!validate21(data["x-careerkit"], { instancePath: instancePath + "/x-careerkit", parentData: data, parentDataProperty: "x-careerkit", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate21.errors : vErrors.concat(validate21.errors);
        errors = vErrors.length;
      }
    }
  } else {
    const err134 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object", schema: schema31.type, parentSchema: schema31, data };
    if (vErrors === null) {
      vErrors = [err134];
    } else {
      vErrors.push(err134);
    }
    errors++;
  }
  validate20.errors = vErrors;
  return errors === 0;
}
validate20.evaluated = { "props": { "basics": true, "work": true, "education": true, "skills": true, "projects": true, "certificates": true, "publications": true, "awards": true, "languages": true, "interests": true, "references": true, "x-careerkit": true }, "dynamicProps": false, "dynamicItems": false };

// src/lib/pointer.ts
var escapeSegment = (s) => s.replace(/~/g, "~0").replace(/\//g, "~1");
var unescapeSegment = (s) => s.replace(/~1/g, "/").replace(/~0/g, "~");
function toPointer(segments) {
  return segments.map((s) => `/${escapeSegment(s)}`).join("");
}
function parsePointer(pointer) {
  return pointer === "" ? [] : pointer.slice(1).split("/").map(unescapeSegment);
}
function resolvePointer(root, pointer) {
  let node = root;
  for (const seg of parsePointer(pointer)) {
    if (node === null || typeof node !== "object") return void 0;
    node = node[seg];
  }
  return node;
}
function isCovered(pointer, sources) {
  return Object.keys(sources).some((key) => pointer === key || pointer.startsWith(`${key}/`));
}

// src/lib/profile.ts
var WORK_FIELDS = ["name", "position", "startDate", "endDate", "summary"];
function stringLeaves(node, segments) {
  if (typeof node === "string") return [toPointer(segments)];
  if (node === null || typeof node !== "object") return [];
  return Object.entries(node).flatMap(([key, child]) => stringLeaves(child, [...segments, key]));
}
function workPointers(work) {
  return work.flatMap((entry, i) => [
    ...WORK_FIELDS.filter((f) => typeof entry[f] === "string").map((f) => toPointer(["work", String(i), f])),
    ...stringLeaves(entry.highlights, ["work", String(i), "highlights"])
  ]);
}
function skillPointers(skills) {
  return skills.flatMap((group, i) => stringLeaves(group.keywords, ["skills", String(i), "keywords"]));
}
function factPointers(profile) {
  return [
    ...profile.basics?.summary === void 0 ? [] : ["/basics/summary"],
    ...workPointers(profile.work ?? []),
    ...stringLeaves(profile.education, ["education"]),
    ...skillPointers(profile.skills ?? []),
    ...stringLeaves(profile.projects, ["projects"])
  ];
}
function readableMessage(e) {
  const hint = e.keyword === "pattern" ? e.parentSchema?.description : void 0;
  return hint ? `must be ${hint}` : e.message ?? "is invalid";
}
function schemaIssues(profile) {
  if (profile_validator_default(profile)) return [];
  return (profile_validator_default.errors ?? []).map((e) => ({
    pointer: e.instancePath,
    message: readableMessage(e)
  }));
}
function sourceIssues(profile) {
  const sources = profile["x-careerkit"]?.sources ?? {};
  const dangling = Object.keys(sources).filter((key) => resolvePointer(profile, key) === void 0).map((pointer) => ({ pointer, message: "source points at a fact that does not exist" }));
  const missing = factPointers(profile).filter((pointer) => !isCovered(pointer, sources)).map((pointer) => ({ pointer, message: "fact has no source in x-careerkit.sources" }));
  return [...dangling, ...missing];
}
function validateProfile(profile) {
  const errors = schemaIssues(profile);
  if (errors.length === 0) errors.push(...sourceIssues(profile));
  return { ok: errors.length === 0, errors };
}

// src/lib/site-docs.ts
var WRITING_README = `# Writing

Add one \`.mdx\` file per post in this folder. The file name becomes the URL: \`my-first-post.mdx\` is served at \`/writing/my-first-post\`.

Every post starts with frontmatter:

\`\`\`mdx
---
title: "My first post"
description: "One sentence that shows in lists and search results."
date: "2025-01-31"
updated: "2025-02-10"   # optional
tags: ["engineering"]   # optional
draft: false            # optional: drafts show in dev and are left out of the production build
---

Write in Markdown. MDX components are allowed.
\`\`\`

Posts are listed newest first and appear in the sitemap, the RSS feed, llms.txt and the Markdown twin at \`/writing/<slug>.md\`.
This README is ignored by the site.
`;
var GITIGNORE = `node_modules
.next
out
next-env.d.ts
tsconfig.tsbuildinfo
test-results
playwright-report
.lighthouseci
.env*.local
.DS_Store
*.log
`;
var TESTS_SECTION = `Browser tests (\`pnpm test:e2e\`) need a Playwright browser (\`pnpm exec playwright install chromium\`),
or set \`E2E_CHANNEL=chrome\` to use an installed Google Chrome. They expect the sample posts that \`--with-samples\` copies.
\`pnpm lhci\` runs Lighthouse against the production build.`;
var NO_TESTS_SECTION = `Browser tests and Lighthouse are not included in this site. To add them, scaffold again into a scratch folder with
\`--with-tests\` and copy its \`e2e/\`, \`playwright.config.ts\` and \`lighthouserc.json\` here, plus the Playwright dev dependencies from its \`package.json\`.`;
function siteReadme({ name, theme, withTests }) {
  return `# ${name}: personal site

A Next.js site generated by career-kit with the **${theme}** theme.
Every page is statically generated, and the site publishes machine-readable files (\`/llms.txt\`, \`/resume.json\`, \`/rss.xml\`, \`/sitemap.xml\`).

## Run it

\`\`\`bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm build      # production build
pnpm start      # serve the production build
\`\`\`

${withTests ? TESTS_SECTION : NO_TESTS_SECTION}

## Project layout and upgrades

\`.career-kit.json\` records which career-kit version, theme and modules produced this folder, and which files are generated.

### Generated (do not edit \u2014 re-run \`scaffold-site --update\` or the career-kit \`website\` skill)

\`site.config.ts\`, \`data/profile.public.json\`, \`data/resume.public.json\`, \`data/feed-cache.json\` (feed import only, refreshed by \`pnpm feed:refresh\`),
the \`@theme\` alias in \`tsconfig.json\` and \`.career-kit.json\`. Update your career profile, then run

\`\`\`bash
node "<career-kit plugin folder>/scripts/dist/scaffold-site.mjs" --update --out . --profile <profile.json>
\`\`\`

It rewrites only those files and prints the ones that changed. Switching theme (\`--theme <name>\`) also copies the new theme folder.

### Yours (\`content/\`, \`public/\`, \`theme-${theme}/\` if customised)

Posts live in \`content/writing/\` (see the README there). Put a \`resume.pdf\` in \`public/\` to get a "Resume (PDF)" link on the home and resume pages.
Edit the theme folder freely: an update never touches it unless you switch to a theme whose folder is missing.

### Core (\`lib/\`, \`app/\`, \`modules/\`, \`components/\`, \`theme/\`\u2026 \u2014 forked copy; upgrade by diffing a fresh scaffold)

These files are a copy of career-kit's site core. An update leaves them alone, so local changes are safe, and you pick up core fixes by
scaffolding a fresh site into a scratch folder and diffing it against this one.

## Deploy

The site is a standard Next.js project. Push it to a Git repository and import it into a Next.js host such as Vercel or Netlify,
or run \`pnpm build && pnpm start\` on your own server. Set the production domain in your career profile (\`x-careerkit.site.url\`)
and run the update, so canonical links, the sitemap and structured data point at it.
`;
}

// src/lib/privacy.ts
var SURFACES = ["resume", "site", "resumeJson", "pdf"];
var PUBLIC_SURFACES = ["site", "resumeJson", "pdf"];
var DEFAULT_FLAGS = {
  phone: { resume: true, site: false, resumeJson: false, pdf: false },
  address: { resume: true, site: false, resumeJson: false, pdf: false },
  email: { resume: true, site: true, resumeJson: true, pdf: true },
  location: { resume: true, site: true, resumeJson: true, pdf: true }
};
function isSurface(value) {
  return SURFACES.includes(value);
}
function allowed(profile, field, surface) {
  return profile["x-careerkit"]?.privacy?.[field]?.[surface] ?? DEFAULT_FLAGS[field][surface];
}
var REDACTION = "[redacted]";
var MIN_PHONE_DIGITS = 6;
var MAX_PHONE_GAP = 3;
var WORD_CHAR = "\\p{L}\\p{N}";
var escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var MAX_COUNTRY_CODE_DIGITS = 3;
var NATIONAL_NUMBER_DIGITS = 10;
var SEPARATORS = "[\\s.\\-()]";
function phoneDigitForms(digits) {
  const forms = /* @__PURE__ */ new Set([digits]);
  if (digits.length > NATIONAL_NUMBER_DIGITS) forms.add(digits.slice(-NATIONAL_NUMBER_DIGITS));
  for (let cc = 1; cc <= MAX_COUNTRY_CODE_DIGITS; cc += 1) {
    if (digits.length - cc >= MIN_PHONE_DIGITS + 1 && digits.length > NATIONAL_NUMBER_DIGITS - 1) forms.add(digits.slice(cc));
  }
  return [...forms].sort((a, b) => b.length - a.length);
}
function phonePattern(phone) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < MIN_PHONE_DIGITS) return void 0;
  const gap = `${SEPARATORS}{0,${MAX_PHONE_GAP}}`;
  const forms = phoneDigitForms(digits).map((form) => [...form].join(gap));
  const prefix = `(?:(?:\\+|00)${SEPARATORS}*\\d{1,${MAX_COUNTRY_CODE_DIGITS}}${SEPARATORS}*)?`;
  return new RegExp(`(?<![${WORD_CHAR}])${prefix}\\(?(?:${forms.join("|")})(?![${WORD_CHAR}])`, "gu");
}
function literalPattern(value) {
  const trimmed = value.trim();
  if (!trimmed) return void 0;
  return new RegExp(`(?<![${WORD_CHAR}])${escapeRegex(trimmed).replace(/\s+/g, "\\s+")}(?![${WORD_CHAR}])`, "giu");
}
function hiddenValuePatterns(profile, surface) {
  const { phone, email, location } = profile.basics;
  const showLocation = allowed(profile, "location", surface);
  const showAddress = showLocation && allowed(profile, "address", surface);
  return [
    !allowed(profile, "phone", surface) && phone ? phonePattern(phone) : void 0,
    !allowed(profile, "email", surface) && email ? literalPattern(email) : void 0,
    !showAddress && location?.address ? literalPattern(location.address) : void 0,
    !showAddress && location?.postalCode ? literalPattern(location.postalCode) : void 0
  ].filter((p) => p !== void 0);
}
function redactDeep(value, patterns) {
  if (typeof value === "string") return patterns.reduce((text, re) => text.replace(re, REDACTION), value);
  if (Array.isArray(value)) return value.map((v) => redactDeep(v, patterns));
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, redactDeep(v, patterns)]));
  }
  return value;
}
var PUBLIC_EXTENSION_KEYS = ["version", "site", "writing"];
function stripExtension(ext) {
  return Object.fromEntries(Object.entries(ext).filter(([k]) => PUBLIC_EXTENSION_KEYS.includes(k)));
}
function privacyFilter(profile, surface) {
  if (!isSurface(surface)) {
    throw new Error(`unknown surface "${surface}" (expected one of: ${SURFACES.join(", ")})`);
  }
  const out = structuredClone(profile);
  const { basics } = out;
  const patterns = PUBLIC_SURFACES.includes(surface) ? hiddenValuePatterns(profile, surface) : [];
  if (!allowed(profile, "phone", surface)) delete basics.phone;
  if (!allowed(profile, "email", surface)) delete basics.email;
  if (!allowed(profile, "location", surface)) {
    delete basics.location;
  } else if (basics.location && !allowed(profile, "address", surface)) {
    delete basics.location.address;
    delete basics.location.postalCode;
  }
  if (!PUBLIC_SURFACES.includes(surface)) return out;
  delete out.references;
  if (out["x-careerkit"]) out["x-careerkit"] = stripExtension(out["x-careerkit"]);
  return redactDeep(out, patterns);
}

// src/lib/site-files.ts
var DESCRIPTION_MAX = 160;
var ELLIPSIS = "\u2026";
var DEFAULT_LOCALE = "en";
var DEFAULT_THEME = "professional";
var GENERATED_NOTE = "// Generated by profile-to-site from the career profile. Edit the profile and regenerate; do not edit by hand.";
var CONFIG_FILE = "site.config.ts";
var PROFILE_FILE = "data/profile.public.json";
var RESUME_FILE = "data/resume.public.json";
var JSON_RESUME_VERSION = "v1.0.0";
var SENTENCE_END = /[.!?]+(?=\s+[\p{Lu}"“'(]|\s*$)/gu;
var MIN_SENTENCE_LENGTH = 20;
var ABBREVIATIONS = /* @__PURE__ */ new Set(["dr", "mr", "mrs", "ms", "mx", "prof", "sr", "jr", "st", "vs", "e.g", "i.e", "u.s", "u.k", "inc", "ltd", "co", "corp", "no", "approx", "sen", "gov", "gen", "capt", "lt", "col", "sgt", "mt", "ft"]);
var SINGLE_INITIAL = new RegExp("^\\p{L}$", "u");
var isAbbreviation = (before) => {
  const word = before.split(/\s+/).at(-1)?.toLowerCase().replace(/^[("“']+/, "") ?? "";
  return ABBREVIATIONS.has(word) || SINGLE_INITIAL.test(word);
};
function sentenceEnd(flat) {
  for (const match of flat.matchAll(SENTENCE_END)) {
    const stop = match.index + match[0].length;
    const isSingleDot = match[0] === ".";
    if (stop < MIN_SENTENCE_LENGTH || isSingleDot && isAbbreviation(flat.slice(0, match.index))) continue;
    return stop;
  }
  return flat.length;
}
function firstSentence(text) {
  const flat = text.replace(/\s+/g, " ").trim();
  const sentence = flat.slice(0, sentenceEnd(flat));
  if (sentence.length <= DESCRIPTION_MAX) return sentence;
  const cut = sentence.slice(0, DESCRIPTION_MAX - ELLIPSIS.length);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.-]+$/, "")}${ELLIPSIS}`;
}
function resolveUrl(profile, override) {
  const raw = override ?? profile["x-careerkit"]?.site?.url ?? profile.basics.url;
  if (!raw) throw new UsageError(`no site url: pass --url or set x-careerkit.site.url in the profile`);
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new UsageError(`site url "${raw}" is not a valid URL`);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new UsageError(`site url must be http(s), got "${raw}"`);
  if (parsed.pathname.replace(/\/+$/, "") !== "") {
    throw new UsageError(`site url "${raw}" has a path: hosting under a subpath is not supported, use the domain root (for example ${parsed.origin})`);
  }
  return parsed.origin;
}
function moduleFlags(modules) {
  return {
    timeline: Boolean(modules?.timeline),
    map: Boolean(modules?.map),
    feedImport: Boolean(modules?.feedImport),
    scheduling: Boolean(modules?.scheduling)
  };
}
function fullDate(value) {
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(value ?? "");
  return m ? `${m[1]}-${m[2] ?? "01"}-${m[3] ?? "01"}` : void 0;
}
function lastUpdated(profile) {
  const explicit = fullDate(profile["x-careerkit"]?.site?.updated);
  if (explicit) return explicit;
  const dates = [
    ...(profile.work ?? []).flatMap((w) => [w.startDate, w.endDate]),
    ...(profile.education ?? []).flatMap((e) => [e.startDate, e.endDate]),
    ...(profile.projects ?? []).flatMap((p) => [p.startDate, p.endDate]),
    ...(profile["x-careerkit"]?.writing ?? []).map((w) => w.date)
  ].map(fullDate).filter((d) => d !== void 0);
  return dates.sort().at(-1);
}
function optionsEntry(modules) {
  const options = moduleOptions(modules);
  return options ? { moduleOptions: options } : {};
}
function publicSocials(filtered) {
  const { email, phone } = filtered.basics;
  return (filtered.basics.profiles ?? []).filter((p) => !p.url.includes(REDACTION) && !p.network.includes(REDACTION)).filter((p) => !(/^mailto:/i.test(p.url) && !email) && !(/^(tel|sms):/i.test(p.url) && !phone)).map((p) => ({ network: p.network, url: p.url }));
}
function siteConfigObject(filtered, url) {
  const { basics } = filtered;
  const site = filtered["x-careerkit"]?.site;
  const twitter = site?.twitter?.replace(/^@/, "");
  const updated = lastUpdated(filtered);
  return {
    url,
    name: basics.name,
    title: basics.label ?? basics.name,
    description: firstSentence(basics.summary ?? basics.label ?? basics.name),
    locale: DEFAULT_LOCALE,
    ...twitter ? { twitter } : {},
    socials: publicSocials(filtered),
    theme: site?.theme ?? DEFAULT_THEME,
    modules: moduleFlags(site?.modules),
    ...optionsEntry(site?.modules),
    aiCrawlers: site?.aiCrawlers ?? "allow",
    ...updated ? { lastUpdated: updated } : {}
  };
}
var toJson = (value) => `${JSON.stringify(value, null, 2)}
`;
function resumeJson(profile, url, updated) {
  const { "x-careerkit": _extension, ...resume } = privacyFilter(profile, "resumeJson");
  return { ...resume, meta: { canonical: `${url}/resume.json`, version: JSON_RESUME_VERSION, ...updated ? { lastModified: updated } : {} } };
}
function buildSiteFiles(profile, options) {
  const url = resolveUrl(profile, options.url);
  const filtered = privacyFilter(profile, "site");
  const config = siteConfigObject(filtered, url);
  const source = [
    GENERATED_NOTE,
    'import type { SiteConfig } from "./lib/site-config-types";',
    "",
    `export const siteConfig: SiteConfig = ${JSON.stringify(config, null, 2)};`,
    ""
  ].join("\n");
  return {
    config,
    files: {
      [CONFIG_FILE]: source,
      [PROFILE_FILE]: toJson(filtered),
      [RESUME_FILE]: toJson(resumeJson(profile, config.url, config.lastUpdated))
    }
  };
}

// src/lib/unified-diff.ts
var CONTEXT = 3;
var MAX_LINES = 4e3;
var splitLines = (text) => text === "" ? [] : text.replace(/\n$/, "").split("\n");
function operations(a, b) {
  if (a.length > MAX_LINES || b.length > MAX_LINES) return [...a.map((line) => ({ kind: "-", line })), ...b.map((line) => ({ kind: "+", line }))];
  const lcs = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i2 = a.length - 1; i2 >= 0; i2 -= 1) {
    for (let j2 = b.length - 1; j2 >= 0; j2 -= 1) lcs[i2][j2] = a[i2] === b[j2] ? lcs[i2 + 1][j2 + 1] + 1 : Math.max(lcs[i2 + 1][j2], lcs[i2][j2 + 1]);
  }
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) ops.push({ kind: " ", line: a[i++] }), j++;
    else if (j < b.length && (i === a.length || lcs[i][j + 1] >= lcs[i + 1][j])) ops.push({ kind: "+", line: b[j++] });
    else ops.push({ kind: "-", line: a[i++] });
  }
  return ops;
}
function hunkRanges(ops) {
  const ranges = [];
  ops.forEach((op, index) => {
    if (op.kind === " ") return;
    const from = Math.max(0, index - CONTEXT);
    const to = Math.min(ops.length, index + CONTEXT + 1);
    const last = ranges.at(-1);
    if (last && from <= last[1]) last[1] = to;
    else ranges.push([from, to]);
  });
  return ranges;
}
function unifiedDiff(name, before, after) {
  if (before === after) return "";
  const ops = operations(splitLines(before), splitLines(after));
  const lines = [`--- a/${name}`, `+++ b/${name}`];
  for (const [from, to] of hunkRanges(ops)) {
    const slice = ops.slice(from, to);
    const oldStart = ops.slice(0, from).filter((o) => o.kind !== "+").length + 1;
    const newStart = ops.slice(0, from).filter((o) => o.kind !== "-").length + 1;
    const oldCount = slice.filter((o) => o.kind !== "+").length;
    const newCount = slice.filter((o) => o.kind !== "-").length;
    lines.push(`@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`, ...slice.map((o) => `${o.kind}${o.line}`));
  }
  return `${lines.join("\n")}
`;
}

// src/lib/theme-manifest.ts
import { existsSync } from "node:fs";
import { join } from "node:path";
var isStringArray = (value) => Array.isArray(value) && value.every((v) => typeof v === "string");
var isText = (value) => typeof value === "string" && value.trim() !== "";
function themeManifestProblems(manifest, folder, folderName) {
  if (typeof manifest !== "object" || manifest === null || Array.isArray(manifest)) return ["theme.json must be a JSON object"];
  const m = manifest;
  const problems = [];
  if (m["name"] !== folderName) problems.push(`name must equal the folder name "${folderName}", got ${JSON.stringify(m["name"])}`);
  if (!isText(m["description"])) problems.push("description must be a non-empty string");
  if (m["title"] !== void 0 && !isText(m["title"])) problems.push("title must be a non-empty string");
  if (m["bestFor"] !== void 0 && !isStringArray(m["bestFor"])) problems.push("bestFor must be an array of strings");
  if (m["preview"] !== void 0 && (!isText(m["preview"]) || !existsSync(join(folder, m["preview"])))) problems.push(`preview must name an existing file in the theme folder, got ${JSON.stringify(m["preview"])}`);
  const modules = m["supportedModules"];
  if (!isStringArray(modules)) problems.push("supportedModules must be an array of module names");
  else {
    const unknown = modules.filter((name) => !MODULE_NAMES.includes(name));
    if (unknown.length) problems.push(`supportedModules lists unknown module(s): ${unknown.join(", ")} (known: ${MODULE_NAMES.join(", ")})`);
    if (new Set(modules).size !== modules.length) problems.push("supportedModules lists a module twice");
  }
  return problems;
}

// src/scaffold-site.ts
var USAGE = "usage: scaffold-site --profile <profile.json> --theme <name> [--modules timeline,map,feedImport,scheduling] --out <dir> [--url https://...] [--force] [--with-samples] [--with-tests]\n       scaffold-site --update --profile <profile.json> --out <site-dir> [--theme <name>] [--modules ...] [--url https://...] [--force] [--dry-run]";
var SKIPPED_NAMES = /* @__PURE__ */ new Set(["node_modules", ".next", "test-results", "playwright-report", ".lighthouseci", "tsconfig.tsbuildinfo", "next-env.d.ts"]);
var COPIED_ROOT = /* @__PURE__ */ new Set(["app", "components", "lib", "modules", "theme", "public", "next.config.ts"]);
var TEST_ROOT = /* @__PURE__ */ new Set(["e2e", "playwright.config.ts", "lighthouserc.json"]);
var USER_OWNED = [/^content\//, /^public\//, /^README\.md$/, /^\.gitignore$/];
var SKIPPED_THEME_FILES = /* @__PURE__ */ new Set(["preview.png", "package.json"]);
var DROPPED_SCRIPTS = ["test", "test:leak"];
var TEST_SCRIPTS = ["test:e2e", "lhci"];
var DROPPED_DEV_DEPENDENCIES = ["vitest", "@lhci/cli"];
var TEST_DEV_DEPENDENCIES = ["@playwright/test", "@axe-core/playwright"];
var LHCI_SCRIPT = "npx -y @lhci/cli@0.15.1 autorun --config=lighthouserc.json";
var SITE_PACKAGE_VERSION = "0.1.0";
var DEFAULT_SLUG = "my";
var WORKSPACE_PREFIX = "workspace:";
var SITE_MANIFEST_FILE = ".career-kit.json";
var FEED_CACHE_FILE = "data/feed-cache.json";
var TSCONFIG_FILE = "tsconfig.json";
var UNKNOWN_VERSION = "unknown";
function pluginPaths(metaUrl = import.meta.url) {
  const root = resolve(dirname(fileURLToPath2(metaUrl)), "..", "..");
  return { root, core: join2(root, "templates", "site-core"), themes: join2(root, "templates", "site-themes") };
}
var slugify = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || DEFAULT_SLUG;
var readJson = (path) => JSON.parse(readFileSync2(path, "utf8"));
var jsonText = (value) => `${JSON.stringify(value, null, 2)}
`;
function availableThemes(paths) {
  return existsSync2(paths.themes) ? readdirSync(paths.themes).filter((name) => existsSync2(join2(paths.themes, name, "theme.json"))).sort() : [];
}
var themeSource = (paths, theme) => join2(paths.themes, theme);
function loadThemeManifest(paths, theme) {
  if (!availableThemes(paths).includes(theme)) {
    throw new UsageError(`unknown theme "${theme}"; available: ${availableThemes(paths).join(", ")}
${USAGE}`);
  }
  const manifest = readJson(join2(themeSource(paths, theme), "theme.json"));
  const problems = themeManifestProblems(manifest, themeSource(paths, theme), theme);
  if (problems.length) throw new Error(`theme "${theme}" has an invalid theme.json:
${problems.map((p) => `  ${p}`).join("\n")}`);
  return manifest;
}
function pluginVersion(paths) {
  const file = join2(paths.root, ".claude-plugin", "plugin.json");
  return existsSync2(file) ? readJson(file).version ?? UNKNOWN_VERSION : UNKNOWN_VERSION;
}
var SiteWriter = class {
  constructor(out, dryRun = false) {
    this.out = out;
    this.dryRun = dryRun;
  }
  /** With `dryRun` nothing touches the disk; `pending` holds what would have been written, by path relative to `out`. */
  pending = /* @__PURE__ */ new Map();
  overwritten = [];
  keptAsNew = [];
  /** Every file created or changed, relative to `out`. */
  written = [];
  store(target, contents) {
    if (this.dryRun) this.pending.set(relative(this.out, target), Buffer.from(contents));
    else {
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, contents);
    }
  }
  target(rel) {
    const kept = USER_OWNED.some((re) => re.test(rel));
    const full = join2(this.out, rel);
    if (!existsSync2(full)) return full;
    if (kept) {
      this.keptAsNew.push(`${rel}.new`);
      return `${full}.new`;
    }
    this.overwritten.push(rel);
    return full;
  }
  write(rel, contents) {
    const full = join2(this.out, rel);
    if (existsSync2(full) && Buffer.compare(readFileSync2(full), Buffer.from(contents)) === 0) return;
    const target = this.target(rel);
    this.store(target, contents);
    this.written.push(relative(this.out, target));
  }
  /** Writes `<rel>.new` next to an existing, different file (never touches the file itself). */
  writeAsNew(rel, contents) {
    const target = `${join2(this.out, rel)}.new`;
    this.store(target, contents);
    this.keptAsNew.push(`${rel}.new`);
    this.written.push(`${rel}.new`);
  }
  copy(from, rel) {
    this.write(rel, readFileSync2(from));
  }
};
function listTree(source, skip, base = source) {
  return readdirSync(source).flatMap((name) => {
    const from = join2(source, name);
    const rel = relative(base, from);
    if (skip(rel)) return [];
    const info = lstatSync(from);
    if (info.isSymbolicLink()) throw new Error(`refusing to copy symlink in template: ${from}`);
    return info.isDirectory() ? listTree(from, skip, base) : [[rel, from]];
  });
}
function copyTree(source, writer, targetRel, skip) {
  for (const [rel, from] of listTree(source, skip)) writer.copy(from, join2(targetRel, rel));
}
function assertWritable(out, force) {
  if (!existsSync2(out)) return;
  if (!statSync(out).isDirectory()) throw new UsageError(`--out "${out}" exists and is not a directory`);
  if (readdirSync(out).length > 0 && !force) throw new UsageError(`--out "${out}" is not empty; pass --force to write into it anyway`);
}
function parseModules(raw) {
  if (raw === void 0) return void 0;
  const names = raw.split(",").map((m) => m.trim()).filter(Boolean);
  const unknown = names.filter((n) => !MODULE_NAMES.includes(n));
  if (unknown.length) throw new UsageError(`unknown module(s): ${unknown.join(", ")}; known: ${MODULE_NAMES.join(", ")}`);
  return names;
}
function chooseModules(theme, requested, fromProfile, manifest) {
  const supported = manifest.supportedModules;
  if (requested) {
    const unsupported = requested.filter((m) => !supported.includes(m));
    if (unsupported.length) throw new UsageError(`theme "${theme}" does not support: ${unsupported.join(", ")} (supported: ${supported.join(", ") || "none"})`);
    return requested;
  }
  const wanted = MODULE_NAMES.filter((m) => Boolean(fromProfile?.[m]));
  const dropped = wanted.filter((m) => !supported.includes(m));
  if (dropped.length) console.error(`note: theme "${theme}" does not support ${dropped.join(", ")}; left off`);
  return wanted.filter((m) => supported.includes(m));
}
function withThemeAndModules(profile, theme, modules) {
  const extension = profile["x-careerkit"];
  const flags = Object.fromEntries(MODULE_NAMES.map((m) => [m, modules.includes(m) ? extension?.site?.modules?.[m] || true : false]));
  const site = { ...extension?.site, theme, modules: flags };
  return { ...profile, "x-careerkit": { ...extension, site } };
}
function resolveDeps(deps, drop) {
  if (!deps) return deps;
  const kept = Object.entries(deps).filter(([name]) => !drop.includes(name));
  const workspace = kept.find(([, spec]) => spec.startsWith(WORKSPACE_PREFIX));
  if (workspace) throw new Error(`cannot use ${workspace[0]}@${workspace[1]} outside the monorepo: templates must use registry versions`);
  return Object.fromEntries(kept);
}
function sitePackageJson(core, profile, withTests) {
  const droppedScripts = withTests ? DROPPED_SCRIPTS : [...DROPPED_SCRIPTS, ...TEST_SCRIPTS];
  const kept = Object.entries(core["scripts"]).filter(([name]) => !droppedScripts.includes(name));
  const scripts = Object.fromEntries(kept.map(([name, command]) => [name, name === "lhci" ? LHCI_SCRIPT : command]));
  return {
    name: `${slugify(profile.basics.name)}-site`,
    version: SITE_PACKAGE_VERSION,
    private: true,
    description: `Personal site of ${profile.basics.name}, generated by career-kit`,
    scripts,
    dependencies: resolveDeps(core["dependencies"], []),
    devDependencies: resolveDeps(core["devDependencies"], withTests ? DROPPED_DEV_DEPENDENCIES : [...DROPPED_DEV_DEPENDENCIES, ...TEST_DEV_DEPENDENCIES])
  };
}
var themeAlias = (theme) => ({ "@theme": [`./theme-${theme}`], "@theme/*": [`./theme-${theme}/*`] });
function siteTsconfig(core, base, theme) {
  const { extends: _extends, ...rest } = core;
  return {
    ...rest,
    compilerOptions: {
      ...base["compilerOptions"],
      ...core["compilerOptions"],
      paths: { ...core["compilerOptions"].paths, ...themeAlias(theme) }
    }
  };
}
function copyCore(paths, writer, withTests) {
  copyTree(paths.core, writer, "", (rel) => {
    if (SKIPPED_NAMES.has(rel.split("/").at(-1))) return true;
    if (rel.includes("/")) return false;
    return !(COPIED_ROOT.has(rel) || withTests && TEST_ROOT.has(rel));
  });
}
function writeWriting(paths, writer, withSamples) {
  const samples = join2(paths.core, "content", "writing");
  if (withSamples && existsSync2(samples)) copyTree(samples, writer, join2("content", "writing"), () => false);
  writer.write(join2("content", "writing", "README.md"), WRITING_README);
}
var themeSkip = (rel) => SKIPPED_THEME_FILES.has(rel) || SKIPPED_NAMES.has(rel.split("/").at(-1));
function copyTheme(paths, writer, theme) {
  copyTree(themeSource(paths, theme), writer, `theme-${theme}`, themeSkip);
}
function writeFeedCache(writer, out, config) {
  if (!config.modules.feedImport || existsSync2(join2(out, FEED_CACHE_FILE))) return;
  const cache = { url: config.moduleOptions?.feedImport?.url ?? null, fetchedAt: null, items: [] };
  writer.write(FEED_CACHE_FILE, jsonText(cache));
}
function generatedFiles(site) {
  const feed = site.config.modules.feedImport ? [FEED_CACHE_FILE] : [];
  return [...Object.keys(site.files), ...feed, TSCONFIG_FILE].sort();
}
function writeSiteManifest(writer, paths, theme, modules, site) {
  const manifest = { pluginVersion: pluginVersion(paths), theme, modules, generated: generatedFiles(site) };
  writer.write(SITE_MANIFEST_FILE, jsonText(manifest));
}
function loadValidProfile(path) {
  const profile = loadProfile(path);
  const { ok, errors } = validateProfile(profile);
  if (!ok) throw new Error(`profile is invalid:
${errors.map((e) => `  ${e.pointer || "(root)"}: ${e.message}`).join("\n")}`);
  return profile;
}
function scaffoldSite(options) {
  const paths = options.paths ?? pluginPaths();
  const out = resolve(options.out);
  const manifest = loadThemeManifest(paths, options.theme);
  assertWritable(out, Boolean(options.force));
  const profile = loadValidProfile(options.profilePath);
  const modules = chooseModules(options.theme, options.modules, profile["x-careerkit"]?.site?.modules, manifest);
  const site = buildSiteFiles(withThemeAndModules(profile, options.theme, modules), { url: options.url });
  const withTests = Boolean(options.withTests || options.withSamples);
  const writer = new SiteWriter(out);
  copyCore(paths, writer, withTests);
  copyTheme(paths, writer, options.theme);
  writeWriting(paths, writer, Boolean(options.withSamples));
  writer.write(join2("public", ".gitkeep"), "");
  for (const [file, contents] of Object.entries(site.files)) writer.write(file, contents);
  writeFeedCache(writer, out, site.config);
  writer.write("package.json", jsonText(sitePackageJson(readJson(join2(paths.core, "package.json")), profile, withTests)));
  writer.write(TSCONFIG_FILE, jsonText(siteTsconfig(readJson(join2(paths.core, TSCONFIG_FILE)), readJson(join2(paths.root, "tsconfig.base.json")), options.theme)));
  writer.write(".gitignore", GITIGNORE);
  writer.write("README.md", siteReadme({ name: profile.basics.name, theme: options.theme, withTests }));
  writeSiteManifest(writer, paths, options.theme, modules, site);
  return { out, theme: options.theme, modules, overwritten: writer.overwritten, keptAsNew: writer.keptAsNew };
}
function readSiteManifest(out) {
  const file = join2(out, SITE_MANIFEST_FILE);
  if (!existsSync2(file)) throw new UsageError(`--update needs an existing site: "${out}" has no ${SITE_MANIFEST_FILE}. Scaffold it first (without --update), or pass the folder that holds the site.`);
  try {
    return readJson(file);
  } catch {
    throw new UsageError(`${SITE_MANIFEST_FILE} in "${out}" is not valid JSON`);
  }
}
function themeDifferences(paths, out, theme) {
  const missing = [];
  const differing = [];
  for (const [rel, from] of listTree(themeSource(paths, theme), themeSkip)) {
    const target = join2(out, `theme-${theme}`, rel);
    if (!existsSync2(target)) missing.push([rel, from]);
    else if (Buffer.compare(readFileSync2(target), readFileSync2(from)) !== 0) differing.push([rel, from]);
  }
  return { missing, differing };
}
function installTheme(paths, writer, out, theme, force) {
  const { missing, differing } = themeDifferences(paths, out, theme);
  if (differing.length && !force) {
    const names = differing.map(([rel]) => `theme-${theme}/${rel}`).join(", ");
    throw new UsageError(`theme-${theme}/ already exists and differs from the shipped theme (${names}); your edits are safe. Pass --force to write the shipped versions next to them as <name>.new, or keep the current theme`);
  }
  for (const [rel, from] of missing) writer.copy(from, join2(`theme-${theme}`, rel));
  for (const [rel, from] of differing) writer.writeAsNew(join2(`theme-${theme}`, rel), readFileSync2(from));
}
function patchThemeAlias(writer, out, theme) {
  const file = join2(out, TSCONFIG_FILE);
  if (!existsSync2(file)) throw new Error(`${TSCONFIG_FILE} is missing in "${out}"`);
  const tsconfig = readJson(file);
  const options = tsconfig["compilerOptions"] ??= {};
  options["paths"] = { ...options["paths"], ...themeAlias(theme) };
  writer.write(TSCONFIG_FILE, jsonText(tsconfig));
}
function updateSite(options) {
  const paths = options.paths ?? pluginPaths();
  const out = resolve(options.out);
  const previous = readSiteManifest(out);
  const profile = loadValidProfile(options.profilePath);
  const profileSite = profile["x-careerkit"]?.site;
  const theme = options.theme ?? profileSite?.theme ?? previous.theme;
  const manifest = loadThemeManifest(paths, theme);
  const kept = Object.fromEntries((previous.modules ?? []).map((m) => [m, true]));
  const modules = chooseModules(theme, options.modules, profileSite?.modules ?? kept, manifest);
  const site = buildSiteFiles(withThemeAndModules(profile, theme, modules), { url: options.url });
  const writer = new SiteWriter(out, Boolean(options.dryRun));
  const notes = [];
  if (theme !== previous.theme) {
    installTheme(paths, writer, out, theme, Boolean(options.force));
    notes.push(`theme changed from ${previous.theme} to ${theme}; theme-${previous.theme}/ was left in place, delete it when you no longer need it`);
  }
  for (const [file, contents] of Object.entries(site.files)) writer.write(file, contents);
  writeFeedCache(writer, out, site.config);
  patchThemeAlias(writer, out, theme);
  writeSiteManifest(writer, paths, theme, modules, site);
  const result = { out, theme, previousTheme: previous.theme, modules, changed: writer.written.sort(), keptAsNew: writer.keptAsNew, notes };
  return options.dryRun ? { ...result, diffs: diffsOf(out, writer.pending) } : result;
}
function diffsOf(out, pending) {
  const diffs = {};
  for (const [rel, contents] of [...pending].sort(([a], [b]) => a.localeCompare(b))) {
    if (contents.includes(0)) {
      diffs[rel] = `Binary file ${rel} would be written
`;
      continue;
    }
    const existing = join2(out, rel.replace(/\.new$/, ""));
    diffs[rel] = unifiedDiff(rel, existsSync2(existing) ? readFileSync2(existing, "utf8") : "", contents.toString("utf8"));
  }
  return diffs;
}
function main(argv) {
  const { strings, flags } = parseArgs(argv, {
    string: ["profile", "theme", "modules", "out", "url"],
    boolean: ["force", "with-samples", "with-tests", "update", "dry-run"],
    positionals: { max: 0 },
    usage: USAGE
  });
  const { profile, theme, out } = strings;
  if (!profile || !out) throw new UsageError(USAGE);
  const modules = parseModules(strings["modules"]);
  if (flags["dry-run"] && !flags["update"]) throw new UsageError(`--dry-run only works with --update
${USAGE}`);
  if (flags["update"]) {
    const dryRun = Boolean(flags["dry-run"]);
    const result2 = updateSite({ profilePath: profile, out, theme, modules, url: strings["url"], force: flags["force"], dryRun });
    for (const note of result2.notes) console.error(`note: ${note}`);
    process.stdout.write(`${JSON.stringify({ ok: true, mode: "update", ...dryRun ? { dryRun } : {}, ...result2 }, null, 2)}
`);
    return EXIT.ok;
  }
  if (!theme) throw new UsageError(USAGE);
  const result = scaffoldSite({
    profilePath: profile,
    theme,
    out,
    modules,
    url: strings["url"],
    force: flags["force"],
    withSamples: flags["with-samples"],
    withTests: flags["with-tests"]
  });
  if (result.overwritten.length) console.error(`overwrote ${result.overwritten.length} existing file(s): ${result.overwritten.join(", ")}`);
  if (result.keptAsNew.length) console.error(`kept your edited files; the new versions are next to them: ${result.keptAsNew.join(", ")}`);
  process.stdout.write(`${JSON.stringify({ ok: true, ...result }, null, 2)}
`);
  return EXIT.ok;
}
if (isMain(import.meta.url)) await runMain(main);
export {
  availableThemes,
  loadThemeManifest,
  main,
  pluginPaths,
  scaffoldSite,
  slugify,
  themeManifestProblems,
  updateSite
};
